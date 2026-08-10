import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useChat } from '../context/ChatContext';

export default function PinnedMessagesBar() {
  const { pinnedMessages, unpinMessage, currentChannel } = useChat();
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const [unpinning, setUnpinning] = useState<string | null>(null);

  if (!pinnedMessages || pinnedMessages.length === 0) return null;

  const visible = expanded ? pinnedMessages : pinnedMessages.slice(0, 1);

  const handleUnpin = async (messageId: string) => {
    setUnpinning(messageId);
    await unpinMessage(messageId);
    setUnpinning(null);
  };

  return (
    <div className="pinned-bar">
      <div className="pinned-bar-header" onClick={() => setExpanded(!expanded)}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 2l4 8 6 2-4 6 2 6-8-4-8 4 2-6-4-6 6-2z" />
        </svg>
        <span className="pinned-bar-count">
          {t('pinned.count', { count: pinnedMessages.length })}
        </span>
        <svg
          width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
          style={{ transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s ease' }}
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </div>
      {expanded && (
        <div className="pinned-bar-list">
          {pinnedMessages.map((pm) => (
            <div key={pm.message._id} className="pinned-bar-item">
              <div className="pinned-bar-avatar">
                {pm.message.sender?.avatar ? (
                  <img src={pm.message.sender.avatar} alt="" />
                ) : (
                  <span>{(pm.message.sender?.name || '?').charAt(0).toUpperCase()}</span>
                )}
              </div>
              <div className="pinned-bar-content">
                <span className="pinned-bar-sender">{pm.message.sender?.name || t('chat.unknown')}</span>
                <span className="pinned-bar-text">{pm.message.content}</span>
              </div>
              <button
                className="pinned-bar-unpin"
                onClick={() => handleUnpin(pm.message._id)}
                disabled={unpinning === pm.message._id}
                title={t('pinned.unpin')}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
          ))}
        </div>
      )}
      {!expanded && pinnedMessages.length > 1 && (
        <div className="pinned-bar-more" onClick={() => setExpanded(true)}>
          {t('pinned.more', { count: pinnedMessages.length - 1 })}
        </div>
      )}
      {!expanded && (
        <div className="pinned-bar-preview">
          <span className="pinned-bar-text">{pinnedMessages[0].message.content}</span>
        </div>
      )}
    </div>
  );
}
