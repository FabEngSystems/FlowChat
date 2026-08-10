import { Router } from 'express';
import { register, login, getMe, searchUsers, forgotPassword, resetPassword } from '../controllers/authController';
import { authenticate } from '../middleware/auth';
import { authLimiter, forgotPasswordLimiter } from '../middleware/rateLimiter';
import {
  generateSecret,
  enableTwoFactor,
  verifyTwoFactor,
  disableTwoFactor,
  getTwoFactorStatus,
} from '../controllers/twoFactorController';

const router = Router();
router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.get('/me', authenticate, getMe);
router.get('/users/search', authenticate, searchUsers);
router.post('/forgot-password', forgotPasswordLimiter, forgotPassword);
router.post('/reset-password', resetPassword);

// 2FA routes
router.post('/2fa/generate', authenticate, generateSecret);
router.post('/2fa/enable', authenticate, enableTwoFactor);
router.post('/2fa/verify', verifyTwoFactor);
router.post('/2fa/disable', authenticate, disableTwoFactor);
router.get('/2fa/status', authenticate, getTwoFactorStatus);

export default router;
