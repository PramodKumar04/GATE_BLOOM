// Persistence layer. MongoDB (via the API) is the source of truth for each signed-in user.
// Every change is also cached in localStorage under that user's id, so the app opens instantly,
// survives reloads and keeps working offline; queued changes are pushed when the server is reachable.
import { api, ApiError } from '../lib/api';
import { SYNC_KEYS, type PersistedState } from './types';

const LEGACY_PREFIX = 'bloom:v1:';
let userId: string | null = null;
const prefix = () => `bloom:v2:${userId}:`;
const metaKey = () => `bloom:v2:${userId}:meta`;

type Meta = Record<string, number>;
const readMeta = (): Meta => { try { return JSON.parse(localStorage.getItem(metaKey()) || '{}'); } catch { return {}; } };
const writeMeta = (m: Meta) => { try { localStorage.setItem(metaKey(), JSON.stringify(m)); } catch { /* ignore */ } };

function readCache(key: string): unknown {
  try { const raw = localStorage.getItem(prefix() + key); return raw ? JSON.parse(raw) : undefined; } catch { return undefined; }
}
function writeCache(key: string, value: unknown, updatedAt = Date.now()) {
  if (!userId) return;
  try {
    localStorage.setItem(prefix() + key, JSON.stringify(value));
    const m = readMeta();
    m[key] = updatedAt;
    writeMeta(m);
  } catch { /* storage full or unavailable */ }
}

export type SyncStatus = 'syncing' | 'synced' | 'offline' | 'idle';

interface StoreApi {
  getState: () => PersistedState & { setSyncStatus: (s: SyncStatus) => void };
  setState: (p: Partial<PersistedState>) => void;
  subscribe: (fn: (s: PersistedState, p: PersistedState) => void) => () => void;
}

let store: StoreApi | null = null;
let active = false; // true once a user's state has been loaded
let applying = false;
const pending = new Set<keyof PersistedState>();
let timer: ReturnType<typeof setTimeout> | null = null;
let retry: ReturnType<typeof setTimeout> | null = null;

async function flush() {
  timer = null;
  if (!store || !active || pending.size === 0) return;
  const keys = [...pending];
  pending.clear();
  const meta = readMeta();
  const st = store.getState();
  st.setSyncStatus('syncing');
  try {
    await Promise.all(keys.map((k) => api.pushState(k, st[k], meta[k] || Date.now())));
    store.getState().setSyncStatus(pending.size ? 'syncing' : 'synced');
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return;
    keys.forEach((k) => pending.add(k));
    store.getState().setSyncStatus('offline');
    if (retry) clearTimeout(retry);
    retry = setTimeout(() => void flush(), 15000);
  }
}

function schedule(key: keyof PersistedState) {
  pending.add(key);
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => void flush(), 700);
}

export function attachPersistence(s: StoreApi) {
  store = s;
  s.subscribe((next, prev) => {
    if (applying || !active) return;
    for (const k of SYNC_KEYS) {
      if (next[k] !== prev[k]) {
        writeCache(k, next[k]);
        schedule(k);
      }
    }
  });
  window.addEventListener('online', () => { if (pending.size) void flush(); });
  window.addEventListener('pagehide', () => { if (pending.size) void flush(); });
}

/**
 * Load a user's data: fetch from the server and merge with the local cache (newest copy per section wins).
 * Falls back to the cache when the server can't be reached. Throws on 401.
 */
export async function loadUserState(uid: string, defaults: PersistedState): Promise<'server' | 'cache'> {
  if (!store) throw new Error('store not attached');
  userId = uid;
  active = false;
  pending.clear();
  const meta = readMeta();
  let remote: Record<string, { value: unknown; updatedAt: number }> | null = null;
  try {
    remote = await api.fetchState();
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) throw e;
  }

  // One-time import of data saved by the earlier single-user version on this browser.
  const legacy: Partial<Record<keyof PersistedState, unknown>> = {};
  if (remote && Object.keys(remote).length === 0 && Object.keys(meta).length === 0) {
    for (const k of SYNC_KEYS) {
      try { const raw = localStorage.getItem(LEGACY_PREFIX + k); if (raw) legacy[k] = JSON.parse(raw); } catch { /* ignore */ }
    }
  }

  const next: Record<string, unknown> = {};
  for (const k of SYNC_KEYS) {
    const r = remote?.[k];
    const cached = readCache(k);
    const localTs = meta[k] || 0;
    let value: unknown = (defaults as unknown as Record<string, unknown>)[k];
    if (r && r.updatedAt >= localTs) {
      value = r.value;
      writeCache(k, r.value, r.updatedAt);
    } else if (cached !== undefined) {
      value = cached;
      if (remote) pending.add(k); // local copy is newer than the server → push it
    } else if (legacy[k] !== undefined) {
      value = legacy[k];
      writeCache(k, value);
      pending.add(k);
    }
    if (k === 'profile' || k === 'dream') value = { ...(defaults as unknown as Record<string, object>)[k], ...(value as object) };
    next[k] = value;
  }
  if (Object.keys(legacy).length) SYNC_KEYS.forEach((k) => { try { localStorage.removeItem(LEGACY_PREFIX + k); } catch { /* ignore */ } });

  applying = true;
  store.setState(next as Partial<PersistedState>);
  applying = false;
  active = true;
  store.getState().setSyncStatus(remote ? 'synced' : 'offline');
  if (!remote) { retry = setTimeout(() => void retrySync(), 15000); }
  else if (pending.size) void flush();
  return remote ? 'server' : 'cache';
}

/** Retry after starting offline: pull anything newer from the server, then push local changes. */
async function retrySync() {
  if (!store || !active || !userId) return;
  try {
    const remote = await api.fetchState();
    const meta = readMeta();
    const patch: Record<string, unknown> = {};
    for (const k of SYNC_KEYS) {
      const r = remote[k];
      if (r && r.updatedAt > (meta[k] || 0)) { patch[k] = r.value; writeCache(k, r.value, r.updatedAt); }
      else if (meta[k]) pending.add(k);
    }
    if (Object.keys(patch).length) { applying = true; store.setState(patch as Partial<PersistedState>); applying = false; }
    store.getState().setSyncStatus('synced');
    if (pending.size) void flush();
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return;
    retry = setTimeout(() => void retrySync(), 20000);
  }
}

/** Push anything still queued (used before signing out). */
export async function flushNow() {
  if (timer) { clearTimeout(timer); timer = null; }
  await flush();
}

export function hasPending() { return pending.size > 0; }

/** Stop syncing and forget the current user (sign out). */
export function detachUser(clearCache: boolean) {
  if (clearCache && userId) {
    const p = prefix();
    try {
      Object.keys(localStorage).filter((k) => k.startsWith(p)).forEach((k) => localStorage.removeItem(k));
    } catch { /* ignore */ }
  }
  active = false;
  userId = null;
  pending.clear();
  if (timer) clearTimeout(timer);
  if (retry) clearTimeout(retry);
}
