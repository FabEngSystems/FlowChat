import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useChat } from '../context/ChatContext';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import ChatView from '../components/ChatView';
import ThreadPanel from '../components/ThreadPanel';
import VoiceChannelBar from '../components/VoiceChannelBar';
import VoiceParticipants from '../components/VoiceParticipants';
import AiAssistant from '../components/AiAssistant';
import PinnedMessagesBar from '../components/PinnedMessagesBar';
import { useTranslation } from 'react-i18next';

export default function Chat() {
  const { t } = useTranslation();
  const { fetchChannels, channels, currentChannel, threadView, selectChannel } = useChat();
  const { user } = useAuth();
  const [showAi, setShowAi] = useState(false);
  const [searchParams] = useSearchParams();
  useEffect(() => {
    fetchChannels();
  }, [fetchChannels]);

  // Handle navigation from push notification click via service worker
  useEffect(() => {
    if (channels.length === 0) return;

    const channelId = searchParams.get('channel');
    if (channelId && channelId !== currentChannel?._id) {
      const channel = channels.find((c) => c._id === channelId);
      if (channel) {
        selectChannel(channel);
      }
    }
  }, [channels, searchParams, selectChannel, currentChannel?._id]);

  // Listen for navigation messages from service worker (when chat is already open)
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      const handler = (event: MessageEvent) => {
        if (event.data?.type === 'navigate' && event.data.channelId) {
          const channel = channels.find((c) => c._id === event.data.channelId);
          if (channel) {
            selectChannel(channel);
          }
        }
      };
      navigator.serviceWorker.addEventListener('message', handler);
      return () => navigator.serviceWorker.removeEventListener('message', handler);
    }
  }, [channels, selectChannel]);

  const getDMName = () => {
    if (!currentChannel?.isDM || !currentChannel?.members || !user) return '';
    const other = currentChannel.members.find((m) => m.id !== user.id);
    return other ? other.name : t('chat.unknown');
  };

  const getName = () => {
    if (!currentChannel) return '';
    return currentChannel.isDM ? getDMName() : `# ${currentChannel.name}`;
  };

  return (
    <div className="chat-page">
      <Sidebar />
      <div className="chat-main">
        {currentChannel ? (
          <>
            <div className="chat-header">
              <div className="chat-header-info">
                <h2 className="chat-header-title">{getName()}</h2>
                {currentChannel.description && (
                  <span className="chat-header-desc">{currentChannel.description}</span>
                )}
              </div>
              <PinnedMessagesBar />
              <div className="chat-header-actions">
                <button
                  className={`ai-toggle-btn ${showAi ? 'active' : ''}`}
                  onClick={() => setShowAi(!showAi)}
                  title="AI Assistant"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M12 2a4 4 0 014 4c0 2-2 3-2 5h-4c0-2-2-3-2-5a4 4 0 014-4z" />
                    <path d="M12 17v3" />
                  </svg>
                  <span className="ai-toggle-label">AI</span>
                </button>
                <VoiceChannelBar channelId={currentChannel._id} />
              </div>
            </div>
            <div className="chat-body">
              <div className="chat-messages-area">
                <VoiceParticipants />
                <ChatView />
              </div>
              {threadView.parentMessage && !showAi && (
                <div className="chat-thread-area">
                  <ThreadPanel />
                </div>
              )}
              {showAi && (
                <div className="chat-thread-area">
                  <AiAssistant channelId={currentChannel._id} onClose={() => setShowAi(false)} />
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="chat-empty">
            <svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="#4a4e5c" strokeWidth="1" strokeLinecap="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
            <h3>{t('chat.welcomeTitle')}</h3>
            <p>{t('chat.welcomeDesc')}</p>
          </div>
        )}
      </div>
    </div>
  );
}
