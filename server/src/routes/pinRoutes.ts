import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { pinMessage, unpinMessage, getPinnedMessages } from '../controllers/pinController';

const router = Router();
router.use(authenticate);

router.get('/:channelId', getPinnedMessages);
router.post('/:channelId/:messageId', pinMessage);
router.delete('/:channelId/:messageId', unpinMessage);

export default router;
