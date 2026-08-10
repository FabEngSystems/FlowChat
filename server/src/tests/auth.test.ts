import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';

const JWT_SECRET = 'test-secret';

// We test the logic directly since supertest requires the Express app to be exported
// which is embedded in server.ts. We test models and pure logic here.

describe('User Model', () => {
  const validUser = {
    email: 'test@example.com',
    password: 'password123',
    name: 'Test User',
  };

  afterAll(async () => {
    await User.deleteMany({});
  });

  it('should create a user with valid data', async () => {
    const user = new User(validUser);
    const saved = await user.save();
    expect(saved._id).toBeDefined();
    expect(saved.email).toBe('test@example.com');
    expect(saved.name).toBe('Test User');
    expect(saved.bio).toBe('');
    expect(saved.status).toBe('offline');
    expect(saved.friends).toEqual([]);
  });

  it('should reject duplicate email', async () => {
    const user = new User(validUser);
    await expect(user.save()).rejects.toThrow();
  });

  it('should enforce email uniqueness', async () => {
    const count = await User.countDocuments({ email: 'test@example.com' });
    expect(count).toBe(1);
  });

  it('should lowercase email automatically', async () => {
    const user = new User({
      email: 'UPPERCASE@Example.com',
      password: 'password123',
      name: 'Uppercase User',
    });
    const saved = await user.save();
    expect(saved.email).toBe('uppercase@example.com');
    await User.deleteOne({ _id: saved._id });
  });

  it('should reject short passwords', () => {
    const user = new User({
      email: 'short@example.com',
      password: '12345', // less than 6
      name: 'Short Password',
    });
    // Mongoose minlength validator should catch this
    const error = user.validateSync();
    expect(error).toBeDefined();
    expect(error?.errors?.password).toBeDefined();
  });

  it('should reject missing required fields', () => {
    const user = new User({});
    const error = user.validateSync();
    expect(error).toBeDefined();
    expect(error?.errors?.email).toBeDefined();
    expect(error?.errors?.password).toBeDefined();
    expect(error?.errors?.name).toBeDefined();
  });
});

describe('Auth Logic', () => {
  it('should hash passwords correctly', async () => {
    const password = 'mySecretPass123';
    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(password, salt);

    expect(hashed).not.toBe(password);      const isBcrypt = hashed.startsWith('$2a$') || hashed.startsWith('$2b$');
      expect(isBcrypt).toBe(true);

    const isMatch = await bcrypt.compare(password, hashed);
    expect(isMatch).toBe(true);

    const isNotMatch = await bcrypt.compare('wrongPassword', hashed);
    expect(isNotMatch).toBe(false);
  });

  it('should generate valid JWT tokens', () => {
    const userId = new mongoose.Types.ObjectId().toString();
    const token = jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' });

    expect(token).toBeDefined();
    expect(typeof token).toBe('string');
    expect(token.split('.')).toHaveLength(3); // JWT has 3 parts

    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
    expect(decoded.userId).toBe(userId);
  });

  it('should reject invalid JWT tokens', () => {
    const invalidToken = 'invalid.token.here';
    expect(() => jwt.verify(invalidToken, JWT_SECRET)).toThrow();
  });

  it('should reject tokens with wrong secret', () => {
    const token = jwt.sign({ userId: '123' }, 'wrong-secret');
    expect(() => jwt.verify(token, JWT_SECRET)).toThrow();
  });
});

describe('User Search Logic', () => {
  beforeAll(async () => {
    // Create test users for search
    await User.create([
      { email: 'alice@example.com', password: 'password123', name: 'Alice Johnson' },
      { email: 'bob@example.com', password: 'password123', name: 'Bob Smith' },
      { email: 'charlie@example.com', password: 'password123', name: 'Charlie Brown' },
    ]);
  });

  afterAll(async () => {
    await User.deleteMany({ email: { $in: ['alice@example.com', 'bob@example.com', 'charlie@example.com'] } });
  });

  it('should find users by name with case-insensitive regex', async () => {
    const users = await User.find({
      name: { $regex: 'alice', $options: 'i' },
    }).limit(10);

    expect(users).toHaveLength(1);
    expect(users[0].name).toBe('Alice Johnson');
  });

  it('should find users by partial name match', async () => {
    const users = await User.find({
      name: { $regex: 'bob', $options: 'i' },
    }).limit(10);

    expect(users).toHaveLength(1);
    expect(users[0].name).toBe('Bob Smith');
  });

  it('should return empty for non-matching query', async () => {
    const users = await User.find({
      name: { $regex: 'zzzzz', $options: 'i' },
    }).limit(10);

    expect(users).toHaveLength(0);
  });
});

describe('User Status', () => {
  it('should default to offline status', async () => {
    const user = new User({
      email: 'status@example.com',
      password: 'password123',
      name: 'Status User',
    });
    expect(user.status).toBe('offline');

    // Clean up
    await User.deleteOne({ email: 'status@example.com' });
  });

  it('should update online status correctly', async () => {
    const user = new User({
      email: 'online@example.com',
      password: 'password123',
      name: 'Online User',
    });
    user.status = 'online';
    await user.save();

    const found = await User.findOne({ email: 'online@example.com' });
    expect(found?.status).toBe('online');

    await User.deleteOne({ email: 'online@example.com' });
  });
});
