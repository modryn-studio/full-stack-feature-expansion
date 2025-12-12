import { z } from 'zod';

// ============================================================================
// Zod Schemas
// ============================================================================

export const registerSchema = z.object({
  email: z
    .string()
    .email('Invalid email format')
    .max(255, 'Email must be less than 255 characters'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters'),
});

export const loginSchema = z.object({
  email: z
    .string()
    .email('Invalid email format'),
  password: z
    .string()
    .min(1, 'Password is required'),
});

// ============================================================================
// TypeScript Types (derived from schemas)
// ============================================================================

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

// User type (matches Prisma model, excludes passwordHash for safety)
export type User = {
  id: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
};

// User with password hash (internal use only)
export type UserWithPassword = User & {
  passwordHash: string;
};

// Auth response returned to client
export type AuthResponse = {
  accessToken: string;
  user: User;
};

// Token payload for JWT
export type TokenPayload = {
  userId: string;
  iat?: number;
  exp?: number;
};

// Refresh token entity
export type RefreshToken = {
  id: string;
  token: string;
  userId: string;
  expiresAt: Date;
  createdAt: Date;
};

// ============================================================================
// Custom Error Classes
// ============================================================================

export class InvalidCredentialsError extends Error {
  constructor() {
    super('Invalid email or password');
    this.name = 'InvalidCredentialsError';
  }
}

export class UserAlreadyExistsError extends Error {
  constructor(email: string) {
    super(`User with email '${email}' already exists`);
    this.name = 'UserAlreadyExistsError';
  }
}

export class TokenExpiredError extends Error {
  constructor() {
    super('Token has expired');
    this.name = 'TokenExpiredError';
  }
}

export class InvalidTokenError extends Error {
  constructor() {
    super('Invalid or missing token');
    this.name = 'InvalidTokenError';
  }
}
