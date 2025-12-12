import * as authRepository from '../repositories/auth.repository.js';
import { hashPassword, comparePassword } from '../utils/password.js';
import {
  generateAccessToken,
  generateRefreshToken,
  getRefreshTokenExpiry,
} from '../utils/jwt.js';
import {
  registerSchema,
  loginSchema,
  InvalidCredentialsError,
  UserAlreadyExistsError,
  TokenExpiredError,
  InvalidTokenError,
  type RegisterInput,
  type LoginInput,
  type AuthResponse,
  type User,
} from '../models/auth.model.js';

// ============================================================================
// Auth Service
// ============================================================================

/**
 * Register a new user.
 * Returns access token, refresh token, and user data.
 */
export async function register(
  input: RegisterInput
): Promise<{ authResponse: AuthResponse; refreshToken: string }> {
  // Validate input
  const validated = registerSchema.parse(input);

  // Check if user already exists
  const exists = await authRepository.userExistsByEmail(validated.email);
  if (exists) {
    throw new UserAlreadyExistsError(validated.email);
  }

  // Hash password
  const passwordHash = await hashPassword(validated.password);

  // Create user
  const user = await authRepository.createUser(validated.email, passwordHash);

  // Generate tokens
  const accessToken = generateAccessToken(user.id);
  const refreshToken = generateRefreshToken();
  const expiresAt = getRefreshTokenExpiry();

  // Store refresh token in database
  await authRepository.createRefreshToken(user.id, refreshToken, expiresAt);

  return {
    authResponse: {
      accessToken,
      user,
    },
    refreshToken,
  };
}

/**
 * Login a user with email and password.
 * Returns access token, refresh token, and user data.
 */
export async function login(
  input: LoginInput
): Promise<{ authResponse: AuthResponse; refreshToken: string }> {
  // Validate input
  const validated = loginSchema.parse(input);

  // Find user by email
  const userWithPassword = await authRepository.findUserByEmail(validated.email);
  if (!userWithPassword) {
    throw new InvalidCredentialsError();
  }

  // Verify password
  const isValidPassword = await comparePassword(
    validated.password,
    userWithPassword.passwordHash
  );
  if (!isValidPassword) {
    throw new InvalidCredentialsError();
  }

  // Generate tokens
  const accessToken = generateAccessToken(userWithPassword.id);
  const refreshToken = generateRefreshToken();
  const expiresAt = getRefreshTokenExpiry();

  // Store refresh token in database
  await authRepository.createRefreshToken(
    userWithPassword.id,
    refreshToken,
    expiresAt
  );

  // Return user without password hash
  const user: User = {
    id: userWithPassword.id,
    email: userWithPassword.email,
    createdAt: userWithPassword.createdAt,
    updatedAt: userWithPassword.updatedAt,
  };

  return {
    authResponse: {
      accessToken,
      user,
    },
    refreshToken,
  };
}

/**
 * Refresh access token using a valid refresh token.
 * Returns new access token and new refresh token.
 */
export async function refresh(
  token: string
): Promise<{ authResponse: AuthResponse; refreshToken: string }> {
  if (!token) {
    throw new InvalidTokenError();
  }

  // Find refresh token in database
  const storedToken = await authRepository.findRefreshToken(token);
  if (!storedToken) {
    throw new InvalidTokenError();
  }

  // Check if token is expired
  if (new Date() > storedToken.expiresAt) {
    // Delete expired token
    await authRepository.deleteRefreshToken(token);
    throw new TokenExpiredError();
  }

  // Get user
  const user = await authRepository.findUserById(storedToken.userId);
  if (!user) {
    throw new InvalidTokenError();
  }

  // Delete old refresh token
  await authRepository.deleteRefreshToken(token);

  // Generate new tokens
  const accessToken = generateAccessToken(user.id);
  const newRefreshToken = generateRefreshToken();
  const expiresAt = getRefreshTokenExpiry();

  // Store new refresh token
  await authRepository.createRefreshToken(user.id, newRefreshToken, expiresAt);

  return {
    authResponse: {
      accessToken,
      user,
    },
    refreshToken: newRefreshToken,
  };
}

/**
 * Logout by deleting the refresh token.
 */
export async function logout(token: string): Promise<void> {
  if (token) {
    await authRepository.deleteRefreshToken(token);
  }
}

/**
 * Get user by ID.
 */
export async function getUserById(id: string): Promise<User | null> {
  return authRepository.findUserById(id);
}
