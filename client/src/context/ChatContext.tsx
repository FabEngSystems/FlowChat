import { createContext, useContext, useState, useCallback, useEffect, useRef, type ReactNode } from 'react';
import { channelApi, messageApi, pollApi, threadApi, botApi, pinApi } from '../services/api';
import { getSocket, joinChannel, leaveChannel } from '../services/socket';
import { saveChannelsOffline, saveMessagesOffline, getMessagesOffline, getChannelsOffline, addPendingMessage, getPendingCountByChannel } from '../services/db';
import type { Channel, Message, Poll, Reply, ThreadData, UploadedFile, User, PinnedMessage } from '../types';

interface TypingUser {
  userId: string;
  userName: string;
  channelId: string;
}

interface ThreadView {
  thread: ThreadData | null;
  replies: Reply[];
  parentMessage: Message | null;
  loading: boolean;
}

interface ChatContextType {
  channels: Channel[];
  currentChannel: Channel | null;
  messages: Message[];
  loading: boolean;
  typingUsers: TypingUser[];
  onlineUsers: Set<string>;
  threadView: ThreadView;
  polls: Record<string, Poll>;
  pinnedMessages: PinnedMessage[];
  fetchChannels: () => Promise<void>;
  selectChannel: (channel: Channel) => Promise<void>;
  createChannel: (name: string, description?: string, members?: string[]) => Promise<Channel>;
  createDM: (userId: string) => Promise<Channel>;
  sendMessage: (content: string, attachments?: UploadedFile[]) => Promise<void>;
  deleteMessage: (id: string) => Promise<void>;
  startTyping: () => void;
  stopTyping: () => void;
  openThread: (message: Message) => Promise<void>;
  closeThread: () => void;
  addThreadReply: (content: string) => Promise<void>;
  deleteThreadReply: (replyId: string) => Promise<void>;
  createPoll: (question: string, options: string[]) => Promise<void>;
  pinMessage: (messageId: string) => Promise<void>;
  unpinMessage: (messageId: string) => Promise<void>;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export function ChatProvider({ children }: { children: ReactNode }) {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [currentChannel, setCurrentChannel] = useState<Channel | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
  const [threadView, setThreadView] = useState<ThreadView>({
    thread: null, replies: [], parentMessage: null, loading: false,
  });
  const [polls, setPolls] = useState<Record<string, Poll>>({});
  const [pinnedMessages, setPinnedMessages] = useState<PinnedMessage[]>([]);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout>>();

  const fetchChannels = useCallback(async () => {
    setLoading(true);
    try {
      const data = await channelApi.getAll();
      setChannels(data);
      // Cache channels offline
      saveChannelsOffline(data).catch(() => {});
    } catch (error) {
      console.error('Failed to fetch channels, loading offline:', error);
      // Load from offline cache
      const offline = await getChannelsOffline();
      if (offline.length > 0) {
        setChannels(offline);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const selectChannel = useCallback(async (channel: Channel) => {
    setCurrentChannel(channel);
    setMessages([]);
    setPinnedMessages([]);
    closeThread();
    joinChannel(channel._id);
    try {
      const [{ messages: msgs }, { pinnedMessages: pinned }] = await Promise.all([
        messageApi.get(channel._id),
        pinApi.get(channel._id),
      ]);
      setMessages(msgs);
      setPinnedMessages(pinned);
      // Cache messages offline
      saveMessagesOffline(channel._id, msgs).catch(() => {});
    } catch (error) {
      console.error('Failed to fetch messages, loading offline:', error);
      // Load from offline cache
      const offline = await getMessagesOffline(channel._id);
      if (offline.length > 0) {
        setMessages(offline);
      }
    }
  }, []);

  const createChannel = useCallback(async (name: string, description?: string, members?: string[]) => {
    const channel = await channelApi.create({ name, description, members });
    setChannels((prev) => [channel, ...prev]);
    return channel;
  }, []);

  const createDM = useCallback(async (userId: string) => {
    const channel = await channelApi.createDM(userId);
    setChannels((prev) => {
      const exists = prev.find((c) => c._id === channel._id);
      return exists ? prev : [channel, ...prev];
    });
    return channel;
  }, []);

  const deleteMessage = useCallback(async (id: string) => {
    await messageApi.delete(id);
    setMessages((prev) => prev.filter((m) => m._id !== id));
  }, []);

  const startTyping = useCallback(() => {
    if (!currentChannel) return;
    getSocket()?.emit('typing:start', { channelId: currentChannel._id });
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      getSocket()?.emit('typing:stop', { channelId: currentChannel._id });
    }, 2000);
  }, [currentChannel]);

  const stopTyping = useCallback(() => {
    if (!currentChannel) return;
    getSocket()?.emit('typing:stop', { channelId: currentChannel._id });
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
  }, [currentChannel]);

  // Thread functions
  const openThread = useCallback(async (message: Message) => {
    setThreadView({ thread: null, replies: [], parentMessage: message, loading: true });
    try {
      let thread;
      try {
        thread = await threadApi.create(message._id);
      } catch {
        thread = null;
      }
      if (thread && thread._id) {
        const data = await threadApi.getReplies(thread._id);
        setThreadView({
          thread: data.thread,
          replies: data.replies,
          parentMessage: data.parentMessage,
          loading: false,
        });
      } else {
        setThreadView((prev) => ({ ...prev, loading: false }));
      }
    } catch (error) {
      console.error('Failed to open thread:', error);
      setThreadView((prev) => ({ ...prev, loading: false }));
    }
  }, []);

  const closeThread = useCallback(() => {
    setThreadView({ thread: null, replies: [], parentMessage: null, loading: false });
  }, []);

  const addThreadReply = useCallback(async (content: string) => {
    const { thread } = threadView;
    if (!thread || !content.trim()) return;
    const result = await threadApi.addReply(thread._id, content);
    setThreadView((prev) => ({
      ...prev,
      replies: [...prev.replies, result.reply],
      thread: result.thread,
    }));
  }, [threadView.thread]);

  const deleteThreadReply = useCallback(async (replyId: string) => {
    await threadApi.deleteReply(replyId);
    setThreadView((prev) => ({
      ...prev,
      replies: prev.replies.filter((r) => r._id !== replyId),
    }));
  }, []);

  const createPoll = useCallback(async (question: string, options: string[]) => {
    if (!currentChannel) return;
    try {
      const { poll, message } = await pollApi.create(currentChannel._id, question, options);
      setMessages((prev) => [...prev, message]);
      setPolls((prev) => ({ ...prev, [message._id]: poll }));
    } catch (error) {
      console.error('Create poll error:', error);
    }
  }, [currentChannel]);

  // Send message with offline support
  const sendMessage = useCallback(async (content: string, attachments?: UploadedFile[]) => {
    if (!currentChannel) return;
    if (!content.trim() && (!attachments || attachments.length === 0)) return;

    // If online, send normally
    if (navigator.onLine) {
      try {
        const message = await messageApi.send(currentChannel._id, content, attachments);
        setMessages((prev) => [...prev, message]);

        // Update channel lastMessage
        setChannels((prev) => prev.map((c) =>
          c._id === currentChannel._id
            ? { ...c, lastMessage: { content: message.content, sender: message.sender, timestamp: message.createdAt }, updatedAt: message.createdAt }
            : c
        ));

        // Trigger bot auto-responses (fire and forget)
        if (content.trim()) {
          botApi.trigger(currentChannel._id, content.trim(), message.sender.name)
            .catch((err) => console.error('Bot trigger error:', err));
        }
        return;
      } catch (err) {
        // If network error, fall through to offline queue
        console.warn('Send failed, queuing offline:', err);
      }
    }

    // Offline: queue the message in IndexedDB
    const pendingId = `offline_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const pendingMsg = {
      id: pendingId,
      channelId: currentChannel._id,
      content: content.trim(),
      createdAt: new Date().toISOString(),
      status: 'pending' as const,
    };

    await addPendingMessage(pendingMsg);

    // Show the message locally with a pending indicator
    // Use the current user if available (injected via AuthContext consumer)
    const localSender: User = {
      id: '',
      name: 'You',
      email: '',
    };
    const localMsg: Message = {
      _id: pendingId,
      channel: currentChannel._id,
      sender: localSender,
      content: content.trim(),
      attachments: [],
      edited: false,
      createdAt: pendingMsg.createdAt,
      updatedAt: pendingMsg.createdAt,
    };

    setMessages((prev) => [...prev, localMsg]);

    // Update channel lastMessage
    setChannels((prev) => prev.map((c) =>
      c._id === currentChannel._id
        ? { ...c, lastMessage: { content: content.trim(), sender: { _id: '', name: 'You' }, timestamp: pendingMsg.createdAt }, updatedAt: pendingMsg.createdAt }
        : c
    ));
  }, [currentChannel]);

  // Pin/Unpin functions
  const pinMessage = useCallback(async (messageId: string) => {
    if (!currentChannel) return;
    try {
      const { pinnedMessages: pinned } = await pinApi.pin(currentChannel._id, messageId);
      setPinnedMessages(pinned);
    } catch (error) {
      console.error('Pin message error:', error);
    }
  }, [currentChannel]);

  const unpinMessage = useCallback(async (messageId: string) => {
    if (!currentChannel) return;
    try {
      const { pinnedMessages: pinned } = await pinApi.unpin(currentChannel._id, messageId);
      setPinnedMessages(pinned);
    } catch (error) {
      console.error('Unpin message error:', error);
    }
  }, [currentChannel]);

  // Socket listeners
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleNewMessage = (message: Message) => {
      setMessages((prev) => [...prev, message]);
      setChannels((prev) => prev.map((c) =>
        c._id === message.channel
          ? { ...c, lastMessage: { content: message.content, sender: message.sender, timestamp: message.createdAt }, updatedAt: message.createdAt }
          : c
      ));
    };

    const handleDeletedMessage = (messageId: string) => {
      setMessages((prev) => prev.filter((m) => m._id !== messageId));
    };

    const handleUpdatedMessage = (message: Message) => {
      setMessages((prev) => prev.map((m) => m._id === message._id ? message : m));
    };

    const handleTypingStart = (data: TypingUser) => {
      setTypingUsers((prev) => {
        if (prev.find((t) => t.userId === data.userId)) return prev;
        return [...prev, data];
      });
    };

    const handleTypingStop = (data: { userId: string }) => {
      setTypingUsers((prev) => prev.filter((t) => t.userId !== data.userId));
    };

    const handleUserOnline = (data: { userId: string }) => {
      setOnlineUsers((prev) => new Set(prev).add(data.userId));
    };

    const handleUserOffline = (data: { userId: string }) => {
      setOnlineUsers((prev) => {
        const next = new Set(prev);
        next.delete(data.userId);
        return next;
      });
    };

    socket.on('message:new', handleNewMessage);
    socket.on('message:deleted', handleDeletedMessage);
    socket.on('message:updated', handleUpdatedMessage);
    socket.on('typing:start', handleTypingStart);
    socket.on('typing:stop', handleTypingStop);
    socket.on('user:online', handleUserOnline);
    // Thread socket listeners
    const handleThreadReply = (data: { threadId: string; reply: Reply }) => {
      setThreadView((prev) => {
        if (prev.thread?._id === data.threadId) {
          return { ...prev, replies: [...prev.replies, data.reply] };
        }
        return prev;
      });
    };

    const handleDeleteThreadReply = (data: { threadId: string; replyId: string }) => {
      setThreadView((prev) => {
        if (prev.thread?._id === data.threadId) {
          return { ...prev, replies: prev.replies.filter((r) => r._id !== data.replyId) };
        }
        return prev;
      });
    };

    const handleThreadCreated = (thread: ThreadData) => {
      // Update message's replyCount in the messages list
      setMessages((prev) => prev.map((m) =>
        m._id === thread.parentMessage
          ? { ...m, replyCount: thread.replyCount }
          : m
      ));
    };

    // Poll socket listeners
    const handlePollCreated = (data: { poll: Poll; message: Message }) => {
      setPolls((prev) => ({ ...prev, [data.message._id]: data.poll }));
      setMessages((prev) => {
        if (prev.find((m) => m._id === data.message._id)) return prev;
        return [...prev, data.message];
      });
    };

    const handlePollVote = (poll: Poll) => {
      setPolls((prev) => ({ ...prev, [poll.message]: poll }));
    };

    const handlePollClosed = (data: { pollId: string }) => {
      setPolls((prev) => {
        const updated = { ...prev };
        for (const [msgId, poll] of Object.entries(updated)) {
          if (poll._id === data.pollId) {
            updated[msgId] = { ...poll, isClosed: true };
          }
        }
        return updated;
      });
    };

    socket.on('poll:created', handlePollCreated);
    socket.on('poll:vote', handlePollVote);
    socket.on('poll:closed', handlePollClosed);

    socket.on('thread:created', handleThreadCreated);
    socket.on('thread:reply', handleThreadReply);
    socket.on('thread:delete-reply', handleDeleteThreadReply);

    socket.on('user:offline', handleUserOffline);

    return () => {
      socket.off('poll:created', handlePollCreated);
      socket.off('poll:vote', handlePollVote);
      socket.off('poll:closed', handlePollClosed);
      socket.off('thread:created', handleThreadCreated);
      socket.off('message:new', handleNewMessage);
      socket.off('message:deleted', handleDeletedMessage);
      socket.off('message:updated', handleUpdatedMessage);
      socket.off('typing:start', handleTypingStart);
      socket.off('typing:stop', handleTypingStop);
      socket.off('user:online', handleUserOnline);
      socket.off('user:offline', handleUserOffline);
      socket.off('thread:reply', handleThreadReply);
      socket.off('thread:delete-reply', handleDeleteThreadReply);
    };
  }, []);

  return (
    <ChatContext.Provider value={{
      channels, currentChannel, messages, loading, typingUsers, onlineUsers, threadView, polls, pinnedMessages,
      fetchChannels, selectChannel, createChannel, createDM,
      sendMessage, deleteMessage, startTyping, stopTyping,
      openThread, closeThread, addThreadReply, deleteThreadReply, createPoll,
      pinMessage, unpinMessage,
    }}>
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);
  if (!context) throw new Error('useChat must be used within ChatProvider');
  return context;
}
