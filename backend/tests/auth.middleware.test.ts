import { describe, it, expect, vi, beforeAll } from 'vitest';
import type { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { requireAuth, requireRole } from '../src/middleware/auth.middleware.js';

beforeAll(() => {
  process.env.JWT_SECRET = 'test-secret-middleware';
});

function mockRes() {
  const res: Partial<Response> & { statusCode?: number; body?: unknown } = {};
  res.status = vi.fn().mockImplementation((code: number) => {
    res.statusCode = code;
    return res as Response;
  });
  res.json = vi.fn().mockImplementation((body: unknown) => {
    res.body = body;
    return res as Response;
  });
  return res as Response & { statusCode?: number; body?: any };
}

describe('requireAuth', () => {
  it('rejects a request with no Authorization header (401)', () => {
    const req = { headers: {} } as Request;
    const res = mockRes();
    const next = vi.fn();

    requireAuth(req, res, next);

    expect(res.statusCode).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('rejects an invalid token (401)', () => {
    const req = { headers: { authorization: 'Bearer not-a-real-token' } } as Request;
    const res = mockRes();
    const next = vi.fn();

    requireAuth(req, res, next);

    expect(res.statusCode).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('accepts a valid token and populates req.user', () => {
    const token = jwt.sign(
      { sub: 7, username: 'alice', role: 'engineer' },
      process.env.JWT_SECRET as string
    );
    const req = { headers: { authorization: `Bearer ${token}` } } as Request;
    const res = mockRes();
    const next = vi.fn();

    requireAuth(req, res, next);

    expect(next).toHaveBeenCalledOnce();
    expect(req.user).toMatchObject({ id: 7, username: 'alice', role: 'engineer' });
  });
});

describe('requireRole', () => {
  it('allows a user whose role is permitted', () => {
    const req = { user: { id: 1, username: 'a', role: 'admin' } } as Request;
    const res = mockRes();
    const next = vi.fn();

    requireRole('admin', 'engineer')(req, res, next);

    expect(next).toHaveBeenCalledOnce();
  });

  it('forbids a user whose role is not permitted (403)', () => {
    const req = { user: { id: 2, username: 'b', role: 'store_manager' } } as Request;
    const res = mockRes();
    const next = vi.fn();

    requireRole('admin', 'engineer')(req, res, next);

    expect(res.statusCode).toBe(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('401s when no user is attached', () => {
    const req = { headers: {} } as Request;
    const res = mockRes();
    const next = vi.fn();

    requireRole('admin')(req, res, next);

    expect(res.statusCode).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });
});
