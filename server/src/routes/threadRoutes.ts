import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { createThread, getThreadReplies, addReply, deleteReply } from '../controllers/threadController';

const router = Router();
router.use(authenticate);

router.post('/', createThread);
router.get('/:threadId/replies', getThreadReplies);
router.post('/:threadId/replies', addReply);
router.delete('/replies/:replyId', deleteReply);

export default router;
