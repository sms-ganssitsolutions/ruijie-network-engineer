import { rateLimit } from 'express-rate-limit';
import type { RequestHandler } from 'express';

export interface RateLimitOptions {
  /** Window length in milliseconds. Default: 15 minutes. */
  windowMs?: number;
  /** Max requests per client per window across /api. Default: 300. */
  apiMax?: number;
  /** Max FAILED login attempts per client per window. Default: 10. */
  loginMax?: number;
}

const FIFTEEN_MINUTES = 15 * 60 * 1000;

function envInt(name: string, fallback: number): number {
  const parsed = Number.parseInt(process.env[name] ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

/** Resolve limits from explicit options, then RATE_LIMIT_* env vars, then defaults. */
function resolve(options: RateLimitOptions) {
  return {
    windowMs: options.windowMs ?? envInt('RATE_LIMIT_WINDOW_MS', FIFTEEN_MINUTES),
    apiMax: options.apiMax ?? envInt('RATE_LIMIT_API_MAX', 300),
    loginMax: options.loginMax ?? envInt('RATE_LIMIT_LOGIN_MAX', 10),
  };
}

/** General limiter for every /api route. Health checks are exempt so probes never get throttled. */
export function createApiLimiter(options: RateLimitOptions = {}): RequestHandler {
  const { windowMs, apiMax } = resolve(options);
  return rateLimit({
    windowMs,
    limit: apiMax,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: (req) => req.path === '/v1/health',
    message: { error: 'Too many requests, please try again later.' },
  });
}

/**
 * Stricter limiter for the login endpoint to slow password guessing.
 * Only failed attempts (non-2xx) count, so normal sign-ins never lock anyone out.
 */
export function createLoginLimiter(options: RateLimitOptions = {}): RequestHandler {
  const { windowMs, loginMax } = resolve(options);
  return rateLimit({
    windowMs,
    limit: loginMax,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    message: { error: 'Too many failed login attempts, please try again later.' },
  });
}
