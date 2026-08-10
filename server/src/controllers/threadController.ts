import { Response } from 'express';
import { Thread } from '../models/Thread';
import { Reply } from '../models/Reply';
import { Message } from '../models/Message';
import { Channel } from '../models/Channel';
import { AuthRequest } from '../middleware/auth';

export async function createThread(req: AuthRequest, res: Response) {
  try {
    const { messageId } = req.body;
    if (!messageId) return res.status(400).json({ error: 'messageId is required' });

    const message = await Message.findById(messageId);
    if (!message) return res.status(404).json({ error: 'Message not found' });

    const channel = await Channel.findById(message.channel);
    if (!channel) return res.status(404).json({ error: 'Channel not found' });
    if (!channel.members.some((m) => m.toString() === req.userId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Check if thread already exists
    let thread = await Thread.findOne({ parentMessage: messageId });
    if (thread) return res.json(thread);

    thread = new Thread({
      channel: message.channel,
      parentMessage: messageId,
    });
    await thread.save();

    res.status(201).json(thread);
  } catch (error) {
    console.error('Create thread error:', error);
    res.status(500).json({ error: 'Failed to create thread' });
  }
}

export async function getThreadReplies(req: AuthRequest, res: Response) {
  try {
    const { threadId } = req.params;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;

    const thread = await Thread.findById(threadId);
    if (!thread) return res.status(404).json({ error: 'Thread not found' });

    const channel = await Channel.findById(thread.channel);
    if (!channel) return res.status(404).json({ error: 'Channel not found' });
    if (!channel.members.some((m) => m.toString() === req.userId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const parentMessage = await Message.findById(thread.parentMessage)
      .populate('sender', 'name email avatar');

    const skip = (page - 1) * limit;
    const replies = await Reply.find({ thread: threadId })
      .populate('sender', 'name email avatar')
      .sort({ createdAt: 1 })
      .skip(skip)
      .limit(limit);

    const total = await Reply.countDocuments({ thread: threadId });

    res.json({
      thread,
      parentMessage,
      replies,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error('Get thread replies error:', error);
    res.status(500).json({ error: 'Failed to get thread replies' });
  }
}

export async function addReply(req: AuthRequest, res: Response) {
  try {
    const { threadId } = req.params;
    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Content is required' });
    }

    const thread = await Thread.findById(threadId);
    if (!thread) return res.status(404).json({ error: 'Thread not found' });

    const channel = await Channel.findById(thread.channel);
    if (!channel) return res.status(404).json({ error: 'Channel not found' });
    if (!channel.members.some((m) => m.toString() === req.userId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const reply = new Reply({
      thread: threadId,
      channel: thread.channel,
      sender: req.userId,
      content: content.trim(),
    });
    await reply.save();

    // Update thread counters
    thread.replyCount += 1;
    thread.lastReplyAt = reply.createdAt;
    await thread.save();

    // Sync replyCount to parent message
    await Message.findByIdAndUpdate(thread.parentMessage, { replyCount: thread.replyCount });

    const populated = await Reply.findById(reply._id)
      .populate('sender', 'name email avatar');

    res.status(201).json({ reply: populated, thread });
  } catch (error) {
    console.error('Add reply error:', error);
    res.status(500).json({ error: 'Failed to add reply' });
  }
}

export async function deleteReply(req: AuthRequest, res: Response) {
  try {
    const { replyId } = req.params;

    const reply = await Reply.findById(replyId);
    if (!reply) return res.status(404).json({ error: 'Reply not found' });
    if (reply.sender.toString() !== req.userId) {
      return res.status(403).json({ error: 'Can only delete your own replies' });
    }

    const thread = await Thread.findById(reply.thread);
    await Reply.findByIdAndDelete(replyId);

    if (thread) {
      thread.replyCount = Math.max(0, thread.replyCount - 1);
      if (thread.replyCount === 0) {
        thread.lastReplyAt = undefined;
      } else {
        const lastReply = await Reply.findOne({ thread: thread._id })
          .sort({ createdAt: -1 });
        if (lastReply) thread.lastReplyAt = lastReply.createdAt;
      }
      await thread.save();

      // Sync replyCount back to parent message
      await Message.findByIdAndUpdate(thread.parentMessage, { replyCount: thread.replyCount });
    }

    res.json({ message: 'Reply deleted', threadId: reply.thread });
  } catch (error) {
    console.error('Delete reply error:', error);
    res.status(500).json({ error: 'Failed to delete reply' });
  }
}
