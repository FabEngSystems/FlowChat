import { Response } from 'express';
import { User } from '../models/User';
import { Post } from '../models/Post';
import { AuthRequest } from '../middleware/auth';

export async function getProfile(req: AuthRequest, res: Response) {
  try {
    const { userId } = req.params;
    const profile = await User.findById(userId)
      .select('-password')
      .populate('friends', 'name avatar status');

    if (!profile) return res.status(404).json({ error: 'User not found' });

    // Count posts
    const postCount = await Post.countDocuments({ author: userId });

    // Check if current user is friend
    const isFriend = profile.friends.some((f: any) => f._id.toString() === req.userId);

    res.json({
      profile: {
        id: profile._id,
        email: profile.email,
        name: profile.name,
        bio: profile.bio,
        avatar: profile.avatar,
        banner: profile.banner,
        status: profile.status,
        friends: profile.friends,
        friendCount: profile.friends.length,
        postCount,
        lastSeen: profile.lastSeen,
        createdAt: profile.createdAt,
      },
      isFriend,
      isOwn: profile._id.toString() === req.userId,
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
}

export async function updateProfile(req: AuthRequest, res: Response) {
  try {
    const { name, bio, avatar, banner } = req.body;
    const updates: any = {};
    if (name !== undefined) updates.name = name;
    if (bio !== undefined) updates.bio = bio;
    if (avatar !== undefined) updates.avatar = avatar;
    if (banner !== undefined) updates.banner = banner;

    const user = await User.findByIdAndUpdate(req.userId, updates, { new: true })
      .select('-password');

    if (!user) return res.status(404).json({ error: 'User not found' });

    res.json({
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        bio: user.bio,
        avatar: user.avatar,
        banner: user.banner,
        status: user.status,
        lastSeen: user.lastSeen,
      },
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
}

export async function searchUsers(req: AuthRequest, res: Response) {
  try {
    const { q } = req.query;
    if (!q || typeof q !== 'string') return res.json([]);

    const users = await User.find({
      _id: { $ne: req.userId },
      name: { $regex: q, $options: 'i' },
    }).select('name email avatar status lastSeen bio').limit(20);

    res.json(users.map((u) => ({
      id: u._id,
      name: u.name,
      email: u.email,
      avatar: u.avatar,
      bio: u.bio,
      status: u.status,
      lastSeen: u.lastSeen,
    })));
  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({ error: 'Failed to search users' });
  }
}
