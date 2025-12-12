import { Router, type Router as RouterType } from 'express';
import * as authController from '../controllers/auth.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';
import { authRateLimiter } from '../middleware/rate-limit.js';

const router: RouterType = Router();

// Apply rate limiting to all auth routes
router.use(authRateLimiter);

// Public routes
router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);

// Protected routes
router.get('/me', authenticateToken, authController.me);

export default router;
