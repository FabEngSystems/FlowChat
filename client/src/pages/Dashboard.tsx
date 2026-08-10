import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { analyticsApi } from '../services/api';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area, Cell,
} from 'recharts';

interface Stats {
  totalMessages: number;
  totalChannels: number;
  totalUsers: number;
  messagesToday: number;
  activeUsersToday: number;
}

const COLORS = ['#7aa2f7', '#9ece6a', '#e0af68', '#f7768e', '#bb9af7', '#73daca', '#ff9e64', '#2ac3de', '#c0caf5', '#a9b1d6'];

function formatNumber(n: number): string {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
  if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
  return n.toLocaleString();
}

function relativeTime(dateStr: string, t?: (key: string, opts?: any) => string): string {
  const now = Date.now();
  const date = new Date(dateStr).getTime();
  const diff = now - date;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return t ? t('chat.justNow') : 'just now';
  if (mins < 60) return t ? t('chat.minutesAgo', { count: mins }) : `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return t ? t('chat.hoursAgo', { count: hrs }) : `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return t ? t('chat.daysAgo', { count: days }) : `${days}d ago`;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [stats, setStats] = useState<Stats | null>(null);
  const [messagesOverTime, setMessagesOverTime] = useState<{ date: string; count: number }[]>([]);
  const [topChannels, setTopChannels] = useState<{ name: string; messages: number }[]>([]);
  const [userActivity, setUserActivity] = useState<{ name: string; avatar?: string; status: string; messages: number; online: boolean }[]>([]);
  const [hourlyActivity, setHourlyActivity] = useState<{ hour: string; count: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  // CSV Export utility
  const downloadCSV = useCallback((filename: string, headers: string[], rows: string[][]) => {
    const csvContent = [
      headers.join(','),
      ...rows.map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(',')),
    ].join('\n');

    const BOM = '\uFEFF'; // UTF-8 BOM for Excel compatibility
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const handleExportCSV = useCallback(() => {
    setExporting(true);
    try {
      const date = new Date().toISOString().slice(0, 10);

      // 1. Messages Over Time
      if (messagesOverTime.length > 0) {
        downloadCSV(
          `flowchat_messages_over_time_${date}.csv`,
          ['Date', 'Messages'],
          messagesOverTime.map((d) => [d.date, String(d.count)])
        );
      }

      // 2. Hourly Activity
      if (hourlyActivity.length > 0) {
        downloadCSV(
          `flowchat_hourly_activity_${date}.csv`,
          ['Hour', 'Messages'],
          hourlyActivity.map((d) => [d.hour, String(d.count)])
        );
      }

      // 3. Top Channels
      if (topChannels.length > 0) {
        downloadCSV(
          `flowchat_top_channels_${date}.csv`,
          ['Channel', 'Messages'],
          topChannels.map((d) => [d.name, String(d.messages)])
        );
      }

      // 4. User Activity
      if (userActivity.length > 0) {
        downloadCSV(
          `flowchat_user_activity_${date}.csv`,
          ['Name', 'Messages', 'Status', 'Online'],
          userActivity.map((u) => [u.name, String(u.messages), u.status, u.online ? 'Yes' : 'No'])
        );
      }

      // 5. Stats summary
      if (stats) {
        downloadCSV(
          `flowchat_stats_summary_${date}.csv`,
          ['Metric', 'Value'],
          [
            ['Total Messages', String(stats.totalMessages)],
            ['Total Channels', String(stats.totalChannels)],
            ['Total Users', String(stats.totalUsers)],
            ['Messages Today', String(stats.messagesToday)],
            ['Active Users Today', String(stats.activeUsersToday)],
            ['Messages (7d)', String(totalMsg7d)],
            ['Total Hourly Activity', String(totalHourly)],
            ['Peak Hour', peakHour ? `${peakHour.hour} (${peakHour.count})` : 'N/A'],
          ]
        );
      }
    } catch (err) {
      console.error('CSV export error:', err);
    } finally {
      setExporting(false);
    }
  }, [stats, messagesOverTime, hourlyActivity, topChannels, userActivity, totalMsg7d, totalHourly, peakHour, downloadCSV]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [s, m, c, u, h] = await Promise.all([
        analyticsApi.stats(),
        analyticsApi.messagesOverTime(),
        analyticsApi.topChannels(),
        analyticsApi.userActivity(),
        analyticsApi.hourlyActivity(),
      ]);
      setStats(s);
      setMessagesOverTime(m);
      setTopChannels(c);
      setUserActivity(u);
      setHourlyActivity(h);
    } catch (err: any) {
      setError(err?.response?.data?.error || err.message || t('dashboard.failedToLoad'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const totalMsg7d = messagesOverTime.reduce((sum, d) => sum + d.count, 0);
  const totalHourly = hourlyActivity.reduce((sum, d) => sum + d.count, 0);
  const peakHour = [...hourlyActivity].sort((a, b) => b.count - a.count)[0];

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="chart-tooltip">
          <p className="chart-tooltip-label">{label}</p>
          {payload.map((entry: any, i: number) => (
            <p key={i} className="chart-tooltip-value" style={{ color: entry.color }}>
              {entry.name}: {entry.value.toLocaleString()}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  if (loading) {
    return (
      <div className="dashboard-page">
        <div className="dashboard-container">
          <div className="loading-page">
            <div className="spinner-lg" />
            <span>{t('dashboard.loading')}</span>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-page">
        <div className="dashboard-container">
          <div className="dashboard-error">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <h3>{t('dashboard.failedToLoad')}</h3>
            <p>{error}</p>
            <button className="btn btn-primary" onClick={fetchData}>{t('dashboard.retry')}</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      <div className="dashboard-container">
        {/* Header */}
        <div className="dashboard-header">
          <button className="dashboard-back-btn" onClick={() => navigate('/chat')}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </button>
          <div>
            <h1>{t('dashboard.title')}</h1>
            <p className="dashboard-subtitle">{t('dashboard.subtitle')}</p>
          </div>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, alignItems: 'center' }}>
            <button
              className="btn btn-secondary"
              onClick={handleExportCSV}
              disabled={exporting || loading}
              title={t('dashboard.exportCSV')}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              {exporting ? '...' : t('dashboard.exportCSV')}
            </button>
          </div>
        </div>

        {/* Stat Cards */}
        <div className="dashboard-stats-grid">
          <div className="dashboard-stat-card">
            <div className="stat-card-icon stat-icon-messages">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
              </svg>
            </div>
            <div className="stat-card-info">
              <span className="stat-card-value">{formatNumber(stats?.totalMessages || 0)}</span>
              <span className="stat-card-label">{t('dashboard.totalMessages')}</span>
            </div>
            <div className="stat-card-trend">
              <span className="stat-today">+{formatNumber(stats?.messagesToday || 0)} {t('dashboard.today')}</span>
            </div>
          </div>

          <div className="dashboard-stat-card">
            <div className="stat-card-icon stat-icon-channels">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 6h16M4 12h16M4 18h12" />
              </svg>
            </div>
            <div className="stat-card-info">
              <span className="stat-card-value">{stats?.totalChannels || 0}</span>
              <span className="stat-card-label">{t('dashboard.channels')}</span>
            </div>
          </div>

          <div className="dashboard-stat-card">
            <div className="stat-card-icon stat-icon-users">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 00-3-3.87" /><path d="M16 3.13a4 4 0 010 7.75" />
              </svg>
            </div>
            <div className="stat-card-info">
              <span className="stat-card-value">{stats?.totalUsers || 0}</span>
              <span className="stat-card-label">{t('dashboard.users')}</span>
            </div>
            <div className="stat-card-trend">
              <span className={`stat-online ${(stats?.activeUsersToday || 0) > 0 ? 'online' : ''}`}>
                {stats?.activeUsersToday || 0} {t('dashboard.onlineNow')}
              </span>
            </div>
          </div>

          <div className="dashboard-stat-card">
            <div className="stat-card-icon stat-icon-activity">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
              </svg>
            </div>
            <div className="stat-card-info">
              <span className="stat-card-value">{formatNumber(totalMsg7d)}</span>
              <span className="stat-card-label">{t('dashboard.messages7d')}</span>
            </div>
            <div className="stat-card-trend">
              {peakHour && (
                <span className="stat-peak">{t('dashboard.peak')}: {peakHour.hour}</span>
              )}
            </div>
          </div>
        </div>

        {/* Charts Row */}
        <div className="dashboard-charts-grid">
          {/* Messages Over Time */}
          <div className="dashboard-chart-card chart-card-wide">
            <div className="chart-card-header">
              <h3>{t('dashboard.messagesOverTime')}</h3>
              <div className="chart-summary">{formatNumber(totalMsg7d)} {t('dashboard.thisPeriod')}</div>
            </div>
            <div className="chart-card-body">
              {messagesOverTime.length > 0 ? (
                <ResponsiveContainer width="100%" height={260}>
                  <AreaChart data={messagesOverTime} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="msgGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#7aa2f7" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#7aa2f7" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="date" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} tickLine={false} axisLine={false} />
                    <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} tickLine={false} axisLine={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Area type="monotone" dataKey="count" name="Messages" stroke="#7aa2f7" strokeWidth={2} fill="url(#msgGradient)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="chart-empty">{t('dashboard.noData')}</div>
              )}
            </div>
          </div>

          {/* Hourly Activity */}
          <div className="dashboard-chart-card">
            <div className="chart-card-header">
              <h3>{t('dashboard.hourlyActivity')}</h3>
              <div className="chart-summary">{formatNumber(totalHourly)} {t('dashboard.total')}</div>
            </div>
            <div className="chart-card-body">
              {hourlyActivity.length > 0 ? (
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={hourlyActivity} margin={{ top: 5, right: 5, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="hour" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} tickLine={false} axisLine={false} interval={3} />
                    <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 10 }} tickLine={false} axisLine={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="count" name="Messages" radius={[3, 3, 0, 0]}>
                      {hourlyActivity.map((entry, index) => (
                        <Cell key={index} fill={entry.count > 0 ? COLORS[index % COLORS.length] : 'var(--border)'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="chart-empty">{t('dashboard.noHourlyData')}</div>
              )}
            </div>
          </div>
        </div>

        {/* Second Row */}
        <div className="dashboard-charts-grid">
          {/* Top Channels */}
          <div className="dashboard-chart-card">
            <div className="chart-card-header">
              <h3>{t('dashboard.topChannels')}</h3>
              <div className="chart-summary">{t('dashboard.last7d')}</div>
            </div>
            <div className="chart-card-body">
              {topChannels.length > 0 ? (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={topChannels} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                    <XAxis type="number" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} tickLine={false} axisLine={false} />
                    <YAxis type="category" dataKey="name" tick={{ fill: 'var(--text)', fontSize: 11 }} tickLine={false} axisLine={false} width={90} />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="messages" name="Messages" radius={[0, 4, 4, 0]}>
                      {topChannels.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="chart-empty">{t('dashboard.noChannelData')}</div>
              )}
            </div>
          </div>

          {/* User Activity */}
          <div className="dashboard-chart-card">
            <div className="chart-card-header">
              <h3>{t('dashboard.mostActiveUsers')}</h3>
              <div className="chart-summary">{t('dashboard.last7d')}</div>
            </div>
            <div className="chart-card-body">
              {userActivity.length > 0 ? (
                <div className="dashboard-user-list">
                  {userActivity.slice(0, 10).map((user, i) => (
                    <div key={i} className="dashboard-user-item">
                      <span className="dashboard-user-rank">#{i + 1}</span>
                      <div className="dashboard-user-avatar">
                        {user.avatar ? (
                          <img src={user.avatar} alt="" />
                        ) : (
                          <span>{user.name?.charAt(0).toUpperCase()}</span>
                        )}
                      </div>
                      <div className="dashboard-user-info">
                        <span className="dashboard-user-name">{user.name}</span>
                        <span className={`dashboard-user-status ${user.online ? 'online' : 'offline'}`}>
                          {user.online ? t('dashboard.online') : relativeTime(user.lastSeen, t)}
                        </span>
                      </div>
                      <div className="dashboard-user-msgs">{user.messages} {t('dashboard.messages')}</div>
                      <div className="dashboard-user-bar-track">
                        <div
                          className="dashboard-user-bar-fill"
                          style={{ width: `${Math.min((user.messages / Math.max(...userActivity.map(u => u.messages))) * 100, 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="chart-empty">{t('dashboard.noUserData')}</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
