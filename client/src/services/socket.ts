import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export function connectSocket(token: string): Socket {
  if (socket?.connected) return socket;
  socket = io('/', { auth: { token }, transports: ['websocket', 'polling'] });
  socket.on('connect', () => console.log('💬 Socket connected'));
  socket.on('disconnect', (r) => console.log('💬 Socket disconnected:', r));
  socket.on('connect_error', (e) => console.error('Socket error:', e.message));
  return socket;
}

export function getSocket(): Socket | null { return socket; }

export function disconnectSocket(): void {
  socket?.disconnect();
  socket = null;
}

export function joinChannel(channelId: string): void {
  socket?.emit('channel:join', channelId);
}

export function leaveChannel(channelId: string): void {
  socket?.emit('channel:leave', channelId);
}
