import { create } from 'zustand';
import { uid } from '../lib/utils';
import { withMark } from '../lib/look';

export interface Toast { id: string; message: string; tone: 'success' | 'info' | 'error' }
export interface Celebration { title: string; message: string; badge?: string }

interface UIState {
  toasts: Toast[];
  toast: (message: string, tone?: Toast['tone']) => void;
  dismiss: (id: string) => void;
  celebration: Celebration | null;
  celebrate: (c: Celebration) => void;
  closeCelebration: () => void;
  distracted: boolean;
  setDistracted: (v: boolean) => void;
  burst: number;
  petalBurst: () => void;
}

export const useUI = create<UIState>()((set) => ({
  toasts: [],
  toast: (message, tone = 'success') => {
    const id = uid();
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, message: withMark(message), tone }] }));
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 3200);
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  celebration: null,
  celebrate: (celebration) => set({ celebration }),
  closeCelebration: () => set({ celebration: null }),
  distracted: false,
  setDistracted: (distracted) => set({ distracted }),
  burst: 0,
  petalBurst: () => set((s) => ({ burst: s.burst + 1 })),
}));
