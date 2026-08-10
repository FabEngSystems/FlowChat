import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { getMessages, sendMessage, updateMessage, deleteMessage } from '../controllers/messageController';

const router = Router();
router.use(authenticate);

router.get('/:channelId', getMessages);
router.post('/:channelId', sendMessage);
router.put('/:id', updateMessage);
router.delete('/:id', deleteMessage);

export default router;
