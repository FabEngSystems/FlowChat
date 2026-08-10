import { Response } from 'express';
import { User } from '../models/User';
import { AuthRequest } from '../middleware/auth';

export async function addFriend(req: AuthRequest, res: Response) {
  try {
    const { userId } = req.params;
    if (userId === req.userId) {
      return res.status(400).json({ error: 'Cannot add yourself as friend' });
    }

    const target = await User.findById(userId);
    if (!target) return res.status(404).json({ error: 'User not found' });

    const currentUser = await User.findById(req.userId);
    if (!currentUser) return res.status(404).json({ error: 'User not found' });

    // Check if already friends
    if (currentUser.friends.some((f) => f.toString() === userId)) {
      return res.status(400).json({ error: 'Already friends' });
    }

    currentUser.friends.push(userId as any);
    target.friends.push(req.userId as any);
    await currentUser.save();
    await target.save();

    res.json({ message: 'Friend added' });
  } catch (error) {
    console.error('Add friend error:', error);
    res.status(500).json({ error: 'Failed to add friend' });
  }
}

export async function removeFriend(req: AuthRequest, res: Response) {
  try {
    const { userId } = req.params;
    const currentUser = await User.findById(req.userId);
    const target = await User.findById(userId);

    if (currentUser) {
      currentUser.friends = currentUser.friends.filter((f) => f.toString() !== userId);
      await currentUser.save();
    }
    if (target) {
      target.friends = target.friends.filter((f) => f.toString() !== req.userId);
      await target.save();
    }

    res.json({ message: 'Friend removed' });
  } catch (error) {
    console.error('Remove friend error:', error);
    res.status(500).json({ error: 'Failed to remove friend' });
  }
}

export async function getFriends(req: AuthRequest, res: Response) {
  try {
    const { userId } = req.params;
    const user = await User.findById(userId)
      .populate('friends', 'name avatar bio status lastSeen');

    if (!user) return res.status(404).json({ error: 'User not found' });

    res.json(user.friends);
  } catch (error) {
    console.error('Get friends error:', error);
    res.status(500).json({ error: 'Failed to fetch friends' });
  }
}
