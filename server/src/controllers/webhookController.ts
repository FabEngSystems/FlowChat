import { Response, Request } from 'express';
import bcrypt from 'bcryptjs';
import { Webhook } from '../models/Webhook';
import { Message } from '../models/Message';
import { Channel } from '../models/Channel';
import { User } from '../models/User';
import { AuthRequest } from '../middleware/auth';
import { getIO } from '../socket';

// ========== CRUD ==========

export async function createWebhook(req: AuthRequest, res: Response) {
  try {
    const { name, service, events, channel, secret } = req.body;
    if (!name || !service || !channel) {
      return res.status(400).json({ error: 'Name, service, and channel are required' });
    }

    const channelExists = await Channel.findById(channel);
    if (!channelExists) return res.status(404).json({ error: 'Channel not found' });

    const webhook = new Webhook({
      name, service, events: events || [], channel,
      secret: secret || '',
      createdBy: req.userId,
    });
    await webhook.save();
    res.status(201).json(webhook);
  } catch (error) {
    console.error('Create webhook error:', error);
    res.status(500).json({ error: 'Failed to create webhook' });
  }
}

export async function getWebhooks(req: AuthRequest, res: Response) {
  try {
    const webhooks = await Webhook.find({ createdBy: req.userId })
      .populate('channel', 'name')
      .sort({ createdAt: -1 });
    res.json(webhooks);
  } catch (error) {
    console.error('Get webhooks error:', error);
    res.status(500).json({ error: 'Failed to fetch webhooks' });
  }
}

export async function updateWebhook(req: AuthRequest, res: Response) {
  try {
    const { id } = req.params;
    const updates: any = {};
    const { name, service, events, channel, secret, active, url } = req.body;
    if (name !== undefined) updates.name = name;
    if (service !== undefined) updates.service = service;
    if (events !== undefined) updates.events = events;
    if (channel !== undefined) updates.channel = channel;
    if (secret !== undefined) updates.secret = secret;
    if (active !== undefined) updates.active = active;
    if (url !== undefined) updates.url = url;
    updates.updatedAt = new Date();

    const wh = await Webhook.findOneAndUpdate(
      { _id: id, createdBy: req.userId },
      updates,
      { new: true }
    );
    if (!wh) return res.status(404).json({ error: 'Webhook not found' });
    res.json(wh);
  } catch (error) {
    console.error('Update webhook error:', error);
    res.status(500).json({ error: 'Failed to update webhook' });
  }
}

export async function deleteWebhook(req: AuthRequest, res: Response) {
  try {
    const wh = await Webhook.findOneAndDelete({ _id: req.params.id, createdBy: req.userId });
    if (!wh) return res.status(404).json({ error: 'Webhook not found' });
    res.json({ message: 'Webhook deleted' });
  } catch (error) {
    console.error('Delete webhook error:', error);
    res.status(500).json({ error: 'Failed to delete webhook' });
  }
}

// ========== WEBHOOK RECEIVER (PUBLIC — no JWT required) ==========

// Find or create a system webhook bot user
let webhookBotCache: any = null;
async function getWebhookBot() {
  if (webhookBotCache) return webhookBotCache;
  const botUser = await User.findOne({ email: 'webhook@flowchat.local' });
  if (botUser) {
    webhookBotCache = botUser;
    return botUser;
  }
  // Create a system webhook bot
  const hashed = await bcrypt.hash(`webhook-${Date.now()}`, 10);
  const newBot = new User({
    email: 'webhook@flowchat.local',
    password: hashed,
    name: 'Webhook',
    bio: 'System webhook integration',
  });
  await newBot.save();
  webhookBotCache = newBot;
  return newBot;
}

export async function receiveWebhook(req: Request, res: Response) {
  try {
    const { id } = req.params;
    const webhook = await Webhook.findById(id).populate('channel', 'name');
    if (!webhook || !webhook.active) return res.status(404).json({ error: 'Webhook not found or inactive' });

    // Verify secret if configured
    const providedSecret = req.headers['x-webhook-secret'] as string || req.query.secret as string;
    if (webhook.secret && providedSecret !== webhook.secret) {
      return res.status(401).json({ error: 'Invalid webhook secret' });
    }

    const payload = req.body;
    const eventType = req.headers['x-github-event'] || req.headers['x-event-type'] || 'push';
    const service = webhook.service;

    // Format message based on service type
    let messageContent = formatWebhookMessage(service, eventType as string, payload);
    if (!messageContent) return res.status(200).json({ message: 'Event ignored' });

    // Use system webhook bot as sender
    const botUser = await getWebhookBot();
    const botName = botUser?.name || 'Webhook';

    const msg = new Message({
      channel: (webhook.channel as any)._id || webhook.channel,
      sender: botUser._id,
      content: messageContent,
      attachments: [],
    });
    await msg.save();

    const populated = await Message.findById(msg._id)
      .populate('sender', 'name avatar')
      .populate('channel', 'name');

    // Emit socket event
    const io = getIO();
    io.to(`channel:${(webhook.channel as any)._id || webhook.channel}`).emit('message:new', populated);

    // Update last triggered
    webhook.lastTriggered = new Date();
    await webhook.save();

    res.status(200).json({ message: 'Webhook processed' });
  } catch (error) {
    console.error('Receive webhook error:', error);
    res.status(500).json({ error: 'Failed to process webhook' });
  }
}

