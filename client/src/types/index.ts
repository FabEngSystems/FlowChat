export interface User {
  id: string;
  email: string;
  name: string;
  bio?: string;
  avatar?: string;
  banner?: string;
  status: 'online' | 'offline' | 'away';
  lastSeen?: string;
}

export interface ProfileData {
  profile: User & { friendCount: number; postCount: number };
  isFriend: boolean;
  isOwn: boolean;
}

export interface Post {
  _id: string;
  author: User;
  content: string;
  media?: string;
  likes: string[];
  likeCount: number;
  liked: boolean;
  comments: PostComment[];
  createdAt: string;
  updatedAt: string;
}

export interface PostComment {
  _id: string;
  user: User;
  content: string;
  createdAt: string;
}

export interface PaginatedPosts {
  posts: Post[];
  pagination: { page: number; limit: number; total: number; pages: number };
}

export interface Channel {
  _id: string;
  name: string;
  description: string;
  isDM: boolean;
  members: User[];
  createdBy: User;
  lastMessage?: {
    content: string;
    sender: { _id: string; name: string; avatar?: string };
    timestamp: string;
  };
  createdAt: string;
  updatedAt: string;
}

export interface UploadedFile {
  url: string;
  filename: string;
  originalName: string;
  size: number;
  mimeType: string;
  type: 'image' | 'audio' | 'video' | 'document';
}

export interface Message {
  _id: string;
  channel: string;
  sender: User;
  content: string;
  attachments: UploadedFile[];
  edited: boolean;
  replyCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface ReactionGroup {
  emoji: string;
  count: number;
  users: User[];
  hasReacted: boolean;
}

export interface ThreadData {
  _id: string;
  channel: string;
  parentMessage: Message;
  replyCount: number;
  lastReplyAt?: string;
  createdAt: string;
}

export interface Reply {
  _id: string;
  thread: string;
  channel: string;
  sender: User;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface ThreadWithReplies {
  thread: ThreadData;
  parentMessage: Message;
  replies: Reply[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface PollOption {
  text: string;
  votes: string[];
}

export interface Poll {
  _id: string;
  channel: string;
  message: string;
  question: string;
  options: PollOption[];
  createdBy: User;
  isClosed: boolean;
  createdAt: string;
}

export interface PinnedMessage {
  message: Message;
  pinnedBy: { _id: string; name: string; email: string; avatar?: string };
  pinnedAt: string;
}

export interface TwoFactorSetupData {
  secret: string;
  qrCode: string;
  otpauth_url: string;
}

export interface TwoFactorStatus {
  enabled: boolean;
}

export interface TwoFactorLoginResponse {
  requiresTwoFactor: true;
  tempToken: string;
  userId: string;
  user: { id: string; email: string; name: string };
}

export interface LinkPreviewData {
  url: string;
  title: string;
  description: string;
  image: string | null;
  favicon: string | null;
  siteName: string;
}

export interface VoiceParticipant {
  userId: string;
  socketId: string;
  name: string;
  muted: boolean;
  speaking: boolean;
  screenSharing: boolean;
}

export interface PaginatedMessages {
  messages: Message[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export interface Webhook {
  _id: string;
  name: string;
  service: 'github' | 'jira' | 'notion' | 'custom';
  url: string;
  events: string[];
  channel: { _id: string; name: string } | string;
  createdBy: string;
  secret?: string;
  active: boolean;
  lastTriggered?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BotTrigger {
  type: 'keyword' | 'command' | 'regex' | 'event';
  pattern: string;
}

export interface BotResponse {
  type: 'text' | 'reaction' | 'webhook';
  content: string;
}

export interface Bot {
  _id: string;
  name: string;
  avatar?: string;
  description: string;
  triggers: BotTrigger[];
  responses: BotResponse[];
  channel?: { _id: string; name: string } | string;
  createdBy: string;
  active: boolean;
  cooldown: number;
  lastTriggered?: string;
  createdAt: string;
  updatedAt: string;
}

export const WEBHOOK_SERVICES = [
  { value: 'github', label: 'GitHub', icon: '🐙', color: '#333' },
  { value: 'jira', label: 'Jira', icon: '📋', color: '#0052CC' },
  { value: 'notion', label: 'Notion', icon: '📝', color: '#000' },
  { value: 'custom', label: 'Custom', icon: '🔗', color: '#666' },
] as const;

export const GITHUB_EVENTS = [
  'push', 'pull_request', 'issues', 'pull_request_review',
  'create', 'release', 'star',
] as const;

export const JIRA_EVENTS = [
  'issue_created', 'issue_updated', 'issue_assigned',
  'comment_created', 'issue_status_changed',
] as const;

export const NOTION_EVENTS = [
  'page_created', 'page_updated', 'database_updated',
] as const;

export const TRIGGER_TYPES = [
  { value: 'keyword', label: 'Keyword', icon: '🔤' },
  { value: 'command', label: 'Command', icon: '⚡' },
  { value: 'regex', label: 'Regex', icon: '🔍' },
] as const;

export const RESPONSE_TYPES = [
  { value: 'text', label: 'Text reply', icon: '💬' },
  { value: 'reaction', label: 'Emoji reaction', icon: '😄' },
] as const;
