import { Response } from 'express';
import speakeasy from 'speakeasy';
import qrcode from 'qrcode';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';
import { AuthRequest } from '../middleware/auth';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';

const APP_NAME = 'FlowChat';

// POST /api/auth/2fa/generate — Generate a new TOTP secret and QR code
export async function generateSecret(req: AuthRequest, res: Response) {
  try {
    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    // If 2FA is already enabled, don't allow generating a new secret
    if (user.twoFactorEnabled) {
      return res.status(400).json({ error: '2FA is already enabled. Disable it first to generate a new secret.' });
    }

    const secret = speakeasy.generateSecret({
      name: `${APP_NAME}:${user.email}`,
      issuer: APP_NAME,
    });

    // Save the secret temporarily (not enabled yet)
    user.twoFactorSecret = secret.base32;
    await user.save();

    // Generate QR code as data URL
    const qrCodeUrl = await qrcode.toDataURL(secret.otpauth_url!);

    res.json({
      secret: secret.base32,
      qrCode: qrCodeUrl,
      otpauth_url: secret.otpauth_url,
    });
  } catch (error) {
    console.error('2FA generate error:', error);
    res.status(500).json({ error: 'Failed to generate 2FA secret' });
  }
}

// POST /api/auth/2fa/enable — Enable 2FA after verifying a token
export async function enableTwoFactor(req: AuthRequest, res: Response) {
  try {
    const { token } = req.body;
    if (!token) return res.status(400).json({ error: 'Verification token is required' });

    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (!user.twoFactorSecret) return res.status(400).json({ error: 'No secret generated. Generate a secret first.' });
    if (user.twoFactorEnabled) return res.status(400).json({ error: '2FA is already enabled' });

    const verified = speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: 'base32',
      token,
      window: 2, // Allow 2 steps before/after for clock drift
    });

    if (!verified) {
      return res.status(400).json({ error: 'Invalid verification code. Please try again.' });
    }

    user.twoFactorEnabled = true;
    await user.save();

    res.json({ success: true, message: '2FA enabled successfully' });
  } catch (error) {
    console.error('2FA enable error:', error);
    res.status(500).json({ error: 'Failed to enable 2FA' });
  }
}

// POST /api/auth/2fa/verify — Verify a 2FA token (used during login)
export async function verifyTwoFactor(req: AuthRequest, res: Response) {
  try {
    const { userId, token } = req.body;
    if (!userId || !token) return res.status(400).json({ error: 'User ID and token are required' });

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (!user.twoFactorEnabled || !user.twoFactorSecret) {
      return res.status(400).json({ error: '2FA is not enabled for this user' });
    }

    const verified = speakeasy.totp.verify({
      secret: user.twoFactorSecret,
      encoding: 'base32',
      token,
      window: 2,
    });

    if (!verified) {
      return res.status(400).json({ error: 'Invalid verification code' });
    }

    // Generate a real JWT token after 2FA verification
    const realToken = jwt.sign(
      { userId: user._id.toString() },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    user.status = 'online';
    user.lastSeen = new Date();
    await user.save();

    res.json({
      success: true,
      token: realToken,
      user: { id: user._id, email: user.email, name: user.name, avatar: user.avatar, status: user.status },
    });
  } catch (error) {
    console.error('2FA verify error:', error);
    res.status(500).json({ error: 'Failed to verify 2FA code' });
  }
}

// POST /api/auth/2fa/disable — Disable 2FA (requires current password + valid 2FA token)
export async function disableTwoFactor(req: AuthRequest, res: Response) {
  try {
    const { password, token } = req.body;
    if (!password || !token) return res.status(400).json({ error: 'Password and verification token are required' });

    const user = await User.findById(req.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (!user.twoFactorEnabled) return res.status(400).json({ error: '2FA is not enabled' });

    // Verify password
    const bcrypt = require('bcryptjs');
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ error: 'Invalid password' });

    // Verify 2FA token
    const verified = speakeasy.totp.verify({
      secret: user.twoFactorSecret!,
      encoding: 'base32',
      token,
      window: 2,
    });

    if (!verified) {
      return res.status(400).json({ error: 'Invalid verification code' });
    }

    user.twoFactorSecret = undefined;
    user.twoFactorEnabled = false;
    await user.save();

    res.json({ success: true, message: '2FA disabled successfully' });
  } catch (error) {
    console.error('2FA disable error:', error);
    res.status(500).json({ error: 'Failed to disable 2FA' });
  }
}

// GET /api/auth/2fa/status — Get 2FA status for current user
export async function getTwoFactorStatus(req: AuthRequest, res: Response) {
  try {
    const user = await User.findById(req.userId).select('twoFactorEnabled');
    if (!user) return res.status(404).json({ error: 'User not found' });

    res.json({ enabled: user.twoFactorEnabled });
  } catch (error) {
    console.error('2FA status error:', error);
    res.status(500).json({ error: 'Failed to get 2FA status' });
  }
}
