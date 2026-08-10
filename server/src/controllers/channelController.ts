import { Response } from 'express';
import { Channel } from '../models/Channel';
import { AuthRequest } from '../middleware/auth';

export async function createChannel(req: AuthRequest, res: Response) {
  try {
    const { name, description, members } = req.body;
    if (!name) return res.status(400).json({ error: 'Channel name is required' });

    const allMembers = [req.userId, ...(members || [])];
    const channel = new Channel({
      name,
      description: description || '',
      isDM: false,
      members: allMembers,
      createdBy: req.userId,
    });
    await channel.save();

    const populated = await Channel.findById(channel._id)
      .populate('members', 'name email avatar status lastSeen')
      .populate('createdBy', 'name email avatar');
    res.status(201).json(populated);
  } catch (error) {
    console.error('Create channel error:', error);
    res.status(500).json({ error: 'Failed to create channel' });
  }
}

export async function createDMChannel(req: AuthRequest, res: Response) {
  try {
    const { userId } = req.body;
    if (!userId) return res.status(400).json({ error: 'userId is required' });

    // Check if DM already exists between these two users
    const existing = await Channel.findOne({
      isDM: true,
      members: { $all: [req.userId, userId], $size: 2 },
    });
    if (existing) {
      const populated = await Channel.findById(existing._id)
        .populate('members', 'name email avatar status lastSeen')
        .populate('createdBy', 'name email avatar');
      return res.json(populated);
    }

    const channel = new Channel({
      name: 'dm',
      isDM: true,
      members: [req.userId, userId],
      createdBy: req.userId,
    });
    await channel.save();

    const populated = await Channel.findById(channel._id)
      .populate('members', 'name email avatar status lastSeen')
      .populate('createdBy', 'name email avatar');
    res.status(201).json(populated);
  } catch (error) {
    console.error('Create DM error:', error);
    res.status(500).json({ error: 'Failed to create DM' });
  }
}

export async function getChannels(req: AuthRequest, res: Response) {
  try {
    const channels = await Channel.find({ members: req.userId })
      .populate('members', 'name email avatar status lastSeen')
      .populate('createdBy', 'name email avatar')
      .populate('lastMessage.sender', 'name email avatar')
      .sort({ updatedAt: -1 });
    res.json(channels);
  } catch (error) {
    console.error('Get channels error:', error);
    res.status(500).json({ error: 'Failed to fetch channels' });
  }
}

export async function getChannelById(req: AuthRequest, res: Response) {
  try {
    const channel = await Channel.findById(req.params.id)
      .populate('members', 'name email avatar status lastSeen')
      .populate('createdBy', 'name email avatar');

    if (!channel) return res.status(404).json({ error: 'Channel not found' });
    if (!channel.members.some((m) => m._id.toString() === req.userId)) {
      return res.status(403).json({ error: 'Access denied' });
    }
    res.json(channel);
  } catch (error) {
    console.error('Get channel error:', error);
    res.status(500).json({ error: 'Failed to fetch channel' });
  }
}
