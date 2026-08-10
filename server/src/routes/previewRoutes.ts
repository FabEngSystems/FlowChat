import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { getLinkPreview } from '../controllers/previewController';

const router = Router();
router.post('/', authenticate, getLinkPreview);

export default router;