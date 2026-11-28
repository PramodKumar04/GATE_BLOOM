import { create } from 'zustand';
import { addDays, today } from '../lib/date';
import { uid } from '../lib/utils';
import type { Quote } from '../data/quotes';
import { attachPersistence, type SyncStatus } from './persist';
import type {
  ConceptState, ConceptStatus, Dream, Mistake, MockTest, PersistedState, Profile, PyqRecord,
  Session, Task, TimerMode, TimerState,
} from './types';

/** Spaced repetition: days until the next revision after N revisions completed. */
export const REVISION_INTERVALS = [1, 3, 7, 14, 30, 60];

export const DEFAULT_PROFILE: Profile = {
  name: '',
  gender: '',
  targetYear: 2027,
  examDate: '2027-02-06',
  targetIIT: 'IIT Bombay',
  specialization: 'Computer Science & Engineering',
  studyStartDate: today(),
  dailyGoalMin: 360,
  weeklyGoalMin: 2100,
  dailyTaskTarget: 5,
  defaultTaskMin: 60,
  focusMin: 50,
  shortBreakMin: 10,
  longBreakMin: 15,
  autoStartBreak: false,
  sound: true,
  ambient: 'off',
  ambientVolume: 0.5,
  theme: 'blush',
  reduceMotion: false,
  showMotivation: true,
  onboarded: false,
};

export const DEFAULT_DREAM: Dream = {
  iit: '',
  specialization: '',
  why: '',
  futureMessage: '',
  letter: '',
  letterOpenDate: '2027-03-20',
  letterOpened: false,
};

const IDLE_TIMER: TimerState = {
  status: 'idle', mode: 'focus', durationSec: 25 * 60, startedAt: null, accumulatedMs: 0, sessionStart: null,
};

export const elapsedMs = (t: TimerState, now = Date.now()) =>
  t.accumulatedMs + (t.status === 'running' && t.startedAt ? now - t.startedAt : 0);

interface Actions {
  syncStatus: SyncStatus;
  setSyncStatus: (s: SyncStatus) => void;
  resetAll: () => void;

  updateProfile: (p: Partial<Profile>) => void;
  updateDream: (d: Partial<Dream>) => void;

  patchConcept: (id: string, p: Partial<ConceptState>) => void;
  setConceptStatus: (id: string, s: ConceptStatus) => void;
  completeRevision: (id: string) => void;

