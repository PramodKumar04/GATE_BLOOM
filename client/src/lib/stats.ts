import { ALL_CONCEPTS, SUBJECTS, TOTAL_CONCEPTS, type Subject } from '../data/syllabus';
import type { ConceptState, PyqRecord, Session, Task } from '../store/types';
import { addDays, diffDays, hmToMin, nowHM, today } from './date';
import { pct, sum } from './utils';

export type ConceptMap = Record<string, ConceptState>;

const isDone = (c?: ConceptState) => c?.status === 'completed' || c?.status === 'needs_revision';

export function subjectStats(sub: Subject, concepts: ConceptMap, sessions: Session[]) {
  const all = sub.topics.flatMap((t) => t.concepts);
  const done = all.filter((c) => isDone(concepts[c.id])).length;
  const inProgress = all.filter((c) => concepts[c.id]?.status === 'in_progress').length;
  const minutes = sum(sessions.filter((s) => s.subjectId === sub.id).map((s) => s.minutes));
  const weak = all.filter((c) => concepts[c.id]?.weak || concepts[c.id]?.difficult).length;
  const percent = pct(done, all.length);
  const status = percent === 100 ? 'Completed' : done + inProgress > 0 ? 'In progress' : 'Not started';
  return { total: all.length, done, inProgress, minutes, weak, percent, status };
}

export function topicStats(conceptIds: string[], concepts: ConceptMap) {
  const done = conceptIds.filter((id) => isDone(concepts[id])).length;
  return { done, total: conceptIds.length, percent: pct(done, conceptIds.length) };
}

export function overallProgress(concepts: ConceptMap) {
  const done = ALL_CONCEPTS.filter((c) => isDone(concepts[c.id])).length;
  return { done, total: TOTAL_CONCEPTS, percent: pct(done, TOTAL_CONCEPTS), exact: (done / TOTAL_CONCEPTS) * 100 };
}

export function completedSubjects(concepts: ConceptMap) {
  return SUBJECTS.filter((s) => s.topics.every((t) => t.concepts.every((c) => isDone(concepts[c.id])))).length;
}

export function minutesByDate(sessions: Session[]) {
  const m = new Map<string, number>();
  for (const s of sessions) m.set(s.date, (m.get(s.date) ?? 0) + s.minutes);
  return m;
}

export function streaks(sessions: Session[]) {
  const byDate = minutesByDate(sessions);
  const days = [...byDate.entries()].filter(([, v]) => v > 0).map(([d]) => d).sort();
  if (!days.length) return { current: 0, longest: 0 };
  let longest = 1, run = 1;
  for (let i = 1; i < days.length; i++) {
    run = diffDays(days[i], days[i - 1]) === 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
  }
  // Current streak counts back from today (or yesterday, so it isn't "lost" before today's session).
  const t = today();
  let cursor = byDate.get(t) ? t : addDays(t, -1);
  let current = 0;
  while ((byDate.get(cursor) ?? 0) > 0) { current++; cursor = addDays(cursor, -1); }
  return { current, longest };
}

export function totalMinutes(sessions: Session[]) {
  return sum(sessions.map((s) => s.minutes));
}

export function isOverdue(t: Task) {
  if (t.done || t.category === 'Break') return false;
  const d = today();
  if (t.date < d) return true;
  if (t.date === d && t.end) return (hmToMin(t.end) ?? 9999) < (hmToMin(nowHM()) ?? 0);
  return false;
}

export function pyqTotals(records: PyqRecord[]) {
  const attempted = sum(records.map((r) => r.attempted));
  const correct = sum(records.map((r) => r.correct));
  const incorrect = sum(records.map((r) => r.incorrect));
  return { attempted, correct, incorrect, accuracy: pct(correct, correct + incorrect || attempted), time: sum(records.map((r) => r.timeMin)) };
}

export function revisionItems(concepts: ConceptMap) {
  return ALL_CONCEPTS.filter((c) => concepts[c.id]?.nextRevision).map((c) => ({ concept: c, state: concepts[c.id] }));
}
