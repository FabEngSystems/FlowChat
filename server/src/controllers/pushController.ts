import { Response } from 'express';
import webpush from 'web-push';
import { AuthRequest } from '../middleware/auth';
import { PushSubscription } from '../models/PushSubscription';
import { User } from '../models/User';

// Configure web-push with VAPID keys from environment
const vapidPublicKey = process.env.VAPID_PUBLIC_KEY || '';
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY || '';
const vapidEmail = process.env.VAPID_EMAIL || 'admin@flowchat.app';

if (vapidPublicKey && vapidPrivateKey) {
  webpush.setVapidDetails(`mailto:${vapidEmail}`, vapidPublicKey, vapidPrivateKey);
  console.log('🔔 Web Push configured with VAPID keys');
} else {
  console.warn('⚠️ VAPID keys not configured. Push notifications will not work.');
  console.warn('   Generate keys with: npx web-push generate-vapid-keys --json');
  console.warn('   Add VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY to .env');
}

// GET /api/push/vapid-public-key — Return the public VAPID key for the client
export function getVapidPublicKey(_req: AuthRequest, res: Response) {
  res.json({ publicKey: vapidPublicKey });
}

// POST /api/push/subscribe — Save a push subscription
export async function subscribe(req: AuthRequest, res: Response) {
  try {
    const { endpoint, keys, userAgent } = req.body;
    const userId = req.userId!;

    if (!endpoint || !keys?.auth || !keys?.p256dh) {
      res.status(400).json({ error: 'Invalid subscription: missing endpoint or keys' });
      return;
    }

    // Upsert subscription (replace if same endpoint exists)
    await PushSubscription.findOneAndUpdate(
      { endpoint },
      { userId, endpoint, keys, userAgent: userAgent || '', updatedAt: new Date() },
      { upsert: true, new: true }
    );

    res.json({ success: true });
  } catch (error) {
    console.error('Push subscribe error:', error);
    res.status(500).json({ error: 'Failed to save subscription' });
  }
}

// POST /api/push/unsubscribe — Remove a push subscription
export async function unsubscribe(req: AuthRequest, res: Response) {
  try {
    const { endpoint } = req.body;
    const userId = req.userId!;

    await PushSubscription.findOneAndDelete({ endpoint, userId });

    res.json({ success: true });
  } catch (error) {
    console.error('Push unsubscribe error:', error);
    res.status(500).json({ error: 'Failed to remove subscription' });
  }
}

// POST /api/push/unsubscribe-all — Remove all subscriptions for current user
export async function unsubscribeAll(req: AuthRequest, res: Response) {
  try {
    const userId = req.userId!;
    await PushSubscription.deleteMany({ userId });
    res.json({ success: true });
  } catch (error) {
    console.error('Push unsubscribe all error:', error);
    res.status(500).json({ error: 'Failed to remove subscriptions' });
  }
}

// GET /api/push/subscriptions — Get all subscriptions for current user
export async function getSubscriptions(req: AuthRequest, res: Response) {
  try {
    const userId = req.userId!;
    const subs = await PushSubscription.find({ userId }).select('userAgent createdAt updatedAt').lean();
    res.json({ subscriptions: subs, count: subs.length });
  } catch (error) {
    console.error('Get subscriptions error:', error);
    res.status(500).json({ error: 'Failed to fetch subscriptions' });
  }
}

// ====== SEND HELPERS (used by socket & other controllers) ======

interface PushPayload {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  tag?: string;
  data?: Record<string, any>;
  actions?: { action: string; title: string }[];
  requireInteraction?: boolean;
  silent?: boolean;
}

/**
 * Send a push notification to a specific user across all their devices.
 * Gracefully handles expired/invalid subscriptions (deletes them from DB).
 */
export async function sendPushToUser(userId: string, payload: PushPayload): Promise<void> {
  const subs = await PushSubscription.find({ userId });

  if (subs.length === 0) return;

  const notificationPayload = {
    notification: {
      title: payload.title,
      body: payload.body,
      icon: payload.icon || '/icon-192.png',
      badge: payload.badge || '/icon-192.png',
      tag: payload.tag || 'flowchat-message',
      data: payload.data || {},
      actions: payload.actions || [
        { action: 'open', title: 'Open Chat' },
      ],
      requireInteraction: payload.requireInteraction ?? true,
      silent: payload.silent ?? false,
      vibrate: [200, 100, 200],
    },
  };

  const payloadString = JSON.stringify(notificationPayload);

  await Promise.allSettled(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { auth: sub.keys.auth, p256dh: sub.keys.p256dh },
          },
          payloadString
        );
      } catch (err: any) {
        // If subscription is expired or invalid, remove it
        if (err.statusCode === 410 || err.statusCode === 404) {
          console.log(`🔔 Removing expired push subscription for user ${userId}`);
          await PushSubscription.findByIdAndDelete(sub._id);
        } else {
          console.error(`🔔 Push send error for user ${userId}:`, err.message);
        }
      }
    })
  );
}

/**
 * Send a message notification to a user (convenience wrapper)
 */
export async function sendMessageNotification(
  recipientId: string,
  senderName: string,
  content: string,
  channelId: string,
  channelName: string
): Promise<void> {
  const truncatedContent = content.length > 120 ? content.slice(0, 120) + '…' : content;

  await sendPushToUser(recipientId, {
    title: senderName,
    body: truncatedContent,
    tag: `flowchat:${channelId}`,
    data: {
      type: 'message',
      channelId,
      channelName,
    },
    actions: [
      { action: 'open', title: 'Open Chat' },
    ],
  });
}
