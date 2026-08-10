import { Response } from 'express';
import { Reaction } from '../models/Reaction';
import { Message } from '../models/Message';
import { Channel } from '../models/Channel';
import { AuthRequest } from '../middleware/auth';

export async function getReactions(req: AuthRequest, res: Response) {
  try {
    const { messageId } = req.params;

    const message = await Message.findById(messageId);
    if (!message) return res.status(404).json({ error: 'Message not found' });

    const channel = await Channel.findById(message.channel);
    if (!channel) return res.status(404).json({ error: 'Channel not found' });
    if (!channel.members.some((m) => m.toString() === req.userId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Group reactions by emoji with user details
    const reactions = await Reaction.find({ message: messageId })
      .populate('user', 'name email avatar')
      .sort({ createdAt: -1 });

    // Aggregate: group by emoji
    const grouped: Record<string, { emoji: string; count: number; users: any[]; hasReacted: boolean }> = {};
    for (const r of reactions) {
      if (!grouped[r.emoji]) {
        grouped[r.emoji] = { emoji: r.emoji, count: 0, users: [], hasReacted: false };
      }
      grouped[r.emoji].count++;
      grouped[r.emoji].users.push(r.user);
      if (r.user._id.toString() === req.userId) {
        grouped[r.emoji].hasReacted = true;
      }
    }

    res.json(Object.values(grouped));
  } catch (error) {
    console.error('Get reactions error:', error);
    res.status(500).json({ error: 'Failed to get reactions' });
  }
}

export async function addReaction(req: AuthRequest, res: Response) {
  try {
    const { messageId } = req.params;
    const { emoji } = req.body;

    if (!emoji) return res.status(400).json({ error: 'Emoji is required' });

    const message = await Message.findById(messageId);
    if (!message) return res.status(404).json({ error: 'Message not found' });

    const channel = await Channel.findById(message.channel);
    if (!channel) return res.status(404).json({ error: 'Channel not found' });
    if (!channel.members.some((m) => m.toString() === req.userId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Check if reaction already exists (toggle behavior)
    const existing = await Reaction.findOne({
      message: messageId,
      user: req.userId,
      emoji,
    });

    if (existing) {
      // Remove reaction (toggle off)
      await Reaction.findByIdAndDelete(existing._id);
      return res.json({ action: 'removed', emoji, messageId });
    }

    const reaction = new Reaction({
      message: messageId,
      channel: message.channel,
      user: req.userId,
      emoji,
    });
    await reaction.save();

    const populated = await Reaction.findById(reaction._id)
      .populate('user', 'name email avatar');

    res.status(201).json({ action: 'added', reaction: populated });
  } catch (error) {
    console.error('Add reaction error:', error);
    res.status(500).json({ error: 'Failed to add reaction' });
  }
}

export async function removeReaction(req: AuthRequest, res: Response) {
  try {
    const { reactionId } = req.params;

    const reaction = await Reaction.findById(reactionId);
    if (!reaction) return res.status(404).json({ error: 'Reaction not found' });
    if (reaction.user.toString() !== req.userId) {
      return res.status(403).json({ error: 'Can only remove your own reactions' });
    }

    await Reaction.findByIdAndDelete(reactionId);
    res.json({ action: 'removed', messageId: reaction.message, emoji: reaction.emoji });
  } catch (error) {
    console.error('Remove reaction error:', error);
    res.status(500).json({ error: 'Failed to remove reaction' });
  }
}
