import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getDb } from '../config/database.js';
import type { AuthRole, AuthUser } from '../types/express.js';

const TOKEN_TTL = process.env.JWT_EXPIRES_IN || '8h';

/**
 * Resolve the JWT signing secret. In production a real secret is mandatory —
 * we refuse to start/sign with a weak default so tokens can't be forged. In
 * development we fall back to a fixed dev-only secret with a loud warning.
 */
export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (secret && secret.length > 0 && secret !== 'change-this-to-a-strong-secret-in-production') {
    return secret;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'JWT_SECRET is not set to a strong value. Set a unique JWT_SECRET before starting in production.'
    );
  }
  console.warn(
    '⚠️  JWT_SECRET is unset or default — using an insecure development secret. Do NOT use this in production.'
  );
  return 'dev-insecure-secret-do-not-use-in-production';
}

interface UserRow {
  id: number;
  username: string;
  password_hash: string;
  role: AuthRole;
  full_name: string | null;
  email: string | null;
  branch_id: number | null;
  is_active: number;
}

export interface LoginResult {
  token: string;
  user: AuthUser & { full_name: string | null; email: string | null };
}

/**
 * Verify credentials and issue a signed JWT. Returns null on any failure
 * (unknown user, inactive user, bad password) — callers must not reveal which.
 */
export function login(username: string, password: string): LoginResult | null {
  const db = getDb();
  const row = db
    .prepare('SELECT * FROM users WHERE username = ?')
    .get(username) as UserRow | undefined;

  if (!row || row.is_active !== 1) return null;
  if (!bcrypt.compareSync(password, row.password_hash)) return null;

  const user: AuthUser = {
    id: row.id,
    username: row.username,
    role: row.role,
    branch_id: row.branch_id,
  };

  const token = jwt.sign(
    { sub: row.id, username: row.username, role: row.role, branch_id: row.branch_id },
    getJwtSecret(),
    { expiresIn: TOKEN_TTL } as jwt.SignOptions
  );

  return { token, user: { ...user, full_name: row.full_name, email: row.email } };
}

/** Verify a bearer token and return the embedded user, or null if invalid/expired. */
export function verifyToken(token: string): AuthUser | null {
  try {
    const payload = jwt.verify(token, getJwtSecret()) as unknown as {
      sub: number;
      username: string;
      role: AuthRole;
      branch_id?: number | null;
    };
    return {
      id: payload.sub,
      username: payload.username,
      role: payload.role,
      branch_id: payload.branch_id ?? null,
    };
  } catch {
    return null;
  }
}
