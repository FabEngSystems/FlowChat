import axios from 'axios';
import type { AuthResponse, Channel, Message, PaginatedMessages, Poll, ProfileData, ReactionGroup, UploadedFile, User, PaginatedPosts, Post, PinnedMessage, TwoFactorSetupData, TwoFactorStatus, TwoFactorLoginResponse, LinkPreviewData } from '../types';

const api = axios.create({ baseURL: '/api', headers: { 'Content-Type': 'application/json' } });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('flowchat_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('flowchat_token');
      localStorage.removeItem('flowchat_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  register: (data: { email: string; password: string; name: string }) =>
    api.post<AuthResponse>('/auth/register', data).then((r) => r.data),
  login: (data: { email: string; password: string }) =>
    api.post<AuthResponse | TwoFactorLoginResponse>('/auth/login', data).then((r) => r.data),
  getMe: () => api.get<{ user: User }>('/auth/me').then((r) => r.data),
  searchUsers: (q: string) => api.get<User[]>('/auth/users/search', { params: { q } }).then((r) => r.data),
  forgotPassword: (email: string) =>
    api.post<{ message: string }>('/auth/forgot-password', { email }).then((r) => r.data),
  resetPassword: (token: string, password: string) =>
    api.post<{ message: string }>('/auth/reset-password', { token, password }).then((r) => r.data),
};

export const twoFactorApi = {
  generateSecret: () =>
    api.post<TwoFactorSetupData>('/auth/2fa/generate').then((r) => r.data),
  enable: (token: string) =>
    api.post<{ success: boolean; message: string }>('/auth/2fa/enable', { token }).then((r) => r.data),
  verify: (userId: string, token: string) =>
    api.post<{ success: boolean; token: string; user: User }>('/auth/2fa/verify', { userId, token }).then((r) => r.data),
  disable: (password: string, token: string) =>
    api.post<{ success: boolean; message: string }>('/auth/2fa/disable', { password, token }).then((r) => r.data),
  status: () =>
    api.get<TwoFactorStatus>('/auth/2fa/status').then((r) => r.data),
};

export const previewApi = {
  get: (url: string) =>
    api.post<LinkPreviewData>('/preview', { url }).then((r) => r.data),
};

export const channelApi = {
  getAll: () => api.get<Channel[]>('/channels').then((r) => r.data),
  getById: (id: string) => api.get<Channel>(`/channels/${id}`).then((r) => r.data),
  create: (data: { name: string; description?: string; members?: string[] }) =>
    api.post<Channel>('/channels', data).then((r) => r.data),
  createDM: (userId: string) => api.post<Channel>('/channels/dm', { userId }).then((r) => r.data),
};

export const messageApi = {
  get: (channelId: string, page = 1) =>
    api.get<PaginatedMessages>(`/messages/${channelId}`, { params: { page, limit: 50 } }).then((r) => r.data),
  send: (channelId: string, content: string, attachments?: UploadedFile[]) =>
    api.post<Message>(`/messages/${channelId}`, { content, attachments }).then((r) => r.data),
  update: (id: string, content: string) =>
    api.put<Message>(`/messages/${id}`, { content }).then((r) => r.data),
  delete: (id: string) => api.delete(`/messages/${id}`).then((r) => r.data),
};

export const pinApi = {
  get: (channelId: string) =>
    api.get<{ pinnedMessages: PinnedMessage[] }>(`/pins/${channelId}`).then((r) => r.data),
  pin: (channelId: string, messageId: string) =>
    api.post<{ pinnedMessages: PinnedMessage[] }>(`/pins/${channelId}/${messageId}`).then((r) => r.data),
  unpin: (channelId: string, messageId: string) =>
    api.delete<{ pinnedMessages: PinnedMessage[] }>(`/pins/${channelId}/${messageId}`).then((r) => r.data),
};

export const uploadApi = {
  upload: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post<UploadedFile>('/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data);
  },
};

export const threadApi = {
  create: (messageId: string) => api.post('/threads', { messageId }).then((r) => r.data),
  getReplies: (threadId: string, page = 1) =>
    api.get<ThreadWithReplies>(`/threads/${threadId}/replies`, { params: { page, limit: 50 } }).then((r) => r.data),
  addReply: (threadId: string, content: string) =>
    api.post(`/threads/${threadId}/replies`, { content }).then((r) => r.data),
  deleteReply: (replyId: string) => api.delete(`/threads/replies/${replyId}`).then((r) => r.data),
};

export const reactionApi = {
  get: (messageId: string) => api.get<ReactionGroup[]>(`/reactions/${messageId}`).then((r) => r.data),
  toggle: (messageId: string, emoji: string) => api.post(`/reactions/${messageId}`, { emoji }).then((r) => r.data),
};

export const pollApi = {
  create: (channelId: string, question: string, options: string[]) =>
    api.post<{ poll: Poll; message: Message }>('/polls', { channelId, question, options }).then((r) => r.data),
  get: (channelId: string) => api.get<Poll[]>(`/polls/${channelId}`).then((r) => r.data),
  vote: (pollId: string, optionIndex: number) =>
    api.post<Poll>(`/polls/${pollId}/vote`, { optionIndex }).then((r) => r.data),
  close: (pollId: string) => api.post(`/polls/${pollId}/close`).then((r) => r.data),
};

export const profileApi = {
  get: (userId: string) => api.get<ProfileData>(`/profile/${userId}`).then((r) => r.data),
  update: (data: { name?: string; bio?: string; avatar?: string; banner?: string }) =>
    api.put<{ user: User }>('/profile/me', data).then((r) => r.data),
  search: (q: string) => api.get<User[]>('/profile/search', { params: { q } }).then((r) => r.data),
};

export const postApi = {
  getUserPosts: (userId: string, page = 1) =>
    api.get<PaginatedPosts>(`/posts/user/${userId}`, { params: { page, limit: 20 } }).then((r) => r.data),
  getFeed: (page = 1) =>
    api.get<PaginatedPosts>('/posts/feed', { params: { page, limit: 20 } }).then((r) => r.data),
  create: (data: { content: string; media?: string }) =>
    api.post<Post>('/posts', data).then((r) => r.data),
  delete: (id: string) => api.delete(`/posts/${id}`).then((r) => r.data),
  like: (id: string) => api.post<{ liked: boolean; likeCount: number }>(`/posts/${id}/like`).then((r) => r.data),
  comment: (id: string, content: string) =>
    api.post<Post>(`/posts/${id}/comment`, { content }).then((r) => r.data),
};

export const friendApi = {
  get: (userId: string) => api.get<User[]>(`/friends/${userId}`).then((r) => r.data),
  add: (userId: string) => api.post(`/friends/${userId}/add`).then((r) => r.data),
  remove: (userId: string) => api.post(`/friends/${userId}/remove`).then((r) => r.data),
};

export const webhookApi = {
  getAll: () => api.get<Webhook[]>('/webhooks').then((r) => r.data),
  create: (data: { name: string; service: string; events: string[]; channel: string; secret?: string }) =>
    api.post<Webhook>('/webhooks', data).then((r) => r.data),
  update: (id: string, data: Partial<Webhook>) =>
    api.put<Webhook>(`/webhooks/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/webhooks/${id}`).then((r) => r.data),
};

export const botApi = {
  getAll: () => api.get<Bot[]>('/bots').then((r) => r.data),
  create: (data: { name: string; triggers: BotTrigger[]; responses: BotResponse[]; channel?: string; cooldown?: number }) =>
    api.post<Bot>('/bots', data).then((r) => r.data),
  update: (id: string, data: Partial<Bot>) =>
    api.put<Bot>(`/bots/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/bots/${id}`).then((r) => r.data),
  trigger: (channelId: string, content: string, userName?: string) =>
    api.post<{ matched: boolean; responses: string[] }>('/bots/trigger', { channelId, content, userName }).then((r) => r.data),
};

export const searchApi = {
  messages: (q: string, channelId?: string, page = 1) =>
    api.get<{ results: Message[]; total: number; page: number; pages: number }>('/search/messages', {
      params: { q, channelId, page, limit: 20 },
    }).then((r) => r.data),
  files: (q: string, page = 1) =>
    api.get<{ results: any[]; total: number; page: number; pages: number }>('/search/files', {
      params: { q, page, limit: 20 },
    }).then((r) => r.data),
  channels: (q: string) =>
    api.get<{ _id: string; name: string; description: string; createdAt: string }[]>('/search/channels', {
      params: { q },
    }).then((r) => r.data),
};

export const analyticsApi = {
  stats: () => api.get<{
    totalMessages: number;
    totalChannels: number;
    totalUsers: number;
    messagesToday: number;
    activeUsersToday: number;
  }>('/analytics/stats').then((r) => r.data),
  messagesOverTime: () => api.get<{ date: string; count: number }[]>('/analytics/messages-over-time').then((r) => r.data),
  topChannels: () => api.get<{ name: string; messages: number }[]>('/analytics/top-channels').then((r) => r.data),
  userActivity: () => api.get<{ name: string; avatar?: string; status: string; lastSeen: string; messages: number; online: boolean }[]>('/analytics/user-activity').then((r) => r.data),
  hourlyActivity: () => api.get<{ hour: string; count: number }[]>('/analytics/hourly-activity').then((r) => r.data),
};

export const aiApi = {
  chat: (message: string, channelId?: string, history?: { role: string; content: string }[]) => {
    const controller = new AbortController();
    const token = localStorage.getItem('flowchat_token');

    const fetchPromise = fetch('/api/ai/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ message, channelId, history }),
      signal: controller.signal,
    });

    const streamResponse = async (
      onChunk: (text: string) => void,
      onDone: (fullText: string) => void,
      onError: (err: string) => void
    ) => {
      try {
        const response = await fetchPromise;
        if (!response.ok) {
          const errData = await response.json().catch(() => ({ error: 'Request failed' }));
          onError(errData.error || `HTTP ${response.status}`);
          return;
        }

        const reader = response.body?.getReader();
        if (!reader) { onError('No response stream'); return; }

        const decoder = new TextDecoder();
        let fullText = '';
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6));
                if (data.done) {
                  onDone(data.fullResponse || fullText);
                  return;
                }
                if (data.error) {
                  onError(data.error);
                  return;
                }
                if (data.content) {
                  fullText += data.content;
                  onChunk(data.content);
                }
              } catch {
                // Skip malformed JSON
              }
            }
          }
        }
        onDone(fullText);
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          onError(err.message || 'Stream error');
        }
      }
    };

    return { streamResponse, cancel: () => controller.abort() };
  },

  simple: (message: string, systemPrompt?: string) =>
    api.post<{ response: string }>('/ai/simple', { message, systemPrompt }).then((r) => r.data),
};
