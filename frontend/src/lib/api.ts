// Lightweight API client: stores the JWT and attaches it to every request.
const TOKEN_KEY = 'ruijie.token';
const USER_KEY = 'ruijie.user';

export type Role = 'admin' | 'engineer' | 'store_manager';
export interface AuthUser {
  id: number;
  username: string;
  role: Role;
  full_name?: string | null;
  email?: string | null;
  branch_id?: number | null;
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): AuthUser | null {
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

function setSession(token: string, user: AuthUser): void {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

/**
 * fetch() wrapper that adds the bearer token. On a 401 it clears the session
 * and emits `auth:logout` so the app can return to the login screen.
 */
export async function apiFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const token = getToken();
  const headers = new Headers(init.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const res = await fetch(input, { ...init, headers });
  if (res.status === 401) {
    clearSession();
    window.dispatchEvent(new Event('auth:logout'));
  }
  return res;
}

/** Exchange credentials for a JWT and persist the session. Throws on failure. */
export async function login(username: string, password: string): Promise<AuthUser> {
  const res = await fetch('/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || 'Login failed');
  }
  const data = (await res.json()) as { token: string; user: AuthUser };
  setSession(data.token, data.user);
  return data.user;
}

export function logout(): void {
  clearSession();
}
