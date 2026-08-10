import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import type { Message, ReactionGroup } from '../types';
import { reactionApi, messageApi } from '../services/api';
import { getSocket } from '../services/socket';
import { useChat } from '../context/ChatContext';
import { useAuth } from '../context/AuthContext';
import type { UploadedFile } from '../types';
import ReactionBar from './ReactionBar';
import MegaEmoji, { isSingleEmoji } from './MegaEmoji';
import PollMessage from './PollMessage';
import LinkPreview from './LinkPreview';

interface Props {
  message: Message;
  isOwn: boolean;
  showAvatar: boolean;
  onDelete: () => void;
  replyCount?: number;
}

export default function MessageBubble({ message, isOwn, showAvatar, onDelete, replyCount }: Props) {
  const { t } = useTranslation();
  const { openThread, polls, pinnedMessages, pinMessage, unpinMessage } = useChat();
  const { user } = useAuth();

  const [showMenu, setShowMenu] = useState(false);
  const [reactions, setReactions] = useState<ReactionGroup[]>([]);
  const [showMega, setShowMega] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [burstEmoji, setBurstEmoji] = useState<string | null>(null);
  const [showPinMenu, setShowPinMenu] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(message.content);
  const [editSaving, setEditSaving] = useState(false);

  const isPinned = pinnedMessages.some((pm) => pm.message._id === message._id);

  const time = new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const singleEmoji = isSingleEmoji(message.content);

  // Load reactions
  useEffect(() => {
    reactionApi.get(message._id).then(setReactions).catch(() => {});
  }, [message._id]);

  // Socket listeners for reactions
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleReactionAdded = (data: { messageId: string; reaction: any; action: string }) => {
      if (data.messageId === message._id) {
        reactionApi.get(message._id).then(setReactions).catch(() => {});
      }
    };

    const handleReactionRemoved = (data: { messageId: string }) => {
      if (data.messageId === message._id) {
        reactionApi.get(message._id).then(setReactions).catch(() => {});
      }
    };

    socket.on('reaction:added', handleReactionAdded);
    socket.on('reaction:removed', handleReactionRemoved);
    return () => {
      socket.off('reaction:added', handleReactionAdded);
      socket.off('reaction:removed', handleReactionRemoved);
    };
  }, [message._id]);

  const handleToggleReaction = async (emoji: string) => {
    try {
      const result = await reactionApi.toggle(message._id, emoji);
      const updated = await reactionApi.get(message._id);
      setReactions(updated);

      if (result.action === 'added') {
        setIsAnimating(true);
        setBurstEmoji(emoji);
        setTimeout(() => { setIsAnimating(false); setBurstEmoji(null); }, 600);

        const socket = getSocket();
        socket?.emit('reaction:add', {
          channelId: message.channel,
          messageId: message._id,
          reaction: { emoji },
        });
      } else {
        setBurstEmoji(null);
        const socket = getSocket();
        socket?.emit('reaction:remove', {
          channelId: message.channel,
          messageId: message._id,
          emoji,
        });
      }
    } catch (error) {
      console.error('Failed to toggle reaction:', error);
    }
  };

  const handleEdit = async () => {
    if (!editContent.trim() || editContent === message.content) {
      setIsEditing(false);
      return;
    }
    setEditSaving(true);
    try {
      await messageApi.update(message._id, editContent.trim());
      setIsEditing(false);
    } catch (err) {
      console.error('Edit message error:', err);
    } finally {
      setEditSaving(false);
    }
  };

  const handleEditKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleEdit();
    }
    if (e.key === 'Escape') {
      setIsEditing(false);
      setEditContent(message.content);
    }
  };

  function AttachmentPreview({ file }: { file: UploadedFile }) {
  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes}B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
  };

  const openFile = () => window.open(file.url, '_blank');

  if (file.type === 'image') {
    return (
      <div className="attachment-image" onClick={openFile}>
        <img src={file.url} alt={file.originalName} loading="lazy" />
      </div>
    );
  }

  if (file.type === 'audio') {
    return (
      <div className="attachment-audio">
        <audio src={file.url} controls preload="metadata" />
      </div>
    );
  }

  if (file.type === 'video') {
    return (
      <div className="attachment-video">
        <video src={file.url} controls preload="metadata" style={{ maxWidth: '100%', maxHeight: 300, borderRadius: 'var(--radius-md)' }} />
      </div>
    );
  }

  return (
    <div className="attachment-document" onClick={openFile}>
      <div className="attachment-doc-icon">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
        </svg>
      </div>
      <div className="attachment-doc-info">
        <span className="attachment-doc-name">{file.originalName}</span>
        <span className="attachment-doc-size">{formatSize(file.size)}</span>
      </div>
    </div>
  );
}

  // Check if this message has a poll
  const poll = polls[message._id];
  const isPollMessage = poll != null;

