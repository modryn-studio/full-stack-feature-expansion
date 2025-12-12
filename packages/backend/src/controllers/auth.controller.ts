import type { Request, Response, NextFunction } from 'express';
import * as authService from '../services/auth.service.js';
import type { RegisterInput, LoginInput } from '../models/auth.model.js';

// ============================================================================
// Configuration
// ============================================================================

const REFRESH_TOKEN_COOKIE_NAME = 'refreshToken';
const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000; // 7 days in milliseconds

/**
 * Get cookie options based on environment.
 */
function getCookieOptions() {
  const isProduction = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProduction, // HTTPS only in production
    sameSite: isProduction ? ('strict' as const) : ('lax' as const),
    maxAge: COOKIE_MAX_AGE,
    path: '/',
  };
}

// ============================================================================
// Auth Controller
// ============================================================================

/**
 * POST /auth/register
 * Register a new user account.
 */
export async function register(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const input: RegisterInput = req.body;
    const { authResponse, refreshToken } = await authService.register(input);

    // Set refresh token as httpOnly cookie
    res.cookie(REFRESH_TOKEN_COOKIE_NAME, refreshToken, getCookieOptions());

    res.status(201).json(authResponse);
  } catch (error) {
    next(error);
  }
}

/**
 * POST /auth/login
 * Login with email and password.
 */
export async function login(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const input: LoginInput = req.body;
    const { authResponse, refreshToken } = await authService.login(input);

    // Set refresh token as httpOnly cookie
    res.cookie(REFRESH_TOKEN_COOKIE_NAME, refreshToken, getCookieOptions());

    res.status(200).json(authResponse);
  } catch (error) {
    next(error);
  }
}

/**
 * POST /auth/refresh
 * Refresh access token using refresh token from cookie.
 */
export async function refresh(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = req.cookies[REFRESH_TOKEN_COOKIE_NAME];
    const { authResponse, refreshToken } = await authService.refresh(token);

    // Set new refresh token as httpOnly cookie
    res.cookie(REFRESH_TOKEN_COOKIE_NAME, refreshToken, getCookieOptions());

    res.status(200).json(authResponse);
  } catch (error) {
    next(error);
  }
}

/**
 * POST /auth/logout
 * Logout by clearing refresh token.
 */
export async function logout(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = req.cookies[REFRESH_TOKEN_COOKIE_NAME];
    await authService.logout(token);

    // Clear the cookie
    res.clearCookie(REFRESH_TOKEN_COOKIE_NAME, {
      httpOnly: true,
      path: '/',
    });

    res.status(200).json({ message: 'Logged out successfully' });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /auth/me
 * Get current user info (requires authentication).
 */
export async function me(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // userId is set by auth middleware
    const userId = (req as Request & { userId: string }).userId;
    const user = await authService.getUserById(userId);

    if (!user) {
      res.status(404).json({ error: { message: 'User not found' } });
      return;
    }

    res.status(200).json(user);
  } catch (error) {
    next(error);
  }
}
