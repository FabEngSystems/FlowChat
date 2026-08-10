import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import {
  getDashboardStats,
  getMessagesOverTime,
  getTopChannels,
  getUserActivity,
  getHourlyActivity,
} from '../controllers/analyticsController';

const router = Router();
router.use(authenticate);

router.get('/stats', getDashboardStats);
router.get('/messages-over-time', getMessagesOverTime);
router.get('/top-channels', getTopChannels);
router.get('/user-activity', getUserActivity);
router.get('/hourly-activity', getHourlyActivity);

export default router;
