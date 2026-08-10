import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import mongoose from 'mongoose';
import { User } from '../models/User';
import { Message } from '../models/Message';
import { Channel } from '../models/Channel';

describe('Analytics Logic', () => {
  let userId: string;
  let channelId: string;

  beforeAll(async () => {
    // Create test data
    const user = await User.create({
      email: 'analytics@test.com',
      password: 'password123',
      name: 'Analytics User',
      status: 'online',
    });
    userId = user._id.toString();

    const channel = await Channel.create({
      name: 'analytics-test',
      description: 'Test channel for analytics',
      members: [user._id],
      createdBy: user._id,
    });
    channelId = channel._id.toString();

    // Create some messages over the past days
    const now = Date.now();
    for (let i = 0; i < 5; i++) {
      await Message.create({
        channel: channel._id,
        sender: user._id,
        content: `Test message ${i + 1}`,
        createdAt: new Date(now - i * 24 * 60 * 60 * 1000), // Each message 1 day apart
      });
    }
  });

  afterAll(async () => {
    await User.deleteMany({ email: 'analytics@test.com' });
    await Channel.deleteMany({ name: 'analytics-test' });
    await Message.deleteMany({ channel: channelId });
  });

  it('should count total messages', async () => {
    const count = await Message.countDocuments();
    expect(count).toBeGreaterThanOrEqual(5);
  });

  it('should count messages from today', async () => {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const count = await Message.countDocuments({
      createdAt: { $gte: todayStart },
    });
    expect(count).toBe(1); // Only the last created message is from today
  });

  it('should count channels (non-DM)', async () => {
    const count = await Channel.countDocuments({ isDM: false });
    expect(count).toBeGreaterThanOrEqual(1);
  });

  it('should count total users', async () => {
    const count = await User.countDocuments();
    expect(count).toBeGreaterThanOrEqual(1);
  });

  it('should count online users', async () => {
    const count = await User.countDocuments({ status: 'online' });
    expect(count).toBeGreaterThanOrEqual(1);
  });

  it('should get top channels by message count', async () => {
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const channels = await Channel.find({ isDM: false }).select('_id name').lean();
    const channelData = await Promise.all(
      channels.map(async (ch) => {
        const count = await Message.countDocuments({
          channel: ch._id,
          createdAt: { $gte: weekAgo },
        });
        return { name: ch.name, messages: count };
      })
    );

    channelData.sort((a, b) => b.messages - a.messages);

    expect(channelData.length).toBeGreaterThanOrEqual(1);
    expect(channelData[0].messages).toBeGreaterThanOrEqual(5);
  });

  it('should get user activity (message counts per user)', async () => {
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const users = await User.find({}).select('name status').lean();
    const userData = await Promise.all(
      users.map(async (u: any) => {
        const messageCount = await Message.countDocuments({
          sender: u._id,
          createdAt: { $gte: weekAgo },
        });
        return { name: u.name, status: u.status, messages: messageCount };
      })
    );

    userData.sort((a, b) => b.messages - a.messages);

    const topUser = userData[0];
    expect(topUser.name).toBe('Analytics User');
    expect(topUser.messages).toBeGreaterThanOrEqual(5);
  });
});
