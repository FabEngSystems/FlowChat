import { Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';
import { AuthRequest } from '../middleware/auth';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';
const crypto = require('crypto');

// Store reset tokens temporarily (in production use DB)
const resetTokens = new Map<string, { userId: string; expires: Date }>();

function generateToken(userId: string): string {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: '7d' });
}

export async function register(req: AuthRequest, res: Response) {
  try {
    const { email, password, name } = req.body;
    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Email, password, and name are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) return res.status(409).json({ error: 'Email already registered' });

    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(password, salt);

    const user = new User({ email, password: hashed, name, status: 'online' });
    await user.save();

    const token = generateToken(user._id.toString());
    res.status(201).json({
      token,
      user: { id: user._id, email: user.email, name: user.name, avatar: user.avatar, status: user.status },
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Server error during registration' });
  }
}

export async function login(req: AuthRequest, res: Response) {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(401).json({ error: 'Invalid email or password' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ error: 'Invalid email or password' });

    // Check if 2FA is enabled — return partial auth (need 2FA token)
    if (user.twoFactorEnabled) {
      // Generate a temporary token valid for 5 minutes for 2FA verification
      const tempToken = jwt.sign(
        { userId: user._id.toString(), purpose: '2fa' },
        JWT_SECRET,
        { expiresIn: '5m' }
      );
      return res.json({
        requiresTwoFactor: true,
        tempToken,
        userId: user._id.toString(),
        user: { id: user._id, email: user.email, name: user.name },
      });
    }

    user.status = 'online';
    user.lastSeen = new Date();
    await user.save();

    const token = generateToken(user._id.toString());
    res.json({
      token,
      user: { id: user._id, email: user.email, name: user.name, avatar: user.avatar, status: user.status },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error during login' });
  }
}

export async function getMe(req: AuthRequest, res: Response) {
  try {
    const user = await User.findById(req.userId).select('-password');
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json({
      user: { id: user._id, email: user.email, name: user.name, avatar: user.avatar, status: user.status, lastSeen: user.lastSeen },
    });
  } catch (error) {
    console.error('GetMe error:', error);
    res.status(500).json({ error: 'Server error' });
  }
}

// POST /api/auth/forgot-password — Send password reset email
export async function forgotPassword(req: AuthRequest, res: Response) {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: 'Email is required' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      // Don't reveal if email exists
      return res.json({ message: 'If the email exists, a reset link has been sent.' });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    resetTokens.set(resetToken, {
      userId: user._id.toString(),
      expires: new Date(Date.now() + 3600000), // 1 hour
    });

    // Clean up old tokens
    setTimeout(() => resetTokens.delete(resetToken), 3600000);

    const resetUrl = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password?token=${resetToken}`;

    // In development, log the reset URL
    console.log('\n🔑 Password Reset URL:');
    console.log(`   ${resetUrl}\n`);

    // Try to send email via nodemailer (fail silently if not configured)
    try {
      const nodemailer = require('nodemailer');
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST || 'smtp.ethereal.email',
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER || '',
          pass: process.env.SMTP_PASS || '',
        },
      });

      await transporter.sendMail({
        from: `"FlowChat" <${process.env.SMTP_FROM || 'noreply@flowchat.app'}>`,
        to: user.email,
        subject: 'Password Reset - FlowChat',
        html: `
          <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
            <h2>Password Reset</h2>
            <p>Click the button below to reset your password:</p>
            <a href="${resetUrl}" style="display: inline-block; padding: 12px 24px; background: #6366f1; color: white; text-decoration: none; border-radius: 8px; margin: 16px 0;">Reset Password</a>
            <p style="color: #666; font-size: 0.85rem;">This link expires in 1 hour. If you didn't request this, ignore this email.</p>
          </div>
        `,
      });
      console.log('📧 Password reset email sent to', user.email);
    } catch (emailErr) {
      // Email sending is optional in dev
      console.log('📧 Email transport not configured. Reset URL logged above.');
    }

    res.json({ message: 'If the email exists, a reset link has been sent.' });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ error: 'Failed to process request' });
  }
}

// POST /api/auth/reset-password — Reset password with token
export async function resetPassword(req: AuthRequest, res: Response) {
  try {
    const { token, password } = req.body;
    if (!token || !password) {
      return res.status(400).json({ error: 'Token and password are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const stored = resetTokens.get(token);
    if (!stored) {
      return res.status(400).json({ error: 'Invalid or expired reset token' });
    }

    if (new Date() > stored.expires) {
      resetTokens.delete(token);
      return res.status(400).json({ error: 'Reset token has expired' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(password, salt);

    await User.findByIdAndUpdate(stored.userId, { password: hashed });
    resetTokens.delete(token);

    res.json({ message: 'Password reset successfully' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'Failed to reset password' });
  }
}

export async function searchUsers(req: AuthRequest, res: Response) {
  try {
    const { q } = req.query;
    if (!q || typeof q !== 'string') return res.json([]);

    const users = await User.find({
      _id: { $ne: req.userId },
      name: { $regex: q, $options: 'i' },
    }).select('name email avatar status lastSeen').limit(10);

    res.json(users);
  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({ error: 'Failed to search users' });
  }
}
