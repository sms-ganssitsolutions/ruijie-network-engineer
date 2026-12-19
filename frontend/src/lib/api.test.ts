import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import {
  apiFetch,
  login,
  logout,
  getToken,
  getStoredUser,
  clearSession,
  type AuthUser,
} from './api';

const USER: AuthUser = { id: 1, username: 'admin', role: 'admin' };

function mockFetchOnce(status: number, body: unknown) {
  return vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response);
}

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

afterEach(() => {
  clearSession();
});

describe('login', () => {
  it('stores the token + user and returns the user on success', async () => {
    vi.stubGlobal('fetch', mockFetchOnce(200, { token: 'jwt-123', user: USER }));

    const user = await login('admin', 'admin123');

    expect(user).toEqual(USER);
    expect(getToken()).toBe('jwt-123');
    expect(getStoredUser()).toEqual(USER);
  });

  it('throws with the server error and stores nothing on failure', async () => {
    vi.stubGlobal('fetch', mockFetchOnce(401, { error: 'Invalid username or password' }));

    await expect(login('admin', 'wrong')).rejects.toThrow('Invalid username or password');
    expect(getToken()).toBeNull();
  });
});

describe('apiFetch', () => {
  it('attaches the bearer token when one is stored', async () => {
    vi.stubGlobal('fetch', mockFetchOnce(200, { token: 'jwt-abc', user: USER }));
    await login('admin', 'admin123');

    const spy = mockFetchOnce(200, []);
    vi.stubGlobal('fetch', spy);

    await apiFetch('/api/v1/branches');

    const [, init] = spy.mock.calls[0];
    const headers = new Headers(init.headers);
    expect(headers.get('Authorization')).toBe('Bearer jwt-abc');
  });

  it('sends no Authorization header when there is no token', async () => {
    const spy = mockFetchOnce(200, []);
    vi.stubGlobal('fetch', spy);

    await apiFetch('/api/v1/branches');

    const [, init] = spy.mock.calls[0];
    const headers = new Headers(init.headers);
    expect(headers.get('Authorization')).toBeNull();
  });

  it('clears the session and emits auth:logout on a 401', async () => {
    vi.stubGlobal('fetch', mockFetchOnce(200, { token: 'jwt-xyz', user: USER }));
    await login('admin', 'admin123');
    expect(getToken()).toBe('jwt-xyz');

    const onLogout = vi.fn();
    window.addEventListener('auth:logout', onLogout);

    vi.stubGlobal('fetch', mockFetchOnce(401, { error: 'Invalid or expired token' }));
    const res = await apiFetch('/api/v1/branches');

    expect(res.status).toBe(401);
    expect(getToken()).toBeNull();
    expect(onLogout).toHaveBeenCalledOnce();
    window.removeEventListener('auth:logout', onLogout);
  });
});

describe('logout', () => {
  it('clears the stored session', async () => {
    vi.stubGlobal('fetch', mockFetchOnce(200, { token: 't', user: USER }));
    await login('admin', 'admin123');
    expect(getToken()).toBe('t');

    logout();

    expect(getToken()).toBeNull();
    expect(getStoredUser()).toBeNull();
  });
});
