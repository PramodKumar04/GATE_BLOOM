import { create } from 'zustand';
import { api, ApiError, clearSession, getCachedUser, getToken, saveSession, saveUser, type User } from '../lib/api';
import { defaultPersisted, useStore } from './index';
import { detachUser, flushNow, loadUserState } from './persist';

type Status = 'checking' | 'anon' | 'loading' | 'ready';

interface AuthState {
  status: Status;
  user: User | null;
  /** True when the session was opened from the offline cache because the server was unreachable. */
  offline: boolean;
  restore: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (data: { name: string; email: string; password: string; code?: string }) => Promise<void>;
  logout: () => Promise<void>;
  updateName: (name: string) => Promise<void>;
}

async function openSession(user: User, set: (p: Partial<AuthState>) => void) {
  set({ status: 'loading', user });
  let source: 'server' | 'cache';
  try {
    source = await loadUserState(user.id, defaultPersisted());
  } catch (e) {
    detachUser(false);
    clearSession();
    set({ status: 'anon', user: null });
    throw e;
  }
  const st = useStore.getState();
  // First sign-in: greet them by the name on their account.
  if (!st.profile.name && user.name) st.updateProfile({ name: user.name });
  set({ status: 'ready', offline: source === 'cache' });
}

export const useAuth = create<AuthState>()((set) => ({
  status: 'checking',
  user: null,
  offline: false,

  restore: async () => {
    if (!getToken()) { set({ status: 'anon' }); return; }
    try {
      const { user } = await api.me();
      saveUser(user);
      await openSession(user, set);
    } catch (e) {
      const cached = getCachedUser();
      // Server unreachable or database waking up: open from this device's cache, sync later.
      if (e instanceof ApiError && (e.status === 0 || e.status >= 500) && cached) {
        try { await openSession(cached, set); return; } catch { /* fall through */ }
      }
      clearSession();
      set({ status: 'anon', user: null });
    }
  },

  login: async (email, password) => {
    const { token, user } = await api.login({ email, password });
    saveSession(token, user);
    await openSession(user, set);
  },

  register: async (data) => {
    const { token, user } = await api.register(data);
    saveSession(token, user);
    await openSession(user, set);
  },

  logout: async () => {
    try { await flushNow(); } catch { /* best effort */ }
    detachUser(true);
    clearSession();
    useStore.getState().resetAll();
    set({ status: 'anon', user: null, offline: false });
  },

  updateName: async (name) => {
    const { user } = await api.updateMe(name);
    saveUser(user);
    set({ user });
  },
}));

// Any 401 from the API (expired or invalid token) signs the user out.
window.addEventListener('bloom:unauthorized', () => {
  if (useAuth.getState().status === 'anon') return;
  detachUser(false);
  clearSession();
  useStore.getState().resetAll();
  useAuth.setState({ status: 'anon', user: null, offline: false });
});