  addTask: (t: Omit<Task, 'id' | 'order' | 'createdAt' | 'done' | 'actualMin'> & Partial<Task>) => void;
  updateTask: (id: string, p: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  toggleTask: (id: string) => void;
  moveTask: (id: string, dir: -1 | 1) => void;

  addSession: (s: Omit<Session, 'id'>) => void;
  deleteSession: (id: string) => void;

  addPyq: (r: Omit<PyqRecord, 'id'>) => string;
  updatePyq: (id: string, p: Partial<PyqRecord>) => void;
  deletePyq: (id: string) => void;
  addMistake: (m: Omit<Mistake, 'id' | 'resolved' | 'revisits'>) => void;
  updateMistake: (id: string, p: Partial<Mistake>) => void;
  deleteMistake: (id: string) => void;

  addMock: (m: Omit<MockTest, 'id'>) => string;
  updateMock: (id: string, p: Partial<MockTest>) => void;
  deleteMock: (id: string) => void;

  toggleFavorite: (quoteId: string) => void;
  addCustomQuote: (text: string) => void;
  deleteCustomQuote: (id: string) => void;
  recordMilestone: (id: string) => void;

  timer: TimerState;
  startTimer: (o: { mode: TimerMode; minutes: number; subjectId?: string; conceptId?: string; taskId?: string }) => void;
  pauseTimer: () => void;
  resumeTimer: () => void;
  resetTimer: () => void;
  /** Ends the current session. Focus time (excluding pauses) is logged when log=true. */
  finishTimer: (log: boolean) => number;
  setTimerLink: (p: Pick<TimerState, 'subjectId' | 'conceptId' | 'taskId'>) => void;
}

export type BloomState = PersistedState & Actions;

const loadTimer = (): TimerState => {
  try {
    const raw = localStorage.getItem('bloom:v1:timer');
    return raw ? { ...IDLE_TIMER, ...JSON.parse(raw) } : IDLE_TIMER;
  } catch {
    return IDLE_TIMER;
  }
};

/** Fresh, empty data for a new user. Real data is loaded from the server after sign-in. */
export const defaultPersisted = (): PersistedState => ({
  profile: { ...DEFAULT_PROFILE, studyStartDate: today() },
  dream: { ...DEFAULT_DREAM },
  concepts: {},
  tasks: [],
  sessions: [],
  pyq: [],
  mistakes: [],
  mocks: [],
  favorites: [],
  milestones: {},
  customQuotes: [],
});

export const useStore = create<BloomState>()((set, get) => ({
  ...defaultPersisted(),

  syncStatus: 'idle',
  setSyncStatus: (syncStatus) => set({ syncStatus }),
  resetAll: () => {
    try { localStorage.removeItem('bloom:v1:timer'); } catch { /* ignore */ }
    set({ ...defaultPersisted(), timer: IDLE_TIMER, syncStatus: 'idle' });
  },

  updateProfile: (p) => set((s) => ({ profile: { ...s.profile, ...p } })),
  updateDream: (d) => set((s) => ({ dream: { ...s.dream, ...d } })),

  patchConcept: (id, p) =>
    set((s) => ({
      concepts: { ...s.concepts, [id]: { status: 'not_started', ...(s.concepts[id] as ConceptState | undefined), ...p } },
    })),

  setConceptStatus: (id, status) =>
    set((s) => {
      const prev: ConceptState = s.concepts[id] ?? { status: 'not_started' };
      const next: ConceptState = { ...prev, status };
      const t = today();
      if (status === 'completed') {
        next.completedAt = prev.completedAt ?? t;
        if (!prev.nextRevision) next.nextRevision = addDays(t, REVISION_INTERVALS[0]);
      } else if (status === 'needs_revision') {
        next.forRevision = true;
        next.nextRevision = prev.nextRevision && prev.nextRevision < t ? prev.nextRevision : t;
      } else {
        delete next.completedAt;
        if (!prev.forRevision) delete next.nextRevision;
      }
      return { concepts: { ...s.concepts, [id]: next } };
    }),

  completeRevision: (id) =>
    set((s) => {
      const prev: ConceptState = s.concepts[id] ?? { status: 'not_started' };
      const t = today();
      const count = (prev.revisionCount ?? 0) + 1;
      const gap = REVISION_INTERVALS[Math.min(count, REVISION_INTERVALS.length - 1)];
      return {
        concepts: {
          ...s.concepts,
          [id]: {
            ...prev,
            status: prev.status === 'needs_revision' || prev.status === 'not_started' ? 'completed' : prev.status,
            completedAt: prev.completedAt ?? t,
            revisionCount: count,
            lastRevised: t,
            nextRevision: addDays(t, gap),
            forRevision: false,
            revisionLog: [...(prev.revisionLog ?? []), t],
          },
        },
      };
    }),

  addTask: (t) =>
    set((s) => {
      const sameDay = s.tasks.filter((x) => x.date === t.date);
      const order = sameDay.length ? Math.max(...sameDay.map((x) => x.order)) + 1 : 0;
      return {
        tasks: [...s.tasks, { actualMin: 0, done: false, ...t, id: uid(), order, createdAt: Date.now() }],
      };
    }),
  updateTask: (id, p) =>
    set((s) => ({
      tasks: s.tasks.map((t) => {
        if (t.id !== id) return t;
        const n = { ...t, ...p };
        // Moving to another date puts the task at the end of that day.
        if (p.date && p.date !== t.date) {
          const other = s.tasks.filter((x) => x.date === p.date);
          n.order = other.length ? Math.max(...other.map((x) => x.order)) + 1 : 0;
        }
        return n;
      }),
    })),
  deleteTask: (id) => set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),
  toggleTask: (id) =>
    set((s) => ({
      tasks: s.tasks.map((t) => (t.id === id ? { ...t, done: !t.done, doneAt: !t.done ? Date.now() : undefined } : t)),
    })),
  moveTask: (id, dir) =>
    set((s) => {
      const task = s.tasks.find((t) => t.id === id);
      if (!task) return {};
      const day = s.tasks.filter((t) => t.date === task.date).sort((a, b) => a.order - b.order);
      const i = day.findIndex((t) => t.id === id);
      const j = i + dir;
      if (j < 0 || j >= day.length) return {};
      [day[i], day[j]] = [day[j], day[i]];
      const orders = new Map(day.map((t, k) => [t.id, k]));
      return { tasks: s.tasks.map((t) => (orders.has(t.id) ? { ...t, order: orders.get(t.id)! } : t)) };
    }),

  addSession: (sess) =>
    set((s) => {
      const tasks = sess.taskId
        ? s.tasks.map((t) => (t.id === sess.taskId ? { ...t, actualMin: t.actualMin + sess.minutes } : t))
        : s.tasks;
      const concepts = { ...s.concepts };
      if (sess.conceptId && (!concepts[sess.conceptId] || concepts[sess.conceptId].status === 'not_started')) {
        concepts[sess.conceptId] = { ...concepts[sess.conceptId], status: 'in_progress' };
      }
      return { sessions: [...s.sessions, { ...sess, id: uid() }], tasks, concepts };
    }),
  deleteSession: (id) => set((s) => ({ sessions: s.sessions.filter((x) => x.id !== id) })),

  addPyq: (r) => {
    const id = uid();
    set((s) => ({ pyq: [...s.pyq, { ...r, id }] }));
    return id;
  },
  updatePyq: (id, p) => set((s) => ({ pyq: s.pyq.map((x) => (x.id === id ? { ...x, ...p } : x)) })),
  deletePyq: (id) =>
    set((s) => ({ pyq: s.pyq.filter((x) => x.id !== id), mistakes: s.mistakes.filter((m) => m.refId !== id) })),
  addMistake: (m) => set((s) => ({ mistakes: [...s.mistakes, { ...m, id: uid(), resolved: false, revisits: 0 }] })),
  updateMistake: (id, p) => set((s) => ({ mistakes: s.mistakes.map((x) => (x.id === id ? { ...x, ...p } : x)) })),
  deleteMistake: (id) => set((s) => ({ mistakes: s.mistakes.filter((x) => x.id !== id) })),

  addMock: (m) => {
    const id = uid();
    set((s) => ({ mocks: [...s.mocks, { ...m, id }] }));
    return id;
  },
  updateMock: (id, p) => set((s) => ({ mocks: s.mocks.map((x) => (x.id === id ? { ...x, ...p } : x)) })),
  deleteMock: (id) => set((s) => ({ mocks: s.mocks.filter((x) => x.id !== id) })),

  toggleFavorite: (qid) =>
    set((s) => ({
      favorites: s.favorites.includes(qid) ? s.favorites.filter((x) => x !== qid) : [...s.favorites, qid],
    })),
  addCustomQuote: (text) =>
    set((s) => ({ customQuotes: [...s.customQuotes, { id: `mine-${uid()}`, text, category: 'Mine' } as Quote] })),
  deleteCustomQuote: (id) =>
    set((s) => ({ customQuotes: s.customQuotes.filter((q) => q.id !== id), favorites: s.favorites.filter((f) => f !== id) })),
  recordMilestone: (id) =>
    set((s) => (s.milestones[id] ? {} : { milestones: { ...s.milestones, [id]: today() } })),

  // ---------- Timer (time is derived from timestamps, so it stays accurate in background tabs) ----------
  timer: loadTimer(),
  startTimer: ({ mode, minutes, subjectId, conceptId, taskId }) => {
    const now = Date.now();
    set((s) => ({
      timer: {
        status: 'running', mode, durationSec: Math.round(minutes * 60), startedAt: now, accumulatedMs: 0,
        sessionStart: now,
        subjectId: subjectId ?? (mode === 'break' ? s.timer.subjectId : undefined),
        conceptId: conceptId ?? (mode === 'break' ? s.timer.conceptId : undefined),
        taskId: taskId ?? (mode === 'break' ? s.timer.taskId : undefined),
      },
    }));
  },
  pauseTimer: () =>
    set((s) => (s.timer.status !== 'running' ? {} : {
      timer: { ...s.timer, status: 'paused', accumulatedMs: elapsedMs(s.timer), startedAt: null },
    })),
  resumeTimer: () =>
    set((s) => (s.timer.status !== 'paused' ? {} : { timer: { ...s.timer, status: 'running', startedAt: Date.now() } })),
  resetTimer: () => set((s) => ({ timer: { ...IDLE_TIMER, mode: s.timer.mode, durationSec: s.timer.durationSec, subjectId: s.timer.subjectId, conceptId: s.timer.conceptId, taskId: s.timer.taskId } })),
  finishTimer: (log) => {
    const t = get().timer;
    if (t.status === 'idle') return 0;
    const ms = Math.min(elapsedMs(t), t.durationSec * 1000);
    const minutes = Math.round((ms / 60000) * 10) / 10;
    if (log && t.mode === 'focus' && minutes >= 1) {
      const end = Date.now();
      get().addSession({
        date: today(), start: t.sessionStart ?? end - ms, end, minutes,
        subjectId: t.subjectId, conceptId: t.conceptId, taskId: t.taskId, kind: 'timer',
      });
    }
    set({ timer: { ...t, status: 'done', startedAt: null, accumulatedMs: ms, lastLoggedMin: log && t.mode === 'focus' ? minutes : 0 } });
    return minutes;
  },
  setTimerLink: (p) => set((s) => ({ timer: { ...s.timer, ...p } })),
}));

attachPersistence(useStore as never);

// Timer is device-local (not synced) but survives reloads.
useStore.subscribe((s, p) => {
  if (s.timer !== p.timer) {
    try { localStorage.setItem('bloom:v1:timer', JSON.stringify(s.timer)); } catch { /* ignore */ }
  }
});
