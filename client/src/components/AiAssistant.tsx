import { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { aiApi } from '../services/api';

interface AiMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface AiAssistantProps {
  channelId?: string;
  onClose: () => void;
}

export default function AiAssistant({ channelId, onClose }: AiAssistantProps) {
  const { t } = useTranslation();
  const [messages, setMessages] = useState<AiMessage[]>([
    { role: 'assistant', content: t('ai.welcomeMessage') },
  ]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const [error, setError] = useState('');
  const cancelRef = useRef<(() => void) | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingContent]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleCancel = () => {
    cancelRef.current?.();
    setStreaming(false);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!input.trim() || streaming) return;

    const userMessage = input.trim();
    setInput('');
    setError('');
    setMessages((prev) => [...prev, { role: 'user', content: userMessage }]);
    setStreaming(true);
    setStreamingContent('');

    try {
      const { streamResponse, cancel } = aiApi.chat(
        userMessage,
        channelId,
        messages.map((m) => ({ role: m.role, content: m.content }))
      );
      cancelRef.current = cancel;

      let fullText = '';

      await streamResponse(
        (chunk) => {
          fullText += chunk;
          setStreamingContent(fullText);
        },
        (finalText) => {
          setMessages((prev) => [...prev, { role: 'assistant', content: finalText || fullText }]);
          setStreamingContent('');
          setStreaming(false);
        },
        (err) => {
          setError(err);
          if (fullText) {
            setMessages((prev) => [...prev, { role: 'assistant', content: fullText }]);
          }
          setStreamingContent('');
          setStreaming(false);
        }
      );
    } catch (err: any) {
      setError(err.message || 'Failed to get AI response');
      setStreaming(false);
      setStreamingContent('');
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleNewChat = () => {
    cancelRef.current?.();
    setMessages([{ role: 'assistant', content: '👋 Hi! I\'m FlowChat AI. Ask me anything!' }]);
    setStreaming(false);
    setStreamingContent('');
    setError('');
    inputRef.current?.focus();
  };

  return (
    <div className="ai-assistant">
      {/* Header */}
      <div className="ai-header">
        <div className="ai-header-info">
          <div className="ai-header-icon">🧠</div>
          <div>
            <h3>{t('ai.title')}</h3>
            <span className="ai-header-status">{streaming ? t('ai.thinking') : t('ai.ready')}</span>
          </div>
        </div>
        <div className="ai-header-actions">              <button className="btn-icon" onClick={handleNewChat} title={t('ai.newChat')}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2v10z" />
            </svg>
          </button>
          <button className="btn-icon" onClick={onClose} title={t('ai.close')}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="ai-messages">
        {messages.map((msg, i) => (
          <div key={i} className={`ai-message ${msg.role}`}>
            <div className="ai-message-avatar">
              {msg.role === 'assistant' ? '🧠' : '👤'}
            </div>
            <div className="ai-message-bubble">
              <div className="ai-message-content">{msg.content}</div>
            </div>
          </div>
        ))}

        {streaming && streamingContent && (
          <div className="ai-message assistant">
            <div className="ai-message-avatar">🧠</div>
            <div className="ai-message-bubble">
              <div className="ai-message-content">
                {streamingContent}
                <span className="ai-cursor" />
              </div>
            </div>
          </div>
        )}

        {streaming && !streamingContent && (
          <div className="ai-message assistant">
            <div className="ai-message-avatar">🧠</div>
            <div className="ai-message-bubble">
              <div className="ai-thinking">
                <span className="ai-thinking-dot" />
                <span className="ai-thinking-dot" />
                <span className="ai-thinking-dot" />
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="ai-error">
            <span>⚠️ {error}</span>
            <button className="btn btn-secondary btn-sm" onClick={handleSubmit}>Retry</button>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="ai-input-area">
        {streaming ? (
          <button className="btn btn-secondary btn-full" onClick={handleCancel}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <rect x="6" y="6" width="12" height="12" rx="2" />
            </svg>
            {t('ai.stopGenerating')}
          </button>
        ) : (
          <form className="ai-input-form" onSubmit={handleSubmit}>
            <input
              ref={inputRef}
              type="text"
              className="ai-input"
              placeholder={channelId ? t('ai.askChannel') : t('ai.askAnything')}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleInputKeyDown}
              disabled={streaming}
            />
            <button type="submit" className="btn-send" disabled={!input.trim()}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="22" y1="2" x2="11" y2="13" /><path d="M22 2l-7 20-4-9-9-4 20-7z" />
              </svg>
            </button>
          </form>
        )}
        <div className="ai-input-hint">
          {channelId ? t('ai.hintChannel') : t('ai.hintGeneral')}
        </div>
      </div>
    </div>
  );
}
