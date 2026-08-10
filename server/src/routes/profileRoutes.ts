import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { getProfile, updateProfile, searchUsers } from '../controllers/profileController';

const router = Router();
router.use(authenticate);

router.get('/search', searchUsers);
router.get('/:userId', getProfile);
router.put('/me', updateProfile);

export default router;
