import { Response } from 'express';
import { Post } from '../models/Post';
import { User } from '../models/User';
import { AuthRequest } from '../middleware/auth';

export async function createPost(req: AuthRequest, res: Response) {
  try {
    const { content, media } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Content is required' });
    }

    const post = new Post({
      author: req.userId,
      content: content.trim(),
      media: media || '',
    });
    await post.save();

    const populated = await Post.findById(post._id)
      .populate('author', 'name avatar status');

    res.status(201).json(populated);
  } catch (error) {
    console.error('Create post error:', error);
    res.status(500).json({ error: 'Failed to create post' });
  }
}

export async function getUserPosts(req: AuthRequest, res: Response) {
  try {
    const { userId } = req.params;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

    const posts = await Post.find({ author: userId })
      .populate('author', 'name avatar status')
      .populate('comments.user', 'name avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Post.countDocuments({ author: userId });

    // Check which posts the current user liked
    const postsWithLikes = posts.map((p) => {
      const postObj = p.toObject();
      return {
        ...postObj,
        liked: postObj.likes.some((id: any) => id.toString() === req.userId),
        likeCount: postObj.likes.length,
      };
    });

    res.json({
      posts: postsWithLikes,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error('Get posts error:', error);
    res.status(500).json({ error: 'Failed to fetch posts' });
  }
}

export async function getFeed(req: AuthRequest, res: Response) {
  try {
    const currentUser = await User.findById(req.userId);
    if (!currentUser) return res.status(404).json({ error: 'User not found' });

    // Get posts from friends + own posts
    const friendIds = [...currentUser.friends.map((f: any) => f.toString()), req.userId];
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

    const posts = await Post.find({ author: { $in: friendIds } })
      .populate('author', 'name avatar status')
      .populate('comments.user', 'name avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const postsWithLikes = posts.map((p) => {
      const postObj = p.toObject();
      return {
        ...postObj,
        liked: postObj.likes.some((id: any) => id.toString() === req.userId),
        likeCount: postObj.likes.length,
      };
    });

    const total = await Post.countDocuments({ author: { $in: friendIds } });

    res.json({
      posts: postsWithLikes,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error('Get feed error:', error);
    res.status(500).json({ error: 'Failed to fetch feed' });
  }
}

export async function deletePost(req: AuthRequest, res: Response) {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });
    if (post.author.toString() !== req.userId) {
      return res.status(403).json({ error: 'Can only delete your own posts' });
    }

    await Post.findByIdAndDelete(req.params.id);
    res.json({ message: 'Post deleted' });
  } catch (error) {
    console.error('Delete post error:', error);
    res.status(500).json({ error: 'Failed to delete post' });
  }
}

export async function likePost(req: AuthRequest, res: Response) {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });

    const idx = post.likes.findIndex((id) => id.toString() === req.userId);
    if (idx !== -1) {
      post.likes.splice(idx, 1); // Unlike
    } else {
      post.likes.push(req.userId as any); // Like
    }
    await post.save();

    res.json({
      liked: idx === -1,
      likeCount: post.likes.length,
    });
  } catch (error) {
    console.error('Like post error:', error);
    res.status(500).json({ error: 'Failed to like post' });
  }
}

export async function addComment(req: AuthRequest, res: Response) {
  try {
    const { content } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Comment is required' });
    }

    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found' });

    post.comments.push({ user: req.userId as any, content: content.trim(), createdAt: new Date() });
    await post.save();

    const updated = await Post.findById(post._id)
      .populate('author', 'name avatar status')
      .populate('comments.user', 'name avatar');

    res.status(201).json(updated);
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({ error: 'Failed to add comment' });
  }
}
