import { useState, useRef, useEffect, type FormEvent, type KeyboardEvent } from 'react';
import { useChat } from '../context/ChatContext';
import { useAuth } from '../context/AuthContext';

export default function ThreadPanel() {
  const { threadView, closeThread, addThreadReply, deleteThreadReply } = useChat();
  const { user } = useAuth();
  const [content, setContent] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [threadView.replies]);

  const handleSubmit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!content.trim() || sending) return;
    setSending(true);
    try {
      await addThreadReply(content);
      setContent('');
      if (inputRef.current) inputRef.current.style.height = 'auto';
    } catch (error) {
      console.error('Failed to reply:', error);
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleChange = (value: string) => {
    setContent(value);
    if (inputRef.current) {
      inputRef.current.style.height = 'auto';
      inputRef.current.style.height = Math.min(inputRef.current.scrollHeight, 120) + 'px';
    }
  };

  const formatTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days === 0) return formatTime(dateStr);
    if (days === 1) return `Yesterday ${formatTime(dateStr)}`;
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  if (!threadView.parentMessage) return null;

  return (
    <div className="thread-panel">
      <div className="thread-panel-header">
        <h3>Thread</h3>
        <button className="btn-icon" onClick={closeThread} title="Close thread">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
        </button>
      </div>

      <div className="thread-parent-message">
        <div className="thread-parent-avatar">
          {threadView.parentMessage.sender.avatar ? (
            <img src={threadView.parentMessage.sender.avatar} alt="" />
          ) : (
            <span>{threadView.parentMessage.sender.name.charAt(0).toUpperCase()}</span>
          )}
        </div>
        <div className="thread-parent-content">
          <div className="thread-parent-sender">
            <span className="thread-parent-name">{threadView.parentMessage.sender.name}</span>
            <span className="thread-parent-time">{formatTime(threadView.parentMessage.createdAt)}</span>
          </div>
          <p className="thread-parent-text">{threadView.parentMessage.content}</p>
        </div>
      </div>

      <div className="thread-replies">
        {threadView.loading ? (
          <div className="thread-loading"><div className="spinner" /></div>
        ) : threadView.replies.length === 0 ? (
          <div className="thread-empty">No replies yet. Start the conversation.</div>
        ) : (
          threadView.replies.map((reply) => {
            const isOwn = reply.sender.id === user?.id;
            return (
              <div key={reply._id} className={`thread-reply ${isOwn ? 'own' : ''}`}>
                <div className="thread-reply-avatar">
                  {reply.sender.avatar ? (
                    <img src={reply.sender.avatar} alt="" />
                  ) : (
                    <span>{reply.sender.name.charAt(0).toUpperCase()}</span>
                  )}
                </div>
                <div className="thread-reply-content">
                  <div className="thread-reply-header">
                    <span className="thread-reply-name">{reply.sender.name}</span>
                    <span className="thread-reply-time">{formatDate(reply.createdAt)}</span>
                  </div>
                  <p className="thread-reply-text">{reply.content}</p>
                  {isOwn && (
                    <button
                      className="thread-reply-delete"
                      onClick={() => deleteThreadReply(reply._id)}
                      title="Delete reply"
                    >
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="thread-input-area">
        <div className="thread-input-wrapper">
          <textarea
            ref={inputRef}
            value={content}
            onChange={(e) => handleChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Reply in thread..."
            rows={1}
            className="thread-input"
          />
          <button
            className="btn-send"
            onClick={() => handleSubmit()}
            disabled={!content.trim() || sending}
            title="Send reply"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" /></svg>
          </button>
        </div>
      </div>
    </div>
  );
}
