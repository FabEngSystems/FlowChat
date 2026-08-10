import { useState, useEffect, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useChat } from '../context/ChatContext';
import { searchApi } from '../services/api';
import type { Message, Channel } from '../types';

interface SearchModalProps {
  onClose: () => void;
}

type Tab = 'messages' | 'files' | 'channels';

export default function SearchModal({ onClose }: SearchModalProps) {
  const { channels, selectChannel } = useChat();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<Tab>('messages');
  const [results, setResults] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [selectedChannel, setSelectedChannel] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Keyboard shortcut: Ctrl+K to open, Escape to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const performSearch = useCallback(async (searchQuery: string, searchTab: Tab, pageNum: number) => {
    if (!searchQuery.trim()) return;
    setLoading(true);
    setHasSearched(true);
    try {
      if (searchTab === 'messages') {
        const data = await searchApi.messages(searchQuery, selectedChannel || undefined, pageNum);
        setResults(data.results);
        setTotal(data.total);
        setPage(data.page);
        setPages(data.pages);
      } else if (searchTab === 'files') {
        const data = await searchApi.files(searchQuery, pageNum);
        setResults(data.results);
        setTotal(data.total);
        setPage(data.page);
        setPages(data.pages);
      } else {
        const data = await searchApi.channels(searchQuery);
        setResults(data);
        setTotal(data.length);
        setPages(1);
      }
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedChannel]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (query.trim()) performSearch(query, tab, 1);
    }, 300);
    return () => clearTimeout(timer);
  }, [query, tab, selectedChannel, performSearch]);

  const handleResultClick = (result: any) => {
    onClose();
    if (result.channel?._id || result.channel) {
      const chId = result.channel._id || result.channel;
      const channel = channels.find((c) => c._id === chId);
      if (channel) {
        selectChannel(channel);
        navigate('/chat');
      }
    }
  };

  const handleChannelClick = (ch: any) => {
    onClose();
    const channel = channels.find((c) => c._id === ch._id);
    if (channel) {
      selectChannel(channel);
      navigate('/chat');
    }
  };

  const highlightMatch = (text: string) => {
    if (!query.trim()) return text;
    const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, i) =>
      regex.test(part) ? <mark key={i} className="search-highlight">{part}</mark> : part
    );
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="search-modal" onClick={(e) => e.stopPropagation()}>
        {/* Search Input */}
        <div className="search-modal-input-wrapper">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'var(--text-muted)', flexShrink: 0 }}>
            <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            className="search-modal-input"
            placeholder={t('search.placeholder')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {loading && <div className="spinner" style={{ width: 16, height: 16 }} />}
          <div className="search-modal-shortcut">ESC</div>
        </div>

        {/* Tabs */}
        <div className="search-modal-tabs">
          {(['messages', 'files', 'channels'] as Tab[]).map((tabType) => (
            <button
              key={tabType}
              className={`search-modal-tab ${tab === tabType ? 'active' : ''}`}
              onClick={() => setTab(tabType)}
            >
              {tabType === 'messages' ? t('search.messages') : tabType === 'files' ? t('search.files') : t('search.channels')}
            </button>
          ))}
        </div>

        {/* Channel filter (for messages tab) */}
        {tab === 'messages' && (
          <div className="search-modal-filter">
            <select value={selectedChannel} onChange={(e) => setSelectedChannel(e.target.value)}>
              <option value="">{t('search.allChannels')}</option>
              {channels.filter((c) => !c.isDM).map((ch) => (
                <option key={ch._id} value={ch._id}>#{ch.name}</option>
              ))}
            </select>
          </div>
        )}

        {/* Results */}
        <div className="search-modal-results">
          {!hasSearched && !loading && (
            <div className="search-modal-empty">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5">
                <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
              </svg>
              <p>{t('search.typeToSearch')}</p>
            </div>
          )}

          {hasSearched && !loading && results.length === 0 && query.trim() && (
            <div className="search-modal-empty">
              <p>{t('search.noResults', { query })}</p>
            </div>
          )}

          {tab === 'messages' && results.map((msg: Message) => (
            <button key={msg._id} className="search-result-item" onClick={() => handleResultClick(msg)}>
              <div className="search-result-avatar">
                {msg.sender?.avatar ? <img src={msg.sender.avatar} alt="" /> : <span>{(msg.sender?.name || '?').charAt(0)}</span>}
              </div>
              <div className="search-result-info">
                <div className="search-result-header">
                  <span className="search-result-name">{msg.sender?.name || 'Unknown'}</span>
                  <span className="search-result-channel">{(msg as any).channel?.name ? `#${(msg as any).channel.name}` : ''}</span>
                  <span className="search-result-time">{formatDate(msg.createdAt)}</span>
                </div>
                <span className="search-result-preview">{highlightMatch(msg.content)}</span>
              </div>
            </button>
          ))}

          {tab === 'files' && results.map((file: any, i: number) => (
            <button key={`${file.messageId}-${i}`} className="search-result-item" onClick={() => handleResultClick(file)}>
              <div className="search-result-icon">
                {file.type === 'image' ? '🖼️' : file.type === 'audio' ? '🎵' : file.type === 'video' ? '🎬' : '📄'}
              </div>
              <div className="search-result-info">
                <div className="search-result-header">
                  <span className="search-result-name">{highlightMatch(file.originalName)}</span>
                  <span className="search-result-channel">{(file.channel as any)?.name ? `#${file.channel.name}` : ''}</span>
                  <span className="search-result-time">{formatDate(file.createdAt)}</span>
                </div>
                <span className="search-result-preview">{file.messageContent || 'No content'}</span>
              </div>
            </button>
          ))}

          {tab === 'channels' && results.map((ch: any) => (
            <button key={ch._id} className="search-result-item" onClick={() => handleChannelClick(ch)}>
              <div className="search-result-icon channel-icon">#</div>
              <div className="search-result-info">
                <div className="search-result-header">
                  <span className="search-result-name">{highlightMatch(ch.name)}</span>
                </div>
                {ch.description && <span className="search-result-preview">{ch.description}</span>}
              </div>
            </button>
          ))}

          {/* Pagination */}
          {pages > 1 && (
            <div className="search-modal-pagination">
              <button className="btn btn-secondary btn-sm" disabled={page <= 1} onClick={() => performSearch(query, tab, page - 1)}>
                {t('search.previous')}
              </button>
              <span className="search-modal-page-info">{t('search.pageInfo', { page, pages })}</span>
              <button className="btn btn-secondary btn-sm" disabled={page >= pages} onClick={() => performSearch(query, tab, page + 1)}>
                {t('search.next')}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
