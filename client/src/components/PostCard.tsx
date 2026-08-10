import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { postApi } from '../services/api';
import type { Post } from '../types';

interface PostCardProps {
  post: Post;
  onDeleted?: (postId: string) => void;
  onUpdated?: (post: Post) => void;
}

export default function PostCard({ post, onDeleted, onUpdated }: PostCardProps) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [liked, setLiked] = useState(post.liked);
  const [likeCount, setLikeCount] = useState(post.likeCount);
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [currentPost, setCurrentPost] = useState(post);
  const [liking, setLiking] = useState(false);

  const isOwn = user?.id === post.author?.id || user?.id === post.author?._id;
  const authorId = post.author?.id || post.author?._id;
  const authorName = post.author?.name || 'Unknown';
  const authorAvatar = post.author?.avatar;

  const handleLike = async () => {
    if (liking) return;
    setLiking(true);
    try {
      const res = await postApi.like(post._id);
      setLiked(res.liked);
      setLikeCount(res.likeCount);
    } catch (err) {
      console.error('Failed to like post:', err);
    } finally {
      setLiking(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Delete this post?')) return;
    setDeleting(true);
    try {
      await postApi.delete(post._id);
      onDeleted?.(post._id);
    } catch (err) {
      console.error('Failed to delete post:', err);
      setDeleting(false);
    }
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || submitting) return;
    setSubmitting(true);
    try {
      const updated = await postApi.comment(post._id, commentText.trim());
      setCurrentPost(updated);
      setCommentText('');
      onUpdated?.(updated);
    } catch (err) {
      console.error('Failed to add comment:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className={`post-card ${deleting ? 'post-deleting' : ''}`}>
      <div className="post-header">
        <div className="post-author" onClick={() => navigate(`/profile/${authorId}`)}>
          <div className="post-avatar">
            {authorAvatar ? (
              <img src={authorAvatar} alt="" />
            ) : (
              <span>{authorName.charAt(0).toUpperCase()}</span>
            )}
          </div>
          <div className="post-author-info">
            <span className="post-author-name">{authorName}</span>
            <span className="post-date">{formatDate(currentPost.createdAt)}</span>
          </div>
        </div>
        {isOwn && (
          <button className="post-delete-btn" onClick={handleDelete} title="Delete post">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 6h18M8 6V4a1 1 0 011-1h6a1 1 0 011 1v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
            </svg>
          </button>
        )}
      </div>

      <div className="post-content">
        <p>{currentPost.content}</p>
      </div>

      {currentPost.media && (
        <div className="post-media">
          <img src={currentPost.media} alt="Post attachment" />
        </div>
      )}

      <div className="post-stats">
        <span className="post-stat">{likeCount} {likeCount === 1 ? 'like' : 'likes'}</span>
        <span className="post-stat">{currentPost.comments?.length || 0} {currentPost.comments?.length === 1 ? 'comment' : 'comments'}</span>
      </div>

      <div className="post-actions">
        <button className={`post-action-btn ${liked ? 'liked' : ''}`} onClick={handleLike} disabled={liking}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill={liked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
            <path d="M14 9V5a3 3 0 00-3-3l-4 9v11h11.28a2 2 0 002-1.7l1.38-9a2 2 0 00-2-2.3H14zM7 22H4a2 2 0 01-2-2v-7a2 2 0 012-2h3" />
          </svg>
          <span>{liked ? 'Liked' : 'Like'}</span>
        </button>
        <button className="post-action-btn" onClick={() => setShowComments(!showComments)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2v10z" />
          </svg>
          <span>Comment</span>
        </button>
      </div>

      {showComments && (
        <div className="post-comments-section">
          {currentPost.comments && currentPost.comments.length > 0 && (
            <div className="post-comments-list">
              {currentPost.comments.map((c) => (
                <div key={c._id} className="post-comment">
                  <div className="post-comment-avatar">
                    {c.user?.avatar ? (
                      <img src={c.user.avatar} alt="" />
                    ) : (
                      <span>{(c.user?.name || '?').charAt(0).toUpperCase()}</span>
                    )}
                  </div>
                  <div className="post-comment-body">
                    <span className="post-comment-author">{c.user?.name || 'Unknown'}</span>
                    <p className="post-comment-text">{c.content}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
          <form className="post-comment-form" onSubmit={handleComment}>
            <input
              type="text"
              placeholder="Write a comment..."
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              maxLength={300}
              className="post-comment-input"
            />
            <button type="submit" className="btn btn-primary btn-sm" disabled={!commentText.trim() || submitting}>
              Post
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
