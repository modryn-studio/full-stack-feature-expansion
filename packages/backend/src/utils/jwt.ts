import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import type { TokenPayload } from '../models/auth.model.js';

// ============================================================================
// Configuration
// ============================================================================

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';
const ACCESS_TOKEN_EXPIRY = '15m'; // 15 minutes
const REFRESH_TOKEN_EXPIRY_DAYS = 7;

// ============================================================================
// Token Generation
// ============================================================================

/**
 * Generate a JWT access token for a user.
 * Token expires in 15 minutes.
 */
export function generateAccessToken(userId: string): string {
  const payload: TokenPayload = { userId };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: ACCESS_TOKEN_EXPIRY });
}

/**
 * Generate a random refresh token.
 * This is stored in the database and sent as an httpOnly cookie.
 */
export function generateRefreshToken(): string {
  return crypto.randomUUID();
}

/**
 * Calculate refresh token expiration date.
 */
export function getRefreshTokenExpiry(): Date {
  const expiry = new Date();
  expiry.setDate(expiry.getDate() + REFRESH_TOKEN_EXPIRY_DAYS);
  return expiry;
}

// ============================================================================
// Token Verification
// ============================================================================

/**
 * Verify and decode a JWT access token.
 * Returns the payload if valid, null if invalid or expired.
 */
export function verifyAccessToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as TokenPayload;
    return decoded;
  } catch {
    return null;
  }
}

/**
 * Check if JWT secret is properly configured.
 * Should be called on server startup.
 */
export function validateJwtConfig(): void {
  if (!process.env.JWT_SECRET) {
    console.warn(
      '⚠️  WARNING: JWT_SECRET not set in environment variables. Using insecure default.'
    );
    console.warn('   Set JWT_SECRET in production!');
  }
}
