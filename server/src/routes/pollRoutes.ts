import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { createPoll, getPolls, votePoll, closePoll } from '../controllers/pollController';

const router = Router();
router.use(authenticate);

router.get('/:channelId', getPolls);
router.post('/', createPoll);
router.post('/:pollId/vote', votePoll);
router.post('/:pollId/close', closePoll);

export default router;
