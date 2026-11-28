import type { Ambient } from '../lib/audio';
import type { Quote } from '../data/quotes';

export type ThemeName = 'blush' | 'lavender' | 'peach' | 'noir' | 'mono';
export type Gender = 'female' | 'male' | '';

export interface Profile {
  name: string;
  gender: Gender;
  targetYear: number;
  examDate: string;
  targetIIT: string;
  specialization: string;
  studyStartDate: string;
  dailyGoalMin: number;
  weeklyGoalMin: number;
  dailyTaskTarget: number;
  defaultTaskMin: number;
  focusMin: number;
  shortBreakMin: number;
  longBreakMin: number;
  autoStartBreak: boolean;
  sound: boolean;
  ambient: Ambient;
  ambientVolume: number;
  theme: ThemeName;
  reduceMotion: boolean;
  showMotivation: boolean;
  onboarded: boolean;
}

export interface Dream {
  iit: string;
  specialization: string;
  why: string;
  futureMessage: string;
  letter: string;
  letterOpenDate: string;
  letterOpened: boolean;
}

export type ConceptStatus = 'not_started' | 'in_progress' | 'completed' | 'needs_revision';

export interface ConceptState {
  status: ConceptStatus;
  notes?: string;
  weak?: boolean;
  difficult?: boolean;
  forRevision?: boolean;
  targetDate?: string;
  revisionCount?: number;
  lastRevised?: string;
  nextRevision?: string;
  revisionNotes?: string;
  completedAt?: string;
  revisionLog?: string[];
}

export type TaskCategory = 'Study' | 'Revision' | 'Practice' | 'Mock Test' | 'Break';
export type TaskPriority = 'High' | 'Medium' | 'Low';

export interface Task {
  id: string;
  date: string;
  title: string;
  subjectId?: string;
  topic?: string;
  conceptId?: string;
  priority: TaskPriority;
  category: TaskCategory;
  estMin: number;
  actualMin: number;
  start?: string;
  end?: string;
  done: boolean;
  doneAt?: number;
  notes?: string;
  order: number;
  createdAt: number;
}

export interface Session {
  id: string;
  date: string;
  start: number;
  end: number;
  minutes: number;
  subjectId?: string;
  conceptId?: string;
  taskId?: string;
  kind: 'timer' | 'manual';
  note?: string;
}

export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export interface PyqRecord {
  id: string;
  date: string;
  subjectId: string;
  topic: string;
  year: number;
  attempted: number;
  correct: number;
  incorrect: number;
  timeMin: number;
  difficulty: Difficulty;
  notes?: string;
  revisionStatus: 'Pending' | 'Revised' | 'Not needed';
}

export const MISTAKE_CATEGORIES = [
  'Conceptual mistake', 'Calculation mistake', 'Misread question', 'Time management', 'Guessing', 'Forgotten concept',
] as const;
export type MistakeCategory = (typeof MISTAKE_CATEGORIES)[number];

export interface Mistake {
  id: string;
  date: string;
  source: 'PYQ' | 'Mock' | 'Practice';
  refId?: string;
  subjectId?: string;
  topic?: string;
  category: MistakeCategory;
  description: string;
  lesson?: string;
  resolved: boolean;
  revisits: number;
}

export interface MockSubject { subjectId: string; marks: number; outOf: number }

export interface MockTest {
  id: string;
  name: string;
  date: string;
  marks: number;
  outOf: number;
  attempted: number;
  correct: number;
  incorrect: number;
  timeMgmt: number;
  subjects: MockSubject[];
  mistakes?: string;
  analysis?: string;
  /** Set when the mock was taken in-app: a subject id, or 'mixed'. */
  quiz?: string;
}

export type TimerMode = 'focus' | 'break';
export interface TimerState {
  status: 'idle' | 'running' | 'paused' | 'done';
  mode: TimerMode;
  durationSec: number;
  startedAt: number | null; // epoch ms of the current running segment
  accumulatedMs: number; // running time before the current segment (pauses excluded)
  sessionStart: number | null;
  subjectId?: string;
  conceptId?: string;
  taskId?: string;
  lastLoggedMin?: number;
}

export interface PersistedState {
  profile: Profile;
  dream: Dream;
  concepts: Record<string, ConceptState>;
  tasks: Task[];
  sessions: Session[];
  pyq: PyqRecord[];
  mistakes: Mistake[];
  mocks: MockTest[];
  favorites: string[];
  milestones: Record<string, string>;
  customQuotes: Quote[];
}

export const SYNC_KEYS: (keyof PersistedState)[] = [
  'profile', 'dream', 'concepts', 'tasks', 'sessions', 'pyq', 'mistakes', 'mocks', 'favorites', 'milestones', 'customQuotes',
];
