import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { createPost, getUserPosts, getFeed, deletePost, likePost, addComment } from '../controllers/postController';

const router = Router();
router.use(authenticate);

router.get('/feed', getFeed);
router.get('/user/:userId', getUserPosts);
router.post('/', createPost);
router.delete('/:id', deletePost);
router.post('/:id/like', likePost);
router.post('/:id/comment', addComment);

export default router;
