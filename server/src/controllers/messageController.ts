import { Response } from 'express';
import { Message } from '../models/Message';
import { Thread } from '../models/Thread';
import { Channel } from '../models/Channel';
import { AuthRequest } from '../middleware/auth';
import { getIO } from '../socket';

export async function getMessages(req: AuthRequest, res: Response) {
  try {
    const { channelId } = req.params;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const skip = (page - 1) * limit;

    const channel = await Channel.findById(channelId);
    if (!channel) return res.status(404).json({ error: 'Channel not found' });
    if (!channel.members.some((m) => m.toString() === req.userId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Get messages with reply counts from Thread collection
    const messages = await Message.find({ channel: channelId })
      .populate('sender', 'name email avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    // Attach replyCount from Thread collection
    const messageIds = messages.map((m) => m._id);
    const threads = await Thread.find({ parentMessage: { $in: messageIds } }).lean();
    const threadMap = new Map(threads.map((t) => [t.parentMessage.toString(), t]));

    const messagesWithReplies = messages.map((m) => {
      const msg = m.toObject();
      const thread = threadMap.get(m._id.toString());
      (msg as any).replyCount = thread?.replyCount || 0;
      return msg;
    });

    const total = await Message.countDocuments({ channel: channelId });

    res.json({
      messages: messagesWithReplies.reverse(),
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
}

export async function sendMessage(req: AuthRequest, res: Response) {
  try {
    const { channelId } = req.params;
    const { content, attachments } = req.body;

    if ((!content || !content.trim()) && (!attachments || attachments.length === 0)) {
      return res.status(400).json({ error: 'Message content or attachment is required' });
    }

    const channel = await Channel.findById(channelId);
    if (!channel) return res.status(404).json({ error: 'Channel not found' });
    if (!channel.members.some((m) => m.toString() === req.userId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const message = new Message({
      channel: channelId,
      sender: req.userId,
      content: content?.trim() || '',
      attachments: attachments || [],
    });
    await message.save();

    // Update channel's last message
    channel.lastMessage = {
      content: message.content,
      sender: message.sender,
      timestamp: message.createdAt,
    };
    channel.updatedAt = new Date();
    await channel.save();

    const populated = await Message.findById(message._id)
      .populate('sender', 'name email avatar');

    res.status(201).json(populated);
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ error: 'Failed to send message' });
  }
}

export async function updateMessage(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params;
    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Message content is required' });
    }

    const message = await Message.findById(id);
    if (!message) return res.status(404).json({ error: 'Message not found' });
    if (message.sender.toString() !== req.userId) {
      return res.status(403).json({ error: 'Can only edit your own messages' });
    }

    message.content = content.trim();
    message.edited = true;
    message.updatedAt = new Date();
    await message.save();

    const populated = await Message.findById(message._id)
      .populate('sender', 'name email avatar');

    // Emit socket event for real-time update
    try {
      getIO().to(`channel:${message.channel}`).emit('message:updated', populated);
    } catch {
      // Socket not initialized yet
    }

    res.json(populated);
  } catch (error) {
    console.error('Update message error:', error);
    res.status(500).json({ error: 'Failed to update message' });
  }
}

export async function deleteMessage(req: AuthRequest, res: Response) {
  try {
    const message = await Message.findById(req.params.id);
    if (!message) return res.status(404).json({ error: 'Message not found' });
    if (message.sender.toString() !== req.userId) {
      return res.status(403).json({ error: 'Can only delete your own messages' });
    }

    await Message.findByIdAndDelete(req.params.id);
    res.json({ message: 'Message deleted' });
  } catch (error) {
    console.error('Delete message error:', error);
    res.status(500).json({ error: 'Failed to delete message' });
  }
}
