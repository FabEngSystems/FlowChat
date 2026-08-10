import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import {
  subscribe,
  unsubscribe,
  unsubscribeAll,
  getSubscriptions,
  getVapidPublicKey,
} from '../controllers/pushController';

const router = Router();

// VAPID public key (no auth needed)
router.get('/vapid-public-key', getVapidPublicKey);

// Protected routes
router.use(authenticate);

router.post('/subscribe', subscribe);
router.post('/unsubscribe', unsubscribe);
router.post('/unsubscribe-all', unsubscribeAll);
router.get('/subscriptions', getSubscriptions);

export default router;
