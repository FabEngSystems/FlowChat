import { describe, it, expect } from 'vitest';
import mongoose from 'mongoose';
import '../models/User';
import '../models/Message';
import '../models/Channel';
import '../models/PushSubscription';

describe('Model Validations', () => {
  describe('Message', () => {
    it('should validate message content requirements', async () => {
      const Message = mongoose.model('Message');
      const validMessage = new Message({
        channel: new mongoose.Types.ObjectId(),
        sender: new mongoose.Types.ObjectId(),
        content: 'Hello, world!',
      });

      const error = validMessage.validateSync();
      expect(error).toBeUndefined();
    });
  });

  describe('Channel', () => {
    it('should create a channel with default values', async () => {
      const Channel = mongoose.model('Channel');
      const channel = new Channel({
        name: 'test-channel',
        members: [new mongoose.Types.ObjectId()],
        createdBy: new mongoose.Types.ObjectId(),
      });

      expect(channel.isDM).toBe(false);
      expect(channel.name).toBe('test-channel');

      const error = channel.validateSync();
      expect(error).toBeUndefined();
    });

    it('should create a DM channel', async () => {
      const Channel = mongoose.model('Channel');
      const dm = new Channel({
        name: 'dm-test',
        isDM: true,
        members: [new mongoose.Types.ObjectId(), new mongoose.Types.ObjectId()],
        createdBy: new mongoose.Types.ObjectId(),
      });

      expect(dm.isDM).toBe(true);

      const error = dm.validateSync();
      expect(error).toBeUndefined();
    });

    it('should reject channel without name', async () => {
      const Channel = mongoose.model('Channel');
      const channel = new Channel({
        members: [new mongoose.Types.ObjectId()],
      });

      const error = channel.validateSync();
      expect(error).toBeDefined();
      expect(error?.errors?.name).toBeDefined();
    });
  });

  describe('PushSubscription', () => {
    it('should create a valid push subscription', async () => {
      const PushSubscription = mongoose.model('PushSubscription');

      const sub = new PushSubscription({
        userId: new mongoose.Types.ObjectId(),
        endpoint: 'https://example.com/push/abc123',
        keys: {
          auth: 'auth-key-123',
          p256dh: 'p256dh-key-456',
        },
      });

      const error = sub.validateSync();
      expect(error).toBeUndefined();
      expect(sub.userAgent).toBe('');
    });

    it('should reject push subscription without endpoint', async () => {
      const PushSubscription = mongoose.model('PushSubscription');

      const sub = new PushSubscription({
        userId: new mongoose.Types.ObjectId(),
        keys: { auth: 'key1', p256dh: 'key2' },
      });

      const error = sub.validateSync();
      expect(error).toBeDefined();
      expect(error?.errors?.endpoint).toBeDefined();
    });

    it('should reject push subscription without keys', async () => {
      const PushSubscription = mongoose.model('PushSubscription');

      const sub = new PushSubscription({
        userId: new mongoose.Types.ObjectId(),
        endpoint: 'https://example.com/push/abc',
      });

      const error = sub.validateSync();
      expect(error).toBeDefined();
    });
  });
});
