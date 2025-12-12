import rateLimit from 'express-rate-limit';

// ============================================================================
// Configuration
// ============================================================================

const isDevelopment = process.env.NODE_ENV !== 'production';

// ============================================================================
// Rate Limiters
// ============================================================================

/**
 * Rate limiter for authentication endpoints.
 * Prevents brute force attacks on login/register.
 * Development: 100 requests per 15 minutes (relaxed for testing)
 * Production: 10 requests per 15 minutes per IP
 */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: isDevelopment ? 100 : 10, // More permissive in dev
  message: {
    error: {
      message: 'Too many requests, please try again later',
      type: 'RATE_LIMIT_EXCEEDED',
    },
  },
  standardHeaders: true, // Return rate limit info in headers
  legacyHeaders: false, // Disable X-RateLimit-* headers
  skip: () => isDevelopment && process.env.SKIP_RATE_LIMIT === 'true',
});

/**
 * General API rate limiter.
 * More permissive than auth limiter.
 * 100 requests per minute per IP.
 */
export const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100, // 100 requests per window
  message: {
    error: {
      message: 'Too many requests, please try again later',
      type: 'RATE_LIMIT_EXCEEDED',
    },
  },
  standardHeaders: true,
  legacyHeaders: false,
});