function formatWebhookMessage(service: string, eventType: string, payload: any): string | null {
  switch (service) {
    case 'github': return formatGitHubMessage(eventType, payload);
    case 'jira': return formatJiraMessage(eventType, payload);
    case 'notion': return formatNotionMessage(eventType, payload);
    default: return formatCustomMessage(eventType, payload);
  }
}

function formatGitHubMessage(event: string, p: any): string | null {
  const repo = p.repository?.full_name || 'unknown/repo';
  const sender = p.sender?.login || 'someone';
  const url = p.repository?.html_url;

  switch (event) {
    case 'push': {
      const branch = p.ref?.replace('refs/heads/', '') || 'main';
      const commits = p.commits || [];
      const lines = commits.slice(0, 5).map((c: any) =>
        `  • ${c.message?.split('\n')[0]} — ${c.author?.name || 'unknown'}`
      ).join('\n');
      return `📦 **${sender}** pushed ${commits.length} commit${commits.length !== 1 ? 's' : ''} to \`${branch}\` on [${repo}](${url})\n${lines}${commits.length > 5 ? `\n  … and ${commits.length - 5} more` : ''}`;
    }
    case 'pull_request': {
      const action = p.action || 'opened';
      const title = p.pull_request?.title || 'Untitled';
      const prUrl = p.pull_request?.html_url;
      return `🔀 **${sender}** ${action} PR: [${title}](${prUrl}) on ${repo}`;
    }
    case 'issues': {
      const action = p.action || 'opened';
      const title = p.issue?.title || 'Untitled';
      const issueUrl = p.issue?.html_url;
      return `🐛 **${sender}** ${action} issue: [${title}](${issueUrl}) on ${repo}`;
    }
    case 'pull_request_review': {
      const state = p.review?.state || 'commented';
      const prTitle = p.pull_request?.title || 'Untitled';
      return `👀 **${sender}** ${state} on PR: ${prTitle} on ${repo}`;
    }
    case 'create': {
      const refType = p.ref_type || 'branch';
      const ref = p.ref || '';
      return `🏷️ **${sender}** created ${refType} \`${ref}\` on ${repo}`;
    }
    case 'release': {
      const tag = p.release?.tag_name || '';
      const releaseUrl = p.release?.html_url;
      return `🎉 **${sender}** published release [${tag}](${releaseUrl}) on ${repo}`;
    }
    case 'star': {
      return `⭐ **${sender}** starred ${repo}${p.repository?.stargazers_count ? ` (${p.repository.stargazers_count} stars)` : ''}`;
    }
    default: return `📡 **GitHub** — \`${event}\` event from ${sender} on ${repo}`;
  }
}

function formatJiraMessage(event: string, p: any): string | null {
  const issueKey = p.issue?.key || p.issue_key || 'N/A';
  const summary = p.issue?.fields?.summary || p.summary || 'Untitled';
  const user = p.user?.displayName || p.user_name || 'someone';
  const issueUrl = p.issue?.self
    ? `${p.issue.self.split('/rest/')[0]}/browse/${issueKey}`
    : null;

  switch (event) {
    case 'issue_created':
      return `📋 **${user}** created issue [${issueKey}${issueUrl ? `](${issueUrl})` : ''}: *${summary}*`;
    case 'issue_updated':
      return `✏️ **${user}** updated issue [${issueKey}]${issueUrl ? `(${issueUrl})` : ''}: *${summary}*`;
    case 'issue_assigned':
      return `👤 **${user}** assigned issue [${issueKey}]${issueUrl ? `(${issueUrl})` : ''} to ${p.issue?.fields?.assignee?.displayName || 'someone'}`;
    case 'comment_created':
      return `💬 **${user}** commented on [${issueKey}]${issueUrl ? `(${issueUrl})` : ''}: ${p.comment?.body?.substring(0, 200) || ''}`;
    case 'issue_status_changed':
      return `🔄 **${user}** moved [${issueKey}]${issueUrl ? `(${issueUrl})` : ''} to *${(p.issue?.fields?.status?.name || p.to_status || 'unknown')}*`;
    default:
      return `📡 **Jira** — \`${event}\` • [${issueKey}]${issueUrl ? `(${issueUrl})` : ''}: *${summary}*`;
  }
}

function formatNotionMessage(event: string, p: any): string | null {
  const pageName = p.page_name || p.properties?.title?.title?.[0]?.plain_text || 'Untitled';
  const user = p.user_name || p.user?.name || 'someone';
  const pageUrl = p.page_url || p.url || '';

  switch (event) {
    case 'page_created':
      return `📄 **${user}** created page: [${pageName}](${pageUrl})`;
    case 'page_updated':
      return `✏️ **${user}** updated page: [${pageName}](${pageUrl})`;
    case 'database_updated':
      return `🗄️ **${user}** updated database: [${pageName}](${pageUrl})`;
    default:
      return `📡 **Notion** — \`${event}\` • [${pageName}](${pageUrl})`;
  }
}

function formatCustomMessage(event: string, p: any): string | null {
  const text = p.text || p.message || p.content || JSON.stringify(p).substring(0, 500);
  return `📡 **Webhook** — \`${event}\`\n${text}`;
}
