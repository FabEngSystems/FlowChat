import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { searchMessages, searchFiles, searchChannels } from '../controllers/searchController';

const router = Router();
router.use(authenticate);

router.get('/messages', searchMessages);
router.get('/files', searchFiles);
router.get('/channels', searchChannels);

export default router;