// Render mega emoji for single-emoji messages
  if (singleEmoji && showAvatar) {
    return (
      <div className={`message-row ${isOwn ? 'own' : ''} ${showAvatar ? 'with-avatar' : 'no-avatar'}`}>
        {showAvatar && (
          <div className="message-avatar">
            {message.sender.avatar ? (
              <img src={message.sender.avatar} alt="" />
            ) : (
              <span>{message.sender.name.charAt(0).toUpperCase()}</span>
            )}
          </div>
        )}
        <div className="message-content">
          {showAvatar && (
            <div className="message-sender">
              <span className="message-sender-name">{message.sender.name}</span>
              <span className="message-time">{time}</span>
            </div>
          )}
          <MegaEmoji emoji={singleEmoji} onAnimationEnd={() => setShowMega(false)} />
          <div className="message-footer-actions">
            <button
              className="message-thread-btn"
              onClick={(e) => { e.stopPropagation(); openThread(message); }}
              title="Reply in thread"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
              <span>Reply</span>
            </button>
            <ReactionBar
              reactions={reactions}
              messageId={message._id}
              onAddReaction={handleToggleReaction}
              onRemoveReaction={handleToggleReaction}
              isOwn={isOwn}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`message-row ${isOwn ? 'own' : ''} ${showAvatar ? 'with-avatar' : 'no-avatar'}`}>
      {showAvatar && (
        <div className="message-avatar">
          {message.sender.avatar ? (
            <img src={message.sender.avatar} alt="" />
          ) : (
            <span>{message.sender.name.charAt(0).toUpperCase()}</span>
          )}
        </div>
      )}
      <div className="message-content">
        {showAvatar && (
          <div className="message-sender">
            <span className="message-sender-name">{message.sender.name}</span>
            <span className="message-time">{time}</span>
          </div>
        )}
        {isPollMessage ? (
          <PollMessage poll={poll} userId={user?.id || ''} />
        ) : isEditing ? (
          <div className="message-edit-area">
            <textarea
              className="message-edit-input"
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              onKeyDown={handleEditKeyDown}
              autoFocus
              rows={3}
            />
            <div className="message-edit-actions">
              <button className="btn btn-secondary btn-sm" onClick={() => { setIsEditing(false); setEditContent(message.content); }}>
                {t('common.cancel')}
              </button>
              <button className="btn btn-primary btn-sm" onClick={handleEdit} disabled={editSaving || !editContent.trim()}>
                {editSaving ? <span className="spinner" /> : t('common.save')}
              </button>
            </div>
          </div>
        ) : (
          <div className={`message-bubble ${isAnimating ? 'bubble-animate' : ''}`}>
            {message.content && <p>{message.content}</p>}
            <LinkPreview text={message.content} />
            {message.edited && <span className="message-edited">(edited)</span>}
          </div>
        )}
        {message.attachments && message.attachments.length > 0 && (
          <div className="message-attachments">
            {message.attachments.map((att, i) => (
              <AttachmentPreview key={i} file={att} />
            ))}
          </div>
        )}
        <div className="message-footer-actions">
          <button
            className="message-thread-btn"
            onClick={(e) => { e.stopPropagation(); openThread(message); }}
            title="Reply in thread"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
            <span>{replyCount ? `${replyCount} ${replyCount === 1 ? 'reply' : 'replies'}` : 'Reply'}</span>
          </button>
          <ReactionBar
            reactions={reactions}
            messageId={message._id}
            onAddReaction={handleToggleReaction}
            onRemoveReaction={handleToggleReaction}
            isOwn={isOwn}
          />
          <button
            className={`message-pin-btn ${isPinned ? 'pinned' : ''}`}
            onClick={() => {
              if (isPinned) unpinMessage(message._id);
              else pinMessage(message._id);
            }}
            title={isPinned ? t('pinned.unpin') : t('pinned.pin')}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill={isPinned ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
              <path d="M12 2l4 8 6 2-4 6 2 6-8-4-8 4 2-6-4-6 6-2z" />
            </svg>
          </button>
        </div>
        {isOwn && (
          <div className="message-actions">
            <button className="btn-icon btn-icon-sm" onClick={() => setShowMenu(!showMenu)}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                <circle cx="12" cy="5" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="12" cy="19" r="2" />
              </svg>
            </button>
            {showMenu && (
              <div className="message-menu">
                <button onClick={() => { onDelete(); setShowMenu(false); }}>{t('common.delete')}</button>
                <button onClick={() => { setIsEditing(true); setEditContent(message.content); setShowMenu(false); }}>{t('common.edit')}</button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
