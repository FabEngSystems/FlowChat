import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { connectDB } from './config/db';
import { initSocket } from './socket';
import authRoutes from './routes/authRoutes';
import channelRoutes from './routes/channelRoutes';
import messageRoutes from './routes/messageRoutes';
import path from 'path';
import reactionRoutes from './routes/reactionRoutes';
import threadRoutes from './routes/threadRoutes';
import uploadRoutes from './routes/uploadRoutes';
import pollRoutes from './routes/pollRoutes';
import profileRoutes from './routes/profileRoutes';
import postRoutes from './routes/postRoutes';
import friendRoutes from './routes/friendRoutes';
import webhookRoutes from './routes/webhookRoutes';
import botRoutes from './routes/botRoutes';
import aiRoutes from './routes/aiRoutes';
import searchRoutes from './routes/searchRoutes';
import analyticsRoutes from './routes/analyticsRoutes';
import pushRoutes from './routes/pushRoutes';
import pinRoutes from './routes/pinRoutes';
import previewRoutes from './routes/previewRoutes';
import { apiLimiter } from './middleware/rateLimiter';

const app = express();
const httpServer = createServer(app);

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/channels', channelRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/reactions', reactionRoutes);
app.use('/api/threads', threadRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/polls', pollRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/friends', friendRoutes);
app.use('/api/webhooks', webhookRoutes);
app.use('/api/bots', botRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/push', pushRoutes);
app.use('/api/pins', pinRoutes);
app.use('/api/preview', previewRoutes);

// Apply rate limiting to all API routes
app.use('/api', apiLimiter);

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

initSocket(httpServer);

const PORT = parseInt(process.env.PORT || '3002', 10);

async function start() {
  await connectDB();
  httpServer.listen(PORT, () => {
    console.log(`💬 FlowChat server running on http://localhost:${PORT}`);
    console.log(`📡 WebSocket ready for real-time messaging`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
