import bcrypt from 'bcrypt';

// ============================================================================
// Configuration
// ============================================================================

const SALT_ROUNDS = 12; // Industry standard, balances security and performance

// ============================================================================
// Password Hashing
// ============================================================================

/**
 * Hash a plaintext password using bcrypt.
 * Returns a secure hash that can be stored in the database.
 */
export async function hashPassword(plaintext: string): Promise<string> {
  return bcrypt.hash(plaintext, SALT_ROUNDS);
}

/**
 * Compare a plaintext password against a bcrypt hash.
 * Returns true if they match, false otherwise.
 */
export async function comparePassword(
  plaintext: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(plaintext, hash);
}
