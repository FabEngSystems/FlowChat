import { Response } from 'express';
import { Poll } from '../models/Poll';
import { Message } from '../models/Message';
import { Channel } from '../models/Channel';
import { AuthRequest } from '../middleware/auth';
import { getIO } from '../socket';

export async function createPoll(req: AuthRequest, res: Response) {
  try {
    const { channelId, question, options } = req.body;

    if (!question || !options || options.length < 2) {
      return res.status(400).json({ error: 'Question and at least 2 options required' });
    }

    const channel = await Channel.findById(channelId);
    if (!channel) return res.status(404).json({ error: 'Channel not found' });
    if (!channel.members.some((m) => m.toString() === req.userId)) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Create a system message for the poll
    const message = new Message({
      channel: channelId,
      sender: req.userId,
      content: `📊 Poll: ${question}`,
    });
    await message.save();

    const populatedMessage = await Message.findById(message._id)
      .populate('sender', 'name email avatar');

    const poll = new Poll({
      channel: channelId,
      message: message._id,
      question,
      options: options.map((opt: string) => ({ text: opt, votes: [] })),
      createdBy: req.userId,
    });
    await poll.save();

    // Update channel's last message
    channel.lastMessage = {
      content: message.content,
      sender: message.sender,
      timestamp: message.createdAt,
    };
    channel.updatedAt = new Date();
    await channel.save();

    const populatedPoll = await Poll.findById(poll._id)
      .populate('createdBy', 'name email avatar');

    // Broadcast poll via socket
    getIO().to(`channel:${channelId}`).emit('poll:created', {
      poll: populatedPoll,
      message: populatedMessage,
    });

    res.status(201).json({ poll: populatedPoll, message: populatedMessage });
  } catch (error) {
    console.error('Create poll error:', error);
    res.status(500).json({ error: 'Failed to create poll' });
  }
}

export async function getPolls(req: AuthRequest, res: Response) {
  try {
    const { channelId } = req.params;
    const polls = await Poll.find({ channel: channelId })
      .populate('createdBy', 'name email avatar')
      .sort({ createdAt: -1 })
      .limit(20);

    res.json(polls);
  } catch (error) {
    console.error('Get polls error:', error);
    res.status(500).json({ error: 'Failed to fetch polls' });
  }
}

export async function votePoll(req: AuthRequest, res: Response) {
  try {
    const { pollId } = req.params;
    const { optionIndex } = req.body;

    const poll = await Poll.findById(pollId);
    if (!poll) return res.status(404).json({ error: 'Poll not found' });
    if (poll.isClosed) return res.status(400).json({ error: 'Poll is closed' });
    if (optionIndex < 0 || optionIndex >= poll.options.length) {
      return res.status(400).json({ error: 'Invalid option index' });
    }

    // Remove user's vote from all options
    for (const option of poll.options) {
      const idx = option.votes.findIndex((v) => v.toString() === req.userId);
      if (idx !== -1) option.votes.splice(idx, 1);
    }

    // Add vote to selected option
    poll.options[optionIndex].votes.push(req.userId as any);
    await poll.save();

    const updatedPoll = await Poll.findById(pollId)
      .populate('createdBy', 'name email avatar');

    getIO().to(`channel:${poll.channel.toString()}`).emit('poll:vote', updatedPoll);

    res.json(updatedPoll);
  } catch (error) {
    console.error('Vote poll error:', error);
    res.status(500).json({ error: 'Failed to vote' });
  }
}

export async function closePoll(req: AuthRequest, res: Response) {
  try {
    const { pollId } = req.params;
    const poll = await Poll.findById(pollId);
    if (!poll) return res.status(404).json({ error: 'Poll not found' });
    if (poll.createdBy.toString() !== req.userId) {
      return res.status(403).json({ error: 'Only poll creator can close' });
    }

    poll.isClosed = true;
    await poll.save();

    getIO().to(`channel:${poll.channel.toString()}`).emit('poll:closed', { pollId });

    res.json({ message: 'Poll closed' });
  } catch (error) {
    console.error('Close poll error:', error);
    res.status(500).json({ error: 'Failed to close poll' });
  }
}
