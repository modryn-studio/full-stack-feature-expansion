import type { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { IssueNotFoundError } from '../services/issue.service.js';
import {
  InvalidCredentialsError,
  UserAlreadyExistsError,
  TokenExpiredError,
  InvalidTokenError,
} from '../models/auth.model.js';

// Custom error classes
export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}

// Error response shape
interface ErrorResponse {
  error: {
    message: string;
    type: string;
  };
}

/**
 * Global error handler middleware
 * Converts errors to appropriate HTTP responses
 */
export function errorHandler(
  err: Error,
  _req: Request,
  res: Response<ErrorResponse>,
  _next: NextFunction
) {
  // Log error for debugging (in production, use a proper logger)
  console.error(`[ERROR] ${err.name}: ${err.message}`);

  // Zod validation errors -> 400 Bad Request
  if (err instanceof ZodError) {
    const message = err.errors[0]?.message || 'Validation failed';
    return res.status(400).json({
      error: {
        message,
        type: 'VALIDATION_ERROR',
      },
    });
  }

  // Validation errors -> 400 Bad Request
  if (err instanceof ValidationError) {
    return res.status(400).json({
      error: {
        message: err.message,
        type: 'VALIDATION_ERROR',
      },
    });
  }

  // Auth errors -> 401 Unauthorized
  if (err instanceof InvalidCredentialsError) {
    return res.status(401).json({
      error: {
        message: err.message,
        type: 'INVALID_CREDENTIALS',
      },
    });
  }

  if (err instanceof TokenExpiredError || err instanceof InvalidTokenError) {
    return res.status(401).json({
      error: {
        message: err.message,
        type: 'UNAUTHORIZED',
      },
    });
  }

  // User already exists -> 409 Conflict
  if (err instanceof UserAlreadyExistsError) {
    return res.status(409).json({
      error: {
        message: err.message,
        type: 'USER_EXISTS',
      },
    });
  }

  // Not found errors -> 404 Not Found
  if (err instanceof IssueNotFoundError || err instanceof NotFoundError) {
    return res.status(404).json({
      error: {
        message: err.message,
        type: 'NOT_FOUND',
      },
    });
  }

  // Prisma known errors
  if (err.name === 'PrismaClientKnownRequestError') {
    return res.status(400).json({
      error: {
        message: 'Database operation failed',
        type: 'DATABASE_ERROR',
      },
    });
  }

  // Default -> 500 Internal Server Error
  return res.status(500).json({
    error: {
      message: 'An unexpected error occurred',
      type: 'INTERNAL_ERROR',
    },
  });
}

/**
 * Request logger middleware
 */
export function requestLogger(req: Request, res: Response, next: NextFunction) {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[${req.method}] ${req.path} - ${res.statusCode} (${duration}ms)`);
  });
  
  next();
}
