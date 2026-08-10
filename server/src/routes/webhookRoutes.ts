import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { createWebhook, getWebhooks, updateWebhook, deleteWebhook, receiveWebhook } from '../controllers/webhookController';

const router = Router();

// Public receiver endpoint (called by GitHub/Jira/Notion — no JWT)
router.post('/receive/:id', receiveWebhook);

// Protected CRUD routes
router.use(authenticate);
router.get('/', getWebhooks);
router.post('/', createWebhook);
router.put('/:id', updateWebhook);
router.delete('/:id', deleteWebhook);

export default router;
