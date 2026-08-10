import { Response } from 'express';
import { Message } from '../models/Message';
import { Channel } from '../models/Channel';
import { User } from '../models/User';
import { AuthRequest } from '../middleware/auth';

export async function getDashboardStats(req: AuthRequest, res: Response) {
  try {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    const [totalMessages, totalChannels, totalUsers, messagesToday, activeUsersToday] = await Promise.all([
      Message.countDocuments(),
      Channel.countDocuments({ isDM: false }),
      User.countDocuments(),
      Message.countDocuments({ createdAt: { $gte: todayStart } }),
      User.countDocuments({ status: 'online' }),
    ]);

    res.json({
      totalMessages,
      totalChannels,
      totalUsers,
      messagesToday,
      activeUsersToday,
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
}

export async function getMessagesOverTime(req: AuthRequest, res: Response) {
  try {
    // Last 14 days of message activity
    const days = 14;
    const data: { date: string; count: number }[] = [];

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const startOfDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());
      const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);

      const count = await Message.countDocuments({
        createdAt: { $gte: startOfDay, $lt: endOfDay },
      });

      data.push({
        date: startOfDay.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        count,
      });
    }

    res.json(data);
  } catch (error) {
    console.error('Messages over time error:', error);
    res.status(500).json({ error: 'Failed to fetch message timeline' });
  }
}

export async function getTopChannels(req: AuthRequest, res: Response) {
  try {
    const channels = await Channel.find({ isDM: false }).select('_id name').lean();
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const channelData = await Promise.all(
      channels.map(async (ch) => {
        const count = await Message.countDocuments({
          channel: ch._id,
          createdAt: { $gte: weekAgo },
        });
        return { name: ch.name, messages: count };
      })
    );

    // Sort by message count descending, take top 10
    channelData.sort((a, b) => b.messages - a.messages);
    res.json(channelData.slice(0, 10));
  } catch (error) {
    console.error('Top channels error:', error);
    res.status(500).json({ error: 'Failed to fetch top channels' });
  }
}

export async function getUserActivity(req: AuthRequest, res: Response) {
  try {
    const users = await User.find({}).select('name avatar status lastSeen createdAt').lean();
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const userData = await Promise.all(
      users.map(async (u: any) => {
        const messageCount = await Message.countDocuments({
          sender: u._id,
          createdAt: { $gte: weekAgo },
        });
        return {
          name: u.name,
          avatar: u.avatar,
          status: u.status,
          lastSeen: u.lastSeen,
          messages: messageCount,
          online: u.status === 'online',
        };
      })
    );

    userData.sort((a, b) => b.messages - a.messages);
    res.json(userData.slice(0, 20));
  } catch (error) {
    console.error('User activity error:', error);
    res.status(500).json({ error: 'Failed to fetch user activity' });
  }
}

export async function getHourlyActivity(req: AuthRequest, res: Response) {
  try {
    const hours = Array.from({ length: 24 }, (_, i) => i);
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const data = await Promise.all(
      hours.map(async (hour) => {
        const count = await Message.countDocuments({
          createdAt: {
            $gte: weekAgo,
            $expr: { $eq: [{ $hour: '$createdAt' }, hour] },
          },
        });
        return { hour: `${hour.toString().padStart(2, '0')}:00`, count };
      })
    );

    res.json(data);
  } catch (error) {
    console.error('Hourly activity error:', error);
    // Fallback: return empty data
    const hours = Array.from({ length: 24 }, (_, i) => i);
    res.json(hours.map((h) => ({ hour: `${h.toString().padStart(2, '0')}:00`, count: 0 })));
  }
}
