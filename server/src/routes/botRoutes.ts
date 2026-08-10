import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { createBot, getBots, updateBot, deleteBot, triggerBotCheck } from '../controllers/botController';

const router = Router();
router.use(authenticate);

router.get('/', getBots);
router.post('/', createBot);
router.put('/:id', updateBot);
router.delete('/:id', deleteBot);

// Bot trigger engine
router.post('/trigger', triggerBotCheck);

export default router;
