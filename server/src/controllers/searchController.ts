import { Response } from 'express';
import { Message } from '../models/Message';
import { Channel } from '../models/Channel';
import { AuthRequest } from '../middleware/auth';

export async function searchMessages(req: AuthRequest, res: Response) {
  try {
    const { q, channelId, page, limit } = req.query;
    const query = (q as string)?.trim();
    if (!query) return res.json({ results: [], total: 0 });

    const pageNum = parseInt(page as string) || 1;
    const limitNum = Math.min(parseInt(limit as string) || 20, 50);
    const skip = (pageNum - 1) * limitNum;

    const filter: any = { content: { $regex: query, $options: 'i' } };

    // If channelId is provided, search only within that channel
    // Otherwise search channels the user is a member of
    if (channelId) {
      filter.channel = channelId;
    } else {
      const userChannels = await Channel.find({
        $or: [
          { createdBy: req.userId },
          { members: req.userId },
          { isDM: false },
        ],
      }).select('_id');
      filter.channel = { $in: userChannels.map((c) => c._id) };
    }

    const [results, total] = await Promise.all([
      Message.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .populate('sender', 'name avatar')
        .populate('channel', 'name isDM')
        .lean(),
      Message.countDocuments(filter),
    ]);

    res.json({
      results,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
    });
  } catch (error) {
    console.error('Search messages error:', error);
    res.status(500).json({ error: 'Failed to search messages' });
  }
}

export async function searchFiles(req: AuthRequest, res: Response) {
  try {
    const { q, page, limit } = req.query;
    const query = (q as string)?.trim();
    if (!query) return res.json({ results: [], total: 0 });

    const pageNum = parseInt(page as string) || 1;
    const limitNum = Math.min(parseInt(limit as string) || 20, 50);
    const skip = (pageNum - 1) * limitNum;

    const userChannels = await Channel.find({
      $or: [
        { createdBy: req.userId },
        { members: req.userId },
        { isDM: false },
      ],
    }).select('_id');
    const channelIds = userChannels.map((c) => c._id);

    // Search for messages with attachments matching the query
    const filter: any = {
      channel: { $in: channelIds },
      'attachments.originalName': { $regex: query, $options: 'i' },
    };

    const [results, total] = await Promise.all([
      Message.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .populate('sender', 'name avatar')
        .populate('channel', 'name isDM')
        .lean(),
      Message.countDocuments(filter),
    ]);

    // Flatten attachments into search results
    const fileResults = results.flatMap((msg: any) =>
      msg.attachments
        .filter((att: any) => new RegExp(query, 'i').test(att.originalName))
        .map((att: any) => ({
          ...att,
          messageId: msg._id,
          messageContent: msg.content?.substring(0, 100),
          channel: msg.channel,
          sender: msg.sender,
          createdAt: msg.createdAt,
        }))
    );

    res.json({
      results: fileResults.slice(0, limitNum),
      total: fileResults.length,
      page: pageNum,
      pages: Math.ceil(fileResults.length / limitNum),
    });
  } catch (error) {
    console.error('Search files error:', error);
    res.status(500).json({ error: 'Failed to search files' });
  }
}

export async function searchChannels(req: AuthRequest, res: Response) {
  try {
    const { q } = req.query;
    const query = (q as string)?.trim();
    if (!query) return res.json([]);

    const channels = await Channel.find({
      isDM: false,
      name: { $regex: query, $options: 'i' },
    })
      .select('name description createdAt')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    res.json(channels);
  } catch (error) {
    console.error('Search channels error:', error);
    res.status(500).json({ error: 'Failed to search channels' });
  }
}
