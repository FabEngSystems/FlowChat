import { useState, useEffect, useCallback } from 'react';
import type { Channel } from '../types';
import { useNavigate } from 'react-router-dom';
import { useChat } from '../context/ChatContext';
import { useAuth } from '../context/AuthContext';
import CreateChannelModal from './CreateChannelModal';
import ThemeSwitcher from './ThemeSwitcher';
import SearchUsers from './SearchUsers';
import SearchModal from './SearchModal';
import { isPushSupported, subscribeToPush, unsubscribeFromPush } from '../services/notifications';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { useInstallPWA } from './InstallPWA';
import LanguageSwitcher from './LanguageSwitcher';
import { useTranslation } from 'react-i18next';
import { twoFactorApi } from '../services/api';

export default function Sidebar() {
  const { t } = useTranslation();
  const [showSearch, setShowSearch] = useState(false);
  const { channels, currentChannel, selectChannel, onlineUsers } = useChat();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [showCreate, setShowCreate] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const { isOnline, pendingCount, syncing, sync } = useOnlineStatus();

  const { isInstallable, isInstalled, installing, install } = useInstallPWA();

  const [pushEnabled, setPushEnabled] = useState(() => localStorage.getItem('flowchat_push_enabled') === 'true');
  const [pushSupported] = useState(() => isPushSupported());
  const [pushLoading, setPushLoading] = useState(false);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);

  useEffect(() => {
    twoFactorApi.status().then((s) => setTwoFactorEnabled(s.enabled)).catch(() => {});
  }, []);

  const togglePush = useCallback(async () => {
    setPushLoading(true);
    try {
      if (pushEnabled) {
        await unsubscribeFromPush();
        localStorage.removeItem('flowchat_push_enabled');
        setPushEnabled(false);
      } else {
        const success = await subscribeToPush();
        if (success) {
          localStorage.setItem('flowchat_push_enabled', 'true');
          setPushEnabled(true);
        }
      }
    } catch (err) {
      console.error('Toggle push error:', err);
    } finally {
      setPushLoading(false);
    }
  }, [pushEnabled]);

  // Ctrl+K global search shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setShowSearch(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleChannelClick = (channel: Channel) => {
    selectChannel(channel);
  };

  const publicChannels = channels.filter((c) => !c.isDM);
  const dmChannels = channels.filter((c) => c.isDM);

  const getDMName = (channel: Channel) => {
    if (!user) return 'Unknown';
    const other = channel.members?.find((m) => m.id !== user.id);
    return other ? other.name : 'Unknown';
  };

  const getDMStatus = (channel: Channel) => {
    if (!user) return 'offline';
    const other = channel.members?.find((m) => m.id !== user.id);
    if (!other) return 'offline';
    return onlineUsers.has(other.id) ? 'online' : 'offline';
  };

  return (
    <>
      <div className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <svg width="24" height="24" viewBox="0 0 40 40" fill="none">
              <rect width="40" height="40" rx="10" fill="#6366f1" />
              <path d="M10 12h20v4l-6 6v6l-4-2v-4l-6-6v-4z" fill="white" />
            </svg>
            <span>FlowChat</span>
          </div>
          {!isOnline && (
            <div className="offline-badge" title="You are offline">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="1" y1="1" x2="23" y2="23" /><path d="M16.72 11.06A10.94 10.94 0 0119 12.55" /><path d="M5 12.55a10.94 10.94 0 015.17-2.39" /><path d="M10.71 5.05A16 16 0 0122.56 9" /><path d="M1.42 9a15.91 15.91 0 014.7-2.88" /><path d="M8.53 16.11a6 6 0 016.95 0" /><line x1="12" y1="20" x2="12.01" y2="20" />
              </svg>
            </div>
          )}
          {pendingCount > 0 && (
            <button className="sidebar-sync-btn" onClick={sync} disabled={syncing} title={`${pendingCount} message${pendingCount > 1 ? 's' : ''} pending. Click to sync.`}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" /><path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" />
              </svg>
              {syncing ? '...' : pendingCount}
            </button>
          )}
          <button className="sidebar-search-btn" onClick={() => setShowSearch(true)} title={t('sidebar.search')}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" />
            </svg>
          </button>
        </div>

        <div className="sidebar-section">
          <div className="sidebar-section-header">
            <span>{t('sidebar.channels')}</span>
            <button className="btn-icon btn-icon-sm" onClick={() => setShowCreate(true)} title={t('sidebar.createChannel')}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
              </svg>
            </button>
          </div>
          <div className="sidebar-list">
            {publicChannels.map((ch) => (
              <button
                key={ch._id}
                className={`sidebar-item ${currentChannel?._id === ch._id ? 'active' : ''}`}
                onClick={() => handleChannelClick(ch)}
              >
                <span className="sidebar-item-icon">#</span>
                <span className="sidebar-item-name">{ch.name}</span>
              </button>
            ))}
            {publicChannels.length === 0 && (
              <div className="sidebar-empty">{t('sidebar.noChannels')}</div>
            )}
          </div>
        </div>

        <div className="sidebar-section">
          <div className="sidebar-section-header">
            <span>{t('sidebar.directMessages')}</span>
          </div>
          <div className="sidebar-list">
            {dmChannels.map((ch) => (
              <button
                key={ch._id}
                className={`sidebar-item ${currentChannel?._id === ch._id ? 'active' : ''}`}
                onClick={() => handleChannelClick(ch)}
              >
                <span className={`status-dot ${getDMStatus(ch)}`} />
                <span className="sidebar-item-name">{getDMName(ch)}</span>
              </button>
            ))}
            {dmChannels.length === 0 && (
              <div className="sidebar-empty">{t('sidebar.noConversations')}</div>
            )}
          </div>
        </div>

        <div className="sidebar-footer">
          {!isInstalled && isInstallable && (
            <button className="sidebar-profile-link install-pwa-link" onClick={install} disabled={installing}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              <span>{installing ? t('sidebar.installing') : t('sidebar.installApp')}</span>
            </button>
          )}
          <LanguageSwitcher />
          <SearchUsers />
          <ThemeSwitcher />
          {pushSupported && (
            <button
              className={`sidebar-profile-link ${pushEnabled ? 'push-active' : ''}`}
              onClick={togglePush}
              disabled={pushLoading}
              title={pushEnabled ? t('push.enabled') : t('push.disabled')}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 01-3.46 0" />
                {pushEnabled && <circle cx="19" cy="5" r="4" fill="currentColor" />}
              </svg>
              <span>{pushEnabled ? t('sidebar.notificationsOn') : t('sidebar.notifications')}</span>
            </button>
          )}
          <button className="sidebar-profile-link" onClick={() => navigate('/settings/security')}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              {twoFactorEnabled && <path d="M9 12l2 2 4-4" stroke="#9ece6a" />}
            </svg>
            <span>Security {twoFactorEnabled ? '🔒' : ''}</span>
          </button>
          <button className="sidebar-profile-link" onClick={() => navigate('/dashboard')}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
            <span>{t('sidebar.dashboard')}</span>
          </button>
          <button className="sidebar-profile-link" onClick={() => navigate('/profile')}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            <span>{t('sidebar.profile')}</span>
          </button>
          <div className="sidebar-user" onClick={() => setShowUserMenu(!showUserMenu)}>
            <div className="user-avatar-sm">
              {user?.avatar ? <img src={user.avatar} alt="" /> : <span>{user?.name?.charAt(0).toUpperCase()}</span>}
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">{user?.name}</span>
              <span className="sidebar-user-status">{t('sidebar.online')}</span>
            </div>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 9l6 6 6-6" />
            </svg>
          </div>
          {showUserMenu && (
            <>
              <div className="dropdown-backdrop" onClick={() => setShowUserMenu(false)} />
              <div className="sidebar-user-menu">
                <button onClick={handleLogout} className="dropdown-item">{t('auth.signOut')}</button>
              </div>
            </>
          )}
        </div>
      </div>

      {showCreate && <CreateChannelModal onClose={() => setShowCreate(false)} />}
      {showSearch && <SearchModal onClose={() => setShowSearch(false)} />}
    </>
  );
}
