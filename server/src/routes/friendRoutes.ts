import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { addFriend, removeFriend, getFriends } from '../controllers/friendController';

const router = Router();
router.use(authenticate);

router.get('/:userId', getFriends);
router.post('/:userId/add', addFriend);
router.post('/:userId/remove', removeFriend);

export default router;
