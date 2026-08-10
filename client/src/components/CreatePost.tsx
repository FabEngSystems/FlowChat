import { useState } from 'react';
import { postApi } from '../services/api';
import type { Post } from '../types';

interface CreatePostProps {
  onCreated: (post: Post) => void;
}

export default function CreatePost({ onCreated }: CreatePostProps) {
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const post = await postApi.create({ content: content.trim() });
      onCreated(post);
      setContent('');
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Failed to create post');
    } finally {
      setSubmitting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className="create-post">
      <form className="create-post-form" onSubmit={handleSubmit}>
        <textarea
          className="create-post-input"
          placeholder="What's on your mind?"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={1000}
          rows={3}
        />
        {error && <div className="create-post-error">{error}</div>}
        <div className="create-post-footer">
          <span className="create-post-char-count">{content.length}/1000</span>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={!content.trim() || submitting}
          >
            {submitting ? 'Posting...' : 'Post'}
          </button>
        </div>
      </form>
    </div>
  );
}
