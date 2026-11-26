const TOKEN_KEY = 'bloom:token';
const USER_KEY = 'bloom:user';

export interface User { id: string; name: string; email: string; createdAt?: string }
export interface Health { ok: boolean; db: boolean; dbLatencyMs: number | null; dbConfigured: boolean; uptimeSec: number; time: string }
export interface ServerConfig { db: boolean; signupCode: boolean }

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

const safeGet = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const safeSet = (k: string, v: string | null) => {
  try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* ignore */ }
};

export const getToken = () => safeGet(TOKEN_KEY) || '';
export const getCachedUser = (): User | null => { try { return JSON.parse(safeGet(USER_KEY) || 'null'); } catch { return null; } };
export function saveSession(token: string, user: User) { safeSet(TOKEN_KEY, token); safeSet(USER_KEY, JSON.stringify(user)); }
export function saveUser(user: User) { safeSet(USER_KEY, JSON.stringify(user)); }
export function clearSession() { safeSet(TOKEN_KEY, null); safeSet(USER_KEY, null); }

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let r: Response;
  try {
    r = await fetch(path, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}), ...init.headers },
    });
  } catch {
    throw new ApiError('Can’t reach the Bloom server. Check your connection.', 0);
  }
  const body = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (r.status === 401 && getToken()) window.dispatchEvent(new Event('bloom:unauthorized'));
    throw new ApiError(body.error || `Request failed (${r.status})`, r.status);
  }
  return body as T;
}

export const api = {
  health: () => request<Health>('/api/health'),
  config: () => request<ServerConfig>('/api/config'),
  register: (data: { name: string; email: string; password: string; code?: string }) =>
    request<{ token: string; user: User }>('/api/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  login: (data: { email: string; password: string }) =>
    request<{ token: string; user: User }>('/api/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  me: () => request<{ user: User }>('/api/auth/me'),
  updateMe: (name: string) => request<{ user: User }>('/api/auth/me', { method: 'PATCH', body: JSON.stringify({ name }) }),
  changePassword: (current: string, next: string) =>
    request<{ ok: true }>('/api/auth/password', { method: 'POST', body: JSON.stringify({ current, next }) }),
  fetchState: () => request<Record<string, { value: unknown; updatedAt: number }>>('/api/state'),
  pushState: (key: string, value: unknown, updatedAt: number) => {
    const body = JSON.stringify({ value, updatedAt });
    return request<{ ok: boolean }>(`/api/state/${key}`, { method: 'PUT', body, keepalive: body.length < 60000 });
  },
};
