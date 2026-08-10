import { Response } from 'express';
import mongoose from 'mongoose';
import { Channel } from '../models/Channel';
import { Message } from '../models/Message';
import { AuthRequest } from '../middleware/auth';

// POST /api/pins/:channelId/:messageId — Pin a message
export async function pinMessage(req: AuthRequest, res: Response) {
  try {
    const { channelId, messageId } = req.params;

    const channel = await Channel.findById(channelId);
    if (!channel) return res.status(404).json({ error: 'Channel not found' });
    if (!channel.members.some((m) => m.toString() === req.userId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const message = await Message.findById(messageId);
    if (!message) return res.status(404).json({ error: 'Message not found' });

    // Check if already pinned
    const alreadyPinned = channel.pinnedMessages?.find(
      (p) => p.message.toString() === messageId
    );
    if (alreadyPinned) {
      return res.status(400).json({ error: 'Message is already pinned' });
    }

    channel.pinnedMessages.push({
      message: message._id,
      pinnedBy: new mongoose.Types.ObjectId(req.userId!),
      pinnedAt: new Date(),
    });
    await channel.save();

    // Populate and return all pinned messages
    const populated = await Channel.findById(channelId)
      .select('pinnedMessages')
      .populate({
        path: 'pinnedMessages.message',
        populate: { path: 'sender', select: 'name email avatar' },
      })
      .populate('pinnedMessages.pinnedBy', 'name email avatar');

    res.json({ pinnedMessages: populated?.pinnedMessages || [] });
  } catch (error) {
    console.error('Pin message error:', error);
    res.status(500).json({ error: 'Failed to pin message' });
  }
}

// DELETE /api/pins/:channelId/:messageId — Unpin a message
export async function unpinMessage(req: AuthRequest, res: Response) {
  try {
    const { channelId, messageId } = req.params;

    const channel = await Channel.findById(channelId);
    if (!channel) return res.status(404).json({ error: 'Channel not found' });
    if (!channel.members.some((m) => m.toString() === req.userId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    channel.pinnedMessages = channel.pinnedMessages.filter(
      (p) => p.message.toString() !== messageId
    );
    await channel.save();

    // Populate and return remaining pinned messages
    const populated = await Channel.findById(channelId)
      .select('pinnedMessages')
      .populate({
        path: 'pinnedMessages.message',
        populate: { path: 'sender', select: 'name email avatar' },
      })
      .populate('pinnedMessages.pinnedBy', 'name email avatar');

    res.json({ pinnedMessages: populated?.pinnedMessages || [] });
  } catch (error) {
    console.error('Unpin message error:', error);
    res.status(500).json({ error: 'Failed to unpin message' });
  }
}

// GET /api/pins/:channelId — Get all pinned messages for a channel
export async function getPinnedMessages(req: AuthRequest, res: Response) {
  try {
    const { channelId } = req.params;

    const channel = await Channel.findById(channelId)
      .select('pinnedMessages')
      .populate({
        path: 'pinnedMessages.message',
        populate: { path: 'sender', select: 'name email avatar' },
      })
      .populate('pinnedMessages.pinnedBy', 'name email avatar');

    if (!channel) return res.status(404).json({ error: 'Channel not found' });

    res.json({ pinnedMessages: channel.pinnedMessages || [] });
  } catch (error) {
    console.error('Get pinned messages error:', error);
    res.status(500).json({ error: 'Failed to get pinned messages' });
  }
}
