import { PrismaClient } from '@prisma/client';
import type { User, UserWithPassword, RefreshToken } from '../models/auth.model.js';

const prisma = new PrismaClient();

// ============================================================================
// User Operations
// ============================================================================

/**
 * Create a new user with email and password hash.
 */
export async function createUser(
  email: string,
  passwordHash: string
): Promise<User> {
  const user = await prisma.user.create({
    data: {
      email,
      passwordHash,
    },
    select: {
      id: true,
      email: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  return user;
}

/**
 * Find a user by email address.
 * Includes password hash for authentication.
 */
export async function findUserByEmail(
  email: string
): Promise<UserWithPassword | null> {
  return prisma.user.findUnique({
    where: { email },
  });
}

/**
 * Find a user by ID.
 * Excludes password hash for safety.
 */
export async function findUserById(id: string): Promise<User | null> {
  return prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

/**
 * Check if a user exists by email.
 */
export async function userExistsByEmail(email: string): Promise<boolean> {
  const count = await prisma.user.count({
    where: { email },
  });
  return count > 0;
}

// ============================================================================
// Refresh Token Operations
// ============================================================================

/**
 * Create a new refresh token for a user.
 */
export async function createRefreshToken(
  userId: string,
  token: string,
  expiresAt: Date
): Promise<RefreshToken> {
  return prisma.refreshToken.create({
    data: {
      userId,
      token,
      expiresAt,
    },
  });
}

/**
 * Find a refresh token by its token value.
 */
export async function findRefreshToken(
  token: string
): Promise<RefreshToken | null> {
  return prisma.refreshToken.findUnique({
    where: { token },
  });
}

/**
 * Delete a refresh token (logout).
 */
export async function deleteRefreshToken(token: string): Promise<void> {
  await prisma.refreshToken.delete({
    where: { token },
  }).catch(() => {
    // Token may not exist, ignore error
  });
}

/**
 * Delete all refresh tokens for a user (logout from all devices).
 */
export async function deleteAllUserRefreshTokens(userId: string): Promise<void> {
  await prisma.refreshToken.deleteMany({
    where: { userId },
  });
}

/**
 * Delete expired refresh tokens (cleanup job).
 */
export async function deleteExpiredRefreshTokens(): Promise<number> {
  const result = await prisma.refreshToken.deleteMany({
    where: {
      expiresAt: {
        lt: new Date(),
      },
    },
  });
  return result.count;
}
