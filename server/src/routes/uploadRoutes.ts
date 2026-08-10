import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { upload, uploadFile } from '../controllers/uploadController';

const router = Router();
router.use(authenticate);

router.post('/', upload.single('file'), uploadFile);

export default router;
