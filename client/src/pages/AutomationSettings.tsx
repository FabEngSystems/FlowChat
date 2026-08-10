import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { webhookApi, botApi, channelApi } from '../services/api';
import type { Webhook, Bot, Channel, BotTrigger, BotResponse } from '../types';
import { WEBHOOK_SERVICES, GITHUB_EVENTS, JIRA_EVENTS, NOTION_EVENTS, TRIGGER_TYPES, RESPONSE_TYPES } from '../types';

type Tab = 'webhooks' | 'bots';

export default function AutomationSettings() {
  const navigate = useNavigate();

  const [tab, setTab] = useState<Tab>('webhooks');
  const [webhooks, setWebhooks] = useState<Webhook[]>([]);
  const [bots, setBots] = useState<Bot[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddWebhook, setShowAddWebhook] = useState(false);
  const [showAddBot, setShowAddBot] = useState(false);
  const [editingWebhook, setEditingWebhook] = useState<Webhook | null>(null);
  const [editingBot, setEditingBot] = useState<Bot | null>(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    Promise.all([
      webhookApi.getAll(),
      botApi.getAll(),
      channelApi.getAll(),
    ]).then(([w, b, c]) => {
      setWebhooks(w);
      setBots(b);
      setChannels(c);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  };

  const handleDeleteWebhook = async (id: string) => {
    try {
      await webhookApi.delete(id);
      setWebhooks((prev) => prev.filter((w) => w._id !== id));
      showToast('Webhook deleted');
    } catch { showToast('Failed to delete webhook'); }
  };

  const handleToggleWebhook = async (wh: Webhook) => {
    try {
      const updated = await webhookApi.update(wh._id, { active: !wh.active });
      setWebhooks((prev) => prev.map((w) => w._id === wh._id ? updated : w));
      showToast(updated.active ? 'Webhook activated' : 'Webhook deactivated');
    } catch { showToast('Failed to update webhook'); }
  };

  const handleDeleteBot = async (id: string) => {
    try {
      await botApi.delete(id);
      setBots((prev) => prev.filter((b) => b._id !== id));
      showToast('Bot deleted');
    } catch { showToast('Failed to delete bot'); }
  };

  const handleToggleBot = async (b: Bot) => {
    try {
      const updated = await botApi.update(b._id, { active: !b.active });
      setBots((prev) => prev.map((bot) => bot._id === b._id ? updated : bot));
      showToast(updated.active ? 'Bot activated' : 'Bot deactivated');
    } catch { showToast('Failed to update bot'); }
  };

  const getServiceInfo = (service: string) =>
    WEBHOOK_SERVICES.find((s) => s.value === service) || { value: 'custom', label: service, icon: '🔗', color: '#666' };

  const getChannelName = (ch: string | { _id: string; name: string } | undefined) => {
    if (!ch) return 'All channels';
    if (typeof ch === 'string') return channels.find((c) => c._id === ch)?.name || 'Unknown';
    return ch.name;
  };

  const copyWebhookUrl = (id: string) => {
    // Use backend URL for external services (GitHub/Jira/Notion need to POST there)
    const backendUrl = import.meta.env.VITE_API_URL || `${window.location.protocol}//${window.location.hostname}:3002`;
    const url = `${backendUrl}/api/webhooks/receive/${id}`;
    navigator.clipboard.writeText(url);
    showToast('Webhook URL copied!');
  };

  if (loading) {
    return (
      <div className="automation-page">
        <div className="loading-page"><div className="spinner-lg" /><span>Loading settings...</span></div>
      </div>
    );
  }

  return (
    <div className="automation-page">
      <div className="automation-container">
        {/* Header */}
        <div className="automation-header">
          <button className="automation-back-btn" onClick={() => navigate('/chat')}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </button>
          <div>
            <h1>Automation</h1>
            <p className="automation-subtitle">Webhooks & Auto-responder Bots</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="automation-tabs">
          <button className={`automation-tab ${tab === 'webhooks' ? 'active' : ''}`} onClick={() => setTab('webhooks')}>
            <span>🔗</span> Webhooks <span className="automation-count">{webhooks.length}</span>
          </button>
          <button className={`automation-tab ${tab === 'bots' ? 'active' : ''}`} onClick={() => setTab('bots')}>
            <span>🤖</span> Bots <span className="automation-count">{bots.length}</span>
          </button>
        </div>

        {/* Webhooks Tab */}
        {tab === 'webhooks' && (
          <div className="automation-content">
            <div className="automation-section-header">
              <h2>Webhook Integrations</h2>
              <button className="btn btn-primary" onClick={() => setShowAddWebhook(true)}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                Add Webhook
              </button>
            </div>

            {showAddWebhook && (
              <WebhookForm
                channels={channels}
                onSave={async (data) => {
                  try {
                    const wh = await webhookApi.create(data);
                    setWebhooks((prev) => [wh, ...prev]);
                    setShowAddWebhook(false);
                    showToast('Webhook created!');
                  } catch { showToast('Failed to create webhook'); }
                }}
                onCancel={() => setShowAddWebhook(false)}
              />
            )}

            {editingWebhook && (
              <WebhookForm
                initial={editingWebhook}
                channels={channels}
                onSave={async (data) => {
                  try {
                    const wh = await webhookApi.update(editingWebhook._id, data);
                    setWebhooks((prev) => prev.map((w) => w._id === wh._id ? wh : w));
                    setEditingWebhook(null);
                    showToast('Webhook updated!');
                  } catch { showToast('Failed to update webhook'); }
                }}
                onCancel={() => setEditingWebhook(null)}
              />
            )}

            {webhooks.length === 0 ? (
              <div className="automation-empty">
                <span style={{ fontSize: '2rem' }}>🔗</span>
                <p>No webhooks yet. Add one to connect GitHub, Jira, or Notion!</p>
              </div>
            ) : (
              <div className="automation-list">
                {webhooks.map((wh) => {
                  const svc = getServiceInfo(wh.service);
                  return (
                    <div key={wh._id} className={`automation-card ${!wh.active ? 'inactive' : ''}`}>
                      <div className="automation-card-header">
                        <div className="automation-card-icon" style={{ background: svc.color }}>
                          <span>{svc.icon}</span>
                        </div>
                        <div className="automation-card-info">
                          <span className="automation-card-name">{wh.name}</span>
                          <span className="automation-card-service">{svc.label} · {getChannelName(wh.channel)}</span>
                        </div>
                        <label className="toggle">
                          <input type="checkbox" checked={wh.active} onChange={() => handleToggleWebhook(wh)} />
                          <span className="toggle-slider" />
                        </label>
                      </div>
                      {wh.events.length > 0 && (
                        <div className="automation-card-events">
                          {wh.events.map((ev) => <span key={ev} className="automation-event-badge">{ev}</span>)}
                        </div>
                      )}
                      <div className="automation-card-footer">
                        <button className="automation-card-btn" onClick={() => copyWebhookUrl(wh._id)} title="Copy webhook URL">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71" />
                            <path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" />
                          </svg>
                        </button>
                        <button className="automation-card-btn" onClick={() => setEditingWebhook(wh)} title="Edit">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                            <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                          </svg>
                        </button>
                        <button className="automation-card-btn danger" onClick={() => handleDeleteWebhook(wh._id)} title="Delete">
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M3 6h18M8 6V4a1 1 0 011-1h6a1 1 0 011 1v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                          </svg>
                        </button>
                      </div>
                      {wh.lastTriggered && (
                        <div className="automation-card-time">Last triggered: {new Date(wh.lastTriggered).toLocaleString()}</div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Bots Tab */}
        {tab === 'bots' && (
          <div className="automation-content">
            <div className="automation-section-header">
              <h2>Auto-responder Bots</h2>
              <button className="btn btn-primary" onClick={() => setShowAddBot(true)}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                Add Bot
              </button>
            </div>

            {showAddBot && (
              <BotForm
                channels={channels}
                onSave={async (data) => {
                  try {
                    const bot = await botApi.create(data);
                    setBots((prev) => [bot, ...prev]);
                    setShowAddBot(false);
                    showToast('Bot created!');
                  } catch { showToast('Failed to create bot'); }
                }}
                onCancel={() => setShowAddBot(false)}
              />
            )}

            {editingBot && (
              <BotForm
                initial={editingBot}
                channels={channels}
                onSave={async (data) => {
                  try {
                    const bot = await botApi.update(editingBot._id, data);
                    setBots((prev) => prev.map((b) => b._id === bot._id ? bot : b));
                    setEditingBot(null);
                    showToast('Bot updated!');
                  } catch { showToast('Failed to update bot'); }
                }}
                onCancel={() => setEditingBot(null)}
              />
            )}

            {bots.length === 0 ? (
              <div className="automation-empty">
                <span style={{ fontSize: '2rem' }}>🤖</span>
                <p>No bots yet. Create one to auto-respond to keywords or commands!</p>
              </div>
            ) : (
              <div className="automation-list">
                {bots.map((bot) => (
                  <div key={bot._id} className={`automation-card ${!bot.active ? 'inactive' : ''}`}>
                    <div className="automation-card-header">
                      <div className="automation-card-icon bot-icon">
                        {bot.avatar ? <img src={bot.avatar} alt="" /> : <span>🤖</span>}
                      </div>
                      <div className="automation-card-info">
                        <span className="automation-card-name">{bot.name}</span>
                        <span className="automation-card-service">{bot.triggers.length} trigger{bot.triggers.length !== 1 ? 's' : ''} · {getChannelName(bot.channel)} · {bot.cooldown}s cooldown</span>
                      </div>
                      <label className="toggle">
                        <input type="checkbox" checked={bot.active} onChange={() => handleToggleBot(bot)} />
                        <span className="toggle-slider" />
                      </label>
                    </div>
                    {bot.description && <p className="automation-card-desc">{bot.description}</p>}
                    <div className="automation-card-events">
                      {bot.triggers.map((t, i) => (
                        <span key={i} className="automation-event-badge">{t.type}:{t.pattern}</span>
                      ))}
                    </div>
                    <div className="automation-card-footer">
                      <button className="automation-card-btn" onClick={() => setEditingBot(bot)} title="Edit">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                          <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                        </svg>
                      </button>
                      <button className="automation-card-btn danger" onClick={() => handleDeleteBot(bot._id)} title="Delete">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M3 6h18M8 6V4a1 1 0 011-1h6a1 1 0 011 1v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {toast && <div className="automation-toast">{toast}</div>}
    </div>
  );
}

// ========== SUB-COMPONENTS ==========

function WebhookForm({ channels, initial, onSave, onCancel }: {
  channels: Channel[];
  initial?: Webhook;
  onSave: (data: any) => void;
  onCancel: () => void;
}) {
  const [service, setService] = useState(initial?.service || 'github');
  const [name, setName] = useState(initial?.name || '');
  const [channel, setChannel] = useState(typeof initial?.channel === 'string' ? initial.channel : (initial?.channel as any)?._id || '');
  const [events, setEvents] = useState<string[]>(initial?.events || []);
  const [secret, setSecret] = useState(initial?.secret || '');
  const [saving, setSaving] = useState(false);

  const availableEvents = service === 'github' ? GITHUB_EVENTS
    : service === 'jira' ? JIRA_EVENTS
    : service === 'notion' ? NOTION_EVENTS
    : ['push', 'update', 'delete'];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !channel) return;
    setSaving(true);
    await onSave({ name, service, channel, events, secret });
    setSaving(false);
  };

  const toggleEvent = (ev: string) => {
    setEvents((prev) => prev.includes(ev) ? prev.filter((e) => e !== ev) : [...prev, ev]);
  };

  return (
    <form className="automation-form" onSubmit={handleSubmit}>
      <div className="automation-form-row">
        <div className="form-group">
          <label>Service</label>
          <div className="automation-service-options">
            {WEBHOOK_SERVICES.map((s) => (
              <button key={s.value} type="button"
                className={`automation-service-btn ${service === s.value ? 'active' : ''}`}
                onClick={() => { setService(s.value); setEvents([]); }}>
                <span>{s.icon}</span> {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="automation-form-row">
        <div className="form-group">
          <label>Name</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="My GitHub webhook" required />
        </div>
        <div className="form-group">
          <label>Channel</label>
          <select value={channel} onChange={(e) => setChannel(e.target.value)} required>
            <option value="">Select channel...</option>
            {channels.filter((c) => !c.isDM).map((ch) => (
              <option key={ch._id} value={ch._id}>#{ch.name}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="form-group">
        <label>Events</label>
        <div className="automation-events-grid">
          {availableEvents.map((ev) => (
            <label key={ev} className={`automation-event-checkbox ${events.includes(ev) ? 'checked' : ''}`}>
              <input type="checkbox" checked={events.includes(ev)} onChange={() => toggleEvent(ev)} />
              <span>{ev.replace(/_/g, ' ')}</span>
            </label>
          ))}
        </div>
      </div>
      <div className="form-group">
        <label>Secret (optional)</label>
        <input type="text" value={secret} onChange={(e) => setSecret(e.target.value)} placeholder="Verify webhook signature" />
      </div>
      <div className="automation-form-actions">
        <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={saving || !name || !channel}>
          {saving ? 'Saving...' : initial ? 'Update Webhook' : 'Create Webhook'}
        </button>
      </div>
    </form>
  );
}

function BotForm({ channels, initial, onSave, onCancel }: {
  channels: Channel[];
  initial?: Bot;
  onSave: (data: any) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name || '');
  const [description, setDescription] = useState(initial?.description || '');
  const [channel, setChannel] = useState(typeof initial?.channel === 'string' ? initial.channel : (initial?.channel as any)?._id || '');
  const [cooldown, setCooldown] = useState(initial?.cooldown || 5);
  const [triggers, setTriggers] = useState<BotTrigger[]>(initial?.triggers || [{ type: 'keyword', pattern: '' }]);
  const [responses, setResponses] = useState<BotResponse[]>(initial?.responses || [{ type: 'text', content: '' }]);
  const [saving, setSaving] = useState(false);

  const updateTrigger = (i: number, field: keyof BotTrigger, value: string) => {
    setTriggers((prev) => prev.map((t, idx) => idx === i ? { ...t, [field]: value } : t));
  };

  const addTrigger = () => setTriggers((prev) => [...prev, { type: 'keyword', pattern: '' }]);
  const removeTrigger = (i: number) => setTriggers((prev) => prev.filter((_, idx) => idx !== i));

  const updateResponse = (i: number, field: keyof BotResponse, value: string) => {
    setResponses((prev) => prev.map((r, idx) => idx === i ? { ...r, [field]: value } : r));
  };

  const addResponse = () => setResponses((prev) => [...prev, { type: 'text', content: '' }]);
  const removeResponse = (i: number) => setResponses((prev) => prev.filter((_, idx) => idx !== i));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || triggers.some((t) => !t.pattern) || responses.some((r) => !r.content)) return;
    setSaving(true);
    await onSave({
      name, description,
      channel: channel || undefined,
      cooldown, triggers, responses,
    });
    setSaving(false);
  };

  return (
    <form className="automation-form" onSubmit={handleSubmit}>
      <div className="automation-form-row">
        <div className="form-group">
          <label>Bot Name</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="My Helper Bot" required />
        </div>
        <div className="form-group">
          <label>Channel (leave empty for all)</label>
          <select value={channel} onChange={(e) => setChannel(e.target.value)}>
            <option value="">All channels</option>
            {channels.filter((c) => !c.isDM).map((ch) => (
              <option key={ch._id} value={ch._id}>#{ch.name}</option>
            ))}
          </select>
        </div>
        <div className="form-group" style={{ maxWidth: 100 }}>
          <label>Cooldown (s)</label>
          <input type="number" value={cooldown} onChange={(e) => setCooldown(parseInt(e.target.value) || 5)} min={1} max={300} />
        </div>
      </div>
      <div className="form-group">
        <label>Description</label>
        <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What this bot does..." />
      </div>

      {/* Triggers */}
      <div className="automation-subsection">
        <div className="automation-subsection-header">
          <label>Triggers</label>
          <button type="button" className="btn-icon btn-icon-sm" onClick={addTrigger}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </button>
        </div>
        {triggers.map((t, i) => (
          <div key={i} className="automation-trigger-row">
            <select value={t.type} onChange={(e) => updateTrigger(i, 'type', e.target.value)}>
              {TRIGGER_TYPES.map((tt) => <option key={tt.value} value={tt.value}>{tt.icon} {tt.label}</option>)}
            </select>
            <input type="text" value={t.pattern} onChange={(e) => updateTrigger(i, 'pattern', e.target.value)}
              placeholder={t.type === 'keyword' ? 'hello' : t.type === 'command' ? '!help' : '\\\\bhi\\\\b'} />
            <button type="button" className="btn-icon btn-icon-sm" onClick={() => removeTrigger(i)} disabled={triggers.length === 1}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        ))}
      </div>

      {/* Responses */}
      <div className="automation-subsection">
        <div className="automation-subsection-header">
          <label>Responses</label>
          <button type="button" className="btn-icon btn-icon-sm" onClick={addResponse}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </button>
        </div>
        {responses.map((r, i) => (
          <div key={i} className="automation-response-row">
            <select value={r.type} onChange={(e) => updateResponse(i, 'type', e.target.value)}>
              {RESPONSE_TYPES.map((rt) => <option key={rt.value} value={rt.value}>{rt.icon} {rt.label}</option>)}
            </select>
            <input type="text" value={r.content} onChange={(e) => updateResponse(i, 'content', e.target.value)}
              placeholder={r.type === 'text' ? 'Hello {user}! 👋' : '👍'} />
            <button type="button" className="btn-icon btn-icon-sm" onClick={() => removeResponse(i)} disabled={responses.length === 1}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        ))}
        <p className="automation-hint">Use <code>{'{user}'}</code>, <code>{'{bot}'}</code>, <code>{'{time}'}</code> for dynamic values</p>
      </div>

      <div className="automation-form-actions">
        <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={saving || !name}>
          {saving ? 'Saving...' : initial ? 'Update Bot' : 'Create Bot'}
        </button>
      </div>
    </form>
  );
}
