import { Server as HTTPServer } from 'http';
import { Server as SocketServer } from 'socket.io';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';
import { Channel } from '../models/Channel';
import { sendMessageNotification } from '../controllers/pushController';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';

let io: SocketServer;
const onlineUsers = new Map<string, Set<string>>(); // userId -> Set<socketId>
const voiceRooms = new Map<string, Map<string, { userId: string; name: string }>>(); // channelId -> Map<socketId, { userId, name }>

export function initSocket(httpServer: HTTPServer): SocketServer {
  io = new SocketServer(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth.token || socket.handshake.query.token;
    if (!token) return next(new Error('Authentication required'));
    try {
      const decoded = jwt.verify(token as string, JWT_SECRET) as { userId: string };
      (socket as any).userId = decoded.userId;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = (socket as any).userId;
    console.log(`🔌 User connected: ${userId}`);

    // Track online status
    if (!onlineUsers.has(userId)) onlineUsers.set(userId, new Set());
    onlineUsers.get(userId)!.add(socket.id);

    // Update user status to online
    await User.findByIdAndUpdate(userId, { status: 'online', lastSeen: new Date() });
    io.emit('user:online', { userId, status: 'online' });

    // Join a channel room
    socket.on('channel:join', (channelId: string) => {
      socket.join(`channel:${channelId}`);
      console.log(`User ${userId} joined channel ${channelId}`);
    });

    // Leave a channel room
    socket.on('channel:leave', (channelId: string) => {
      socket.leave(`channel:${channelId}`);
    });

    // Send message
    socket.on('message:send', async (data: { channelId: string; message: any }) => {
      io.to(`channel:${data.channelId}`).emit('message:new', data.message);

      // Send push notifications to offline channel members
      try {
        const channel = await Channel.findById(data.channelId).select('isDM members name').lean();
        if (!channel) return;

        const senderId = data.message.sender?._id || data.message.sender?.id || data.message.sender;
        const senderName = data.message.sender?.name || 'Someone';
        const content = data.message.content || '';
        const channelName = channel.isDM ? senderName : `#${channel.name}`;

        // Determine recipients: for DMs notify the other person, for channels notify all members
        let recipientIds: string[] = [];

        if (channel.isDM && Array.isArray(channel.members)) {
          // DM: notify the other user
          recipientIds = (channel.members as any[])
            .filter((m: any) => {
              const mId = m._id || m.id || m.toString();
              return mId !== senderId;
            })
            .map((m: any) => m._id || m.id || m.toString());
        } else if (Array.isArray(channel.members)) {
          // Public channel: notify all members who are NOT currently online
          recipientIds = (channel.members as any[])
            .filter((m: any) => {
              const mId = m._id || m.id || m.toString();
              if (mId === senderId) return false;
              // Don't send push if user is already online (they'll get the message via socket)
              return !onlineUsers.has(mId);
            })
            .map((m: any) => m._id || m.id || m.toString());
        }

        if (recipientIds.length > 0) {
          await Promise.allSettled(
            recipientIds.map((recId) =>
              sendMessageNotification(recId, senderName, content, data.channelId, channelName)
            )
          );
        }
      } catch (err) {
        console.error('Push notification error:', err);
      }
    });

    // Update message
    socket.on('message:update', (data: { channelId: string; message: any }) => {
      io.to(`channel:${data.channelId}`).emit('message:updated', data.message);
    });

    // Delete message
    socket.on('message:delete', (data: { channelId: string; messageId: string }) => {
      io.to(`channel:${data.channelId}`).emit('message:deleted', data.messageId);
    });

    // Typing indicators
    socket.on('typing:start', (data: { channelId: string; userName: string }) => {
      socket.to(`channel:${data.channelId}`).emit('typing:start', {
        userId, userName: data.userName, channelId: data.channelId,
      });
    });

    socket.on('typing:stop', (data: { channelId: string }) => {
      socket.to(`channel:${data.channelId}`).emit('typing:stop', {
        userId, channelId: data.channelId,
      });
    });

    // Threads
    socket.on('thread:created', (data: { channelId: string; thread: any }) => {
      io.to(`channel:${data.channelId}`).emit('thread:created', data.thread);
    });

    socket.on('thread:reply', (data: { channelId: string; threadId: string; reply: any }) => {
      io.to(`channel:${data.channelId}`).emit('thread:reply', { threadId: data.threadId, reply: data.reply });
    });

    socket.on('thread:delete-reply', (data: { channelId: string; threadId: string; replyId: string }) => {
      io.to(`channel:${data.channelId}`).emit('thread:delete-reply', { threadId: data.threadId, replyId: data.replyId });
    });

    // Reactions
    socket.on('reaction:add', (data: { channelId: string; messageId: string; reaction: any }) => {
      io.to(`channel:${data.channelId}`).emit('reaction:added', data);
    });

    socket.on('reaction:remove', (data: { channelId: string; messageId: string; emoji: string; userId: string }) => {
      io.to(`channel:${data.channelId}`).emit('reaction:removed', data);
    });

    // WEBRTC VOICE SIGNALING
    // voiceRooms: channelId -> Map<socketId, userId>

    socket.on('voice:join', (data: { channelId: string; name?: string }) => {
      const roomId = `voice:${data.channelId}`;
      socket.join(roomId);
      const participantName = data.name || 'Unknown';

      // Track this socket in voice room with name
      if (!voiceRooms.has(data.channelId)) {
        voiceRooms.set(data.channelId, new Map());
      }
      voiceRooms.get(data.channelId)!.set(socket.id, { userId, name: participantName });

      // Get existing participants (with their socket IDs and names)
      const room = voiceRooms.get(data.channelId)!;
      const participants = Array.from(room.entries())
        .filter(([sid]) => sid !== socket.id)
        .map(([sid, info]) => ({ userId: info.userId, socketId: sid, name: info.name }));

      // Tell the new user who's already in the room
      socket.emit('voice:room-participants', { participants });

      // Tell others about the new user
      socket.to(roomId).emit('voice:user-joined', { userId, socketId: socket.id, name: participantName });
      console.log(`🎤 User ${participantName} (${userId}) joined voice in ${data.channelId}`);
    });

    const leaveVoiceRoom = (channelId?: string) => {
      // Find which voice rooms this socket is in
      const roomsToLeave = channelId
        ? [channelId]
        : Array.from(voiceRooms.entries())
            .filter(([, sockets]) => sockets.has(socket.id))
            .map(([chId]) => chId);

      for (const chId of roomsToLeave) {
        const room = voiceRooms.get(chId);
        if (!room) continue;
        room.delete(socket.id);
        if (room.size === 0) voiceRooms.delete(chId);

        socket.leave(`voice:${chId}`);
        socket.to(`voice:${chId}`).emit('voice:user-left', { userId, socketId: socket.id });
        console.log(`🎤 User ${userId} left voice in ${chId}`);
      }
    };

    socket.on('voice:leave', (data: { channelId: string }) => {
      leaveVoiceRoom(data.channelId);
    });

    socket.on('voice:offer', (data: { to: string; offer: any }) => {
      io.to(data.to).emit('voice:offer', { from: socket.id, userId, offer: data.offer });
    });

    socket.on('voice:answer', (data: { to: string; answer: any }) => {
      io.to(data.to).emit('voice:answer', { from: socket.id, userId, answer: data.answer });
    });

    socket.on('voice:ice-candidate', (data: { to: string; candidate: any }) => {
      io.to(data.to).emit('voice:ice-candidate', { from: socket.id, userId, candidate: data.candidate });
    });

    socket.on('voice:mute', (data: { channelId: string; muted: boolean }) => {
      socket.to(`voice:${data.channelId}`).emit('voice:user-muted', { userId, muted: data.muted });
    });

    socket.on('voice:screen-share', (data: { channelId: string; sharing: boolean }) => {
      socket.to(`voice:${data.channelId}`).emit('voice:screen-share', { userId, sharing: data.sharing });
    });

    // Automation events
    socket.on('automation:webhook-created', (data: { webhook: any }) => {
      io.emit('automation:webhook-created', data.webhook);
    });

    socket.on('automation:webhook-deleted', (data: { id: string }) => {
      io.emit('automation:webhook-deleted', data.id);
    });

    socket.on('automation:bot-created', (data: { bot: any }) => {
      io.emit('automation:bot-created', data.bot);
    });

    socket.on('automation:bot-deleted', (data: { id: string }) => {
      io.emit('automation:bot-deleted', data.id);
    });

    socket.on('automation:bot-triggered', (data: { channelId: string; bot: any; response: string }) => {
      io.to(`channel:${data.channelId}`).emit('automation:bot-triggered', data);
    });

    // Mark channel as read
    socket.on('channel:read', (data: { channelId: string }) => {
      socket.to(`channel:${data.channelId}`).emit('channel:read', { userId, channelId: data.channelId });
    });

    socket.on('disconnect', async () => {
      console.log(`🔌 User disconnected: ${userId}`);

      // Leave all voice rooms
      leaveVoiceRoom();

      const sockets = onlineUsers.get(userId);
      if (sockets) {
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          onlineUsers.delete(userId);
          await User.findByIdAndUpdate(userId, { status: 'offline', lastSeen: new Date() });
          io.emit('user:offline', { userId, status: 'offline', lastSeen: new Date() });
        }
      }
    });
  });

  return io;
}

export function getIO(): SocketServer {
  if (!io) throw new Error('Socket.io not initialized');
  return io;
}
