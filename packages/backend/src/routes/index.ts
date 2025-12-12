import { Router, type Router as RouterType } from 'express';
import { issueController } from '../controllers/issue.controller.js';
import authRoutes from './auth.routes.js';
import { authenticateToken } from '../middleware/auth.middleware.js';

const router: RouterType = Router();

// Auth routes (public)
router.use('/auth', authRoutes);

// Issue routes (protected - require authentication)
router.post('/issues', authenticateToken, issueController.create);
router.get('/issues', authenticateToken, issueController.list);
router.get('/issues/:id', authenticateToken, issueController.getById);
router.patch('/issues/:id', authenticateToken, issueController.update);
router.delete('/issues/:id', authenticateToken, issueController.delete);

// Health check
router.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

export default router;
