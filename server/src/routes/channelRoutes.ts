import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { createChannel, createDMChannel, getChannels, getChannelById } from '../controllers/channelController';

const router = Router();
router.use(authenticate);

router.post('/', createChannel);
router.post('/dm', createDMChannel);
router.get('/', getChannels);
router.get('/:id', getChannelById);

export default router;
