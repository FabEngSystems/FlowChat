import axios from 'axios';

const api = axios.create({ baseURL: '/api', headers: { 'Content-Type': 'application/json' } });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('flowchat_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/**
 * Check if the browser supports push notifications and service workers
 */
export function isPushSupported(): boolean {
  return 'serviceWorker' in navigator && 'PushManager' in window;
}

/**
 * Check current notification permission status
 */
export function getNotificationPermission(): NotificationPermission {
  if (!('Notification' in window)) return 'denied';
  return Notification.permission;
}

/**
 * Request notification permission from the user
 */
export async function requestPermission(): Promise<NotificationPermission> {
  if (!('Notification' in window)) return 'denied';
  const permission = await Notification.requestPermission();
  return permission;
}

/**
 * Register the service worker for push notifications
 */
export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null;
  try {
    const registration = await navigator.serviceWorker.register('/sw.js', {
      scope: '/',
    });
    console.log('🔔 Service Worker registered:', registration.scope);
    return registration;
  } catch (error) {
    console.error('🔔 Service Worker registration failed:', error);
    return null;
  }
}

/**
 * Get the VAPID public key from the server
 */
async function getVapidPublicKey(): Promise<string | null> {
  try {
    const { data } = await api.get<{ publicKey: string }>('/push/vapid-public-key');
    return data.publicKey || null;
  } catch {
    console.warn('🔔 Failed to fetch VAPID public key');
    return null;
  }
}

/**
 * Subscribe to push notifications
 * Returns true if subscription was successful
 */
export async function subscribeToPush(): Promise<boolean> {
  if (!isPushSupported()) {
    console.warn('🔔 Push notifications not supported');
    return false;
  }

  try {
    const registration = await registerServiceWorker();
    if (!registration) return false;

    // Request permission
    const permission = await requestPermission();
    if (permission !== 'granted') {
      console.warn('🔔 Notification permission not granted');
      return false;
    }

    // Get VAPID key
    const vapidPublicKey = await getVapidPublicKey();
    if (!vapidPublicKey) return false;

    // Convert the VAPID key from base64 to Uint8Array
    const applicationServerKey = urlBase64ToUint8Array(vapidPublicKey);

    // Subscribe to push
    const existingSubscription = await registration.pushManager.getSubscription();
    if (existingSubscription) {
      // Check if subscription is still valid (same key)
      const existingKey = existingSubscription.options.applicationServerKey;
      if (existingKey && arraysEqual(new Uint8Array(existingKey), applicationServerKey)) {
        // Already subscribed with same key — ensure it's saved on server
        const subJson = existingSubscription.toJSON();
        if (subJson.endpoint) {
          await saveSubscription(subJson.endpoint, subJson.keys!);
        }
        return true;
      }
      // Different key, unsubscribe first
      await existingSubscription.unsubscribe();
    }

    const subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey,
    });

    // Send subscription to server
    const subJson = subscription.toJSON();
    if (!subJson.endpoint || !subJson.keys) return false;

    await saveSubscription(subJson.endpoint, subJson.keys);
    console.log('🔔 Push subscription successful');
    return true;
  } catch (error) {
    console.error('🔔 Push subscription failed:', error);
    return false;
  }
}

/**
 * Unsubscribe from push notifications
 */
export async function unsubscribeFromPush(): Promise<boolean> {
  if (!isPushSupported()) return false;

  try {
    const registration = await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();

    if (subscription) {
      const subJson = subscription.toJSON();
      await subscription.unsubscribe();

      // Remove from server
      if (subJson.endpoint) {
        try {
          await api.post('/push/unsubscribe', { endpoint: subJson.endpoint });
        } catch {
          // Ignore server errors during unsubscribe
        }
      }
    }

    console.log('🔔 Push unsubscribed');
    return true;
  } catch (error) {
    console.error('🔔 Push unsubscribe failed:', error);
    return false;
  }
}

/**
 * Save the subscription to the server
 */
async function saveSubscription(endpoint: string, keys: { auth: string; p256dh: string }) {
  try {
    await api.post('/push/subscribe', {
      endpoint,
      keys,
      userAgent: navigator.userAgent,
    });
  } catch (error) {
    console.error('🔔 Failed to save subscription:', error);
  }
}

/**
 * Convert a base64 URL-safe string to a Uint8Array
 */
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

/**
 * Compare two Uint8Arrays
 */
function arraysEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}
