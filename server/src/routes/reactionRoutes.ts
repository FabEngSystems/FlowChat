import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { getReactions, addReaction, removeReaction } from '../controllers/reactionController';

const router = Router();
router.use(authenticate);

router.get('/:messageId', getReactions);
router.post('/:messageId', addReaction);
router.delete('/:reactionId', removeReaction);

export default router;
