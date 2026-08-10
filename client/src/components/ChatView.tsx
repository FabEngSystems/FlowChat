import { useEffect, useRef } from 'react';
import { useChat } from '../context/ChatContext';
import { useAuth } from '../context/AuthContext';
import MessageBubble from './MessageBubble';
import MessageInput from './MessageInput';

export default function ChatView() {
  const { messages, currentChannel, typingUsers, deleteMessage } = useChat();
  const { user } = useAuth();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const channelTypingUsers = typingUsers.filter((t) => t.channelId === currentChannel?._id && t.userId !== user?.id);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (days === 1) return 'Yesterday';
    if (days < 7) return date.toLocaleDateString([], { weekday: 'long' });
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  // Group messages by date
  const groupedMessages: { date: string; messages: typeof messages }[] = [];
  messages.forEach((msg) => {
    const dateKey = new Date(msg.createdAt).toDateString();
    const last = groupedMessages[groupedMessages.length - 1];
    if (last && last.date === dateKey) {
      last.messages.push(msg);
    } else {
      groupedMessages.push({ date: dateKey, messages: [msg] });
    }
  });

  return (
    <div className="chat-view">
      <div className="messages-container" ref={containerRef}>
        {groupedMessages.map((group) => (
          <div key={group.date}>
            <div className="date-separator">
              <span>{formatDate(group.date)}</span>
            </div>
            {group.messages.map((msg, idx) => {
              const prevMsg = idx > 0 ? group.messages[idx - 1] : null;
              const showAvatar = !prevMsg || prevMsg.sender.id !== msg.sender.id;
              return (
                <MessageBubble
                  key={msg._id}
                  message={msg}
                  isOwn={msg.sender.id === user?.id}
                  showAvatar={showAvatar}
                  onDelete={() => deleteMessage(msg._id)}
                  replyCount={msg.replyCount || 0}
                />
              );
            })}
          </div>
        ))}

        {channelTypingUsers.length > 0 && (
          <div className="typing-indicator">
            <span className="typing-dots"><span>.</span><span>.</span><span>.</span></span>
            <span>{channelTypingUsers.map((t) => t.userName).join(', ')} typing</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>
      <MessageInput />
    </div>
  );
}
