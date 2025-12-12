import type { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt.js';
import { InvalidTokenError } from '../models/auth.model.js';

// ============================================================================
// Extended Request Type
// ============================================================================

export interface AuthenticatedRequest extends Request {
  userId: string;
}

// ============================================================================
// Auth Middleware
// ============================================================================

/**
 * Middleware to authenticate requests using JWT access token.
 * Expects token in Authorization header as "Bearer <token>".
 * Attaches userId to request object on success.
 */
export function authenticateToken(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  try {
    // Extract token from Authorization header
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ')
      ? authHeader.slice(7)
      : null;

    if (!token) {
      res.status(401).json({
        error: {
          message: 'Authentication required',
          type: 'UNAUTHORIZED',
        },
      });
      return;
    }

    // Verify token
    const payload = verifyAccessToken(token);
    if (!payload) {
      res.status(401).json({
        error: {
          message: 'Invalid or expired token',
          type: 'UNAUTHORIZED',
        },
      });
      return;
    }

    // Attach userId to request
    (req as AuthenticatedRequest).userId = payload.userId;
    next();
  } catch (error) {
    if (error instanceof InvalidTokenError) {
      res.status(401).json({
        error: {
          message: error.message,
          type: 'UNAUTHORIZED',
        },
      });
      return;
    }
    next(error);
  }
}

/**
 * Optional authentication middleware.
 * Does not require authentication, but attaches userId if token is valid.
 */
export function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ')
      ? authHeader.slice(7)
      : null;

    if (token) {
      const payload = verifyAccessToken(token);
      if (payload) {
        (req as AuthenticatedRequest).userId = payload.userId;
      }
    }

    next();
  } catch {
    // Ignore errors - authentication is optional
    next();
  }
}
