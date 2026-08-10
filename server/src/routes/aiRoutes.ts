import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { aiChat, aiChatSimple } from '../controllers/aiController';

const router = Router();
router.use(authenticate);

router.post('/chat', aiChat);
router.post('/simple', aiChatSimple);

export default router;
