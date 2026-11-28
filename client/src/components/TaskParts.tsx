import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, ArrowDown, ArrowUp, CalendarClock, Check, Clock, Pencil, Play, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CONCEPT_BY_ID, SUBJECTS, subjectShort } from '../data/syllabus';
import { addDays, fmtMinutes, hmToMin, today } from '../lib/date';
import { isOverdue } from '../lib/stats';
import { cn } from '../lib/utils';
import { useStore } from '../store';
import type { Task, TaskCategory, TaskPriority } from '../store/types';
import { useUI } from '../store/ui';
import { Field, Modal, priorityChip } from './ui';

export const CATEGORIES: TaskCategory[] = ['Study', 'Revision', 'Practice', 'Mock Test', 'Break'];
export const categoryStyle: Record<TaskCategory, string> = {
  Study: 'bg-bloom-100 text-bloom-700',
  Revision: 'bg-lavender-100 text-lavender-600',
  Practice: 'bg-peach-100 text-peach-600',
  'Mock Test': 'bg-bloom-200/60 text-bloom-700',
  Break: 'bg-sage-100 text-sage-600',
};

export function SubjectSelect({ value, onChange, allowEmpty = true, className }: { value?: string; onChange: (v: string) => void; allowEmpty?: boolean; className?: string }) {
  return (
    <select className={cn('field', className)} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
      {allowEmpty && <option value="">No subject</option>}
      {SUBJECTS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
    </select>
  );
}

export function ConceptSelect({ subjectId, value, onChange }: { subjectId?: string; value?: string; onChange: (v: string) => void }) {
  const sub = SUBJECTS.find((s) => s.id === subjectId);
  return (
    <select className="field" value={value ?? ''} onChange={(e) => onChange(e.target.value)} disabled={!sub}>
      <option value="">{sub ? 'Any topic' : 'Choose a subject first'}</option>
      {sub?.topics.map((t) => (
        <optgroup key={t.id} label={t.name}>
          {t.concepts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </optgroup>
      ))}
    </select>
  );
}

type Draft = Omit<Task, 'id' | 'order' | 'createdAt'>;

const blank = (date: string, defMin: number): Draft => ({
  date, title: '', priority: 'Medium', category: 'Study', estMin: defMin, actualMin: 0, done: false,
});

export function TaskForm({ open, onClose, task, defaultDate }: { open: boolean; onClose: () => void; task?: Task | null; defaultDate?: string }) {
  const addTask = useStore((s) => s.addTask);
  const updateTask = useStore((s) => s.updateTask);
  const defMin = useStore((s) => s.profile.defaultTaskMin);
  const toast = useUI((s) => s.toast);
  const [d, setD] = useState<Draft>(blank(defaultDate ?? today(), defMin));

  useEffect(() => {
    if (open) setD(task ? { ...task } : blank(defaultDate ?? today(), defMin));
  }, [open, task, defaultDate, defMin]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));
  const setTime = (k: 'start' | 'end', v: string) =>
    setD((p) => {
      const n = { ...p, [k]: v || undefined };
      const a = hmToMin(n.start), b = hmToMin(n.end);
      if (a != null && b != null && b > a) n.estMin = b - a;
      else if (k === 'start' && a != null && !n.end) {
        const e = a + n.estMin;
        n.end = `${String(Math.floor(e / 60) % 24).padStart(2, '0')}:${String(e % 60).padStart(2, '0')}`;
      }
      return n;
    });

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const title = d.title.trim() || (d.conceptId ? CONCEPT_BY_ID.get(d.conceptId)?.name : '') || '';
    if (!title) return;
    const payload = { ...d, title, topic: d.conceptId ? CONCEPT_BY_ID.get(d.conceptId)?.name : d.topic };
    if (task) { updateTask(task.id, payload); toast('Task updated'); }
    else { addTask(payload); toast('Added to your plan 🌸'); }
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={task ? 'Edit task' : 'Plan a task'}>
      <form onSubmit={save} className="space-y-4">
        <Field label="What will you do?">
          <input autoFocus className="field" value={d.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Solve 20 PYQs on Paging" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date"><input type="date" className="field" value={d.date} onChange={(e) => set('date', e.target.value)} required /></Field>
          <Field label="Category">
            <select className="field" value={d.category} onChange={(e) => set('category', e.target.value as TaskCategory)}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Subject"><SubjectSelect value={d.subjectId} onChange={(v) => setD((p) => ({ ...p, subjectId: v || undefined, conceptId: undefined }))} /></Field>
          <Field label="Topic"><ConceptSelect subjectId={d.subjectId} value={d.conceptId} onChange={(v) => set('conceptId', v || undefined)} /></Field>
          <Field label="Start"><input type="time" className="field" value={d.start ?? ''} onChange={(e) => setTime('start', e.target.value)} /></Field>
          <Field label="End"><input type="time" className="field" value={d.end ?? ''} onChange={(e) => setTime('end', e.target.value)} /></Field>
          <Field label="Estimated (min)"><input type="number" min={5} step={5} className="field" value={d.estMin} onChange={(e) => set('estMin', Number(e.target.value))} /></Field>
          <Field label="Priority">
            <select className="field" value={d.priority} onChange={(e) => set('priority', e.target.value as TaskPriority)}>
              {['High', 'Medium', 'Low'].map((p) => <option key={p}>{p}</option>)}
            </select>
          </Field>
          {task && <Field label="Actual (min)"><input type="number" min={0} className="field" value={d.actualMin} onChange={(e) => set('actualMin', Number(e.target.value))} /></Field>}
        </div>
        <Field label="Notes"><textarea className="field min-h-[70px]" value={d.notes ?? ''} onChange={(e) => set('notes', e.target.value)} placeholder="Optional" /></Field>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary">{task ? 'Save changes' : 'Add task'}</button>
        </div>
      </form>
    </Modal>
  );
}

export function TaskCheck({ done, onToggle, label }: { done: boolean; onToggle: () => void; label: string }) {
  return (
    <button
      onClick={onToggle} aria-pressed={done} aria-label={done ? `Mark “${label}” as not done` : `Complete “${label}”`}
      className={cn('relative flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-all duration-300 active:scale-90', done ? 'border-bloom-400 bg-gradient-to-br from-bloom-300 to-bloom-500 shadow-glow' : 'border-bloom-200 bg-white/70 hover:border-bloom-400')}
    >
      <AnimatePresence>
        {done && (
          <motion.span initial={{ scale: 0, rotate: -45 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }} transition={{ type: 'spring', stiffness: 500, damping: 18 }}>
            <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} />
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}

export function TaskItem({ task, onEdit, compact, canMove = true, isFirst, isLast }: { task: Task; onEdit?: (t: Task) => void; compact?: boolean; canMove?: boolean; isFirst?: boolean; isLast?: boolean }) {
  const toggle = useStore((s) => s.toggleTask);
  const del = useStore((s) => s.deleteTask);
  const move = useStore((s) => s.moveTask);
  const update = useStore((s) => s.updateTask);
  const startTimer = useStore((s) => s.startTimer);
  const timerStatus = useStore((s) => s.timer.status);
  const focusMin = useStore((s) => s.profile.focusMin);
  const toast = useUI((s) => s.toast);
  const navigate = useNavigate();
  const overdue = isOverdue(task);

  const onToggle = () => {
    toggle(task.id);
    if (!task.done) toast('Lovely. One step closer 🌸');
  };
  const startFocus = () => {
    if (timerStatus === 'running' || timerStatus === 'paused') { navigate('/focus'); return; }
    startTimer({ mode: 'focus', minutes: Math.min(task.estMin || focusMin, 180), subjectId: task.subjectId, conceptId: task.conceptId, taskId: task.id });
    navigate('/focus');
  };

  return (
    <motion.li
      layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -20 }}
      className={cn('group flex flex-wrap items-start gap-3 rounded-2xl border p-3 transition-colors sm:flex-nowrap', task.done ? 'border-transparent bg-white/35' : 'border-white/70 bg-white/65 hover:bg-white/85', overdue && 'border-bloom-200')}
    >
      <div className="pt-0.5"><TaskCheck done={task.done} onToggle={onToggle} label={task.title} /></div>
      <div className="min-w-0 flex-1">
        <div className={cn('text-sm font-medium transition', task.done ? 'text-ink-faint line-through decoration-bloom-300' : 'text-ink')}>{task.title}</div>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <span className={cn('chip', categoryStyle[task.category])}>{task.category}</span>
          {task.subjectId && <span className="chip bg-white/80 text-ink-soft">{subjectShort(task.subjectId)}{task.topic ? ` · ${task.topic}` : ''}</span>}
          {!compact && <span className={cn('chip', priorityChip[task.priority])}>{task.priority}</span>}
          {(task.start || task.end) && <span className="chip bg-white/80 text-ink-soft"><Clock className="h-3 w-3" />{task.start ?? '—'}{task.end ? `–${task.end}` : ''}</span>}
          <span className="chip bg-white/80 text-ink-faint">{fmtMinutes(task.estMin)} est{task.actualMin ? ` · ${fmtMinutes(task.actualMin)} done` : ''}</span>
          {overdue && <span className="chip bg-bloom-100 text-bloom-700"><AlertCircle className="h-3 w-3" />Overdue</span>}
        </div>
        {!compact && task.notes && <p className="mt-1.5 text-xs text-ink-soft">{task.notes}</p>}
        {overdue && !compact && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button className="btn-soft px-3 py-1 text-xs" onClick={() => { update(task.id, { date: today() }); toast('Moved to today'); }}><CalendarClock className="h-3.5 w-3.5" />Move to today</button>
            <button className="btn-soft px-3 py-1 text-xs" onClick={() => { update(task.id, { date: addDays(today(), 1) }); toast('Moved to tomorrow'); }}>Tomorrow</button>
          </div>
        )}
      </div>
      <div className={cn('flex shrink-0 items-center', !compact && 'max-sm:-mt-1 max-sm:w-full max-sm:justify-end')}>
        {!task.done && task.category !== 'Break' && <button className="btn-icon" onClick={startFocus} aria-label="Start focus session for this task" title="Focus on this"><Play className="h-4 w-4" /></button>}
        {!compact && canMove && (
          <>
            <button className="btn-icon disabled:opacity-30" disabled={isFirst} onClick={() => move(task.id, -1)} aria-label="Move up"><ArrowUp className="h-4 w-4" /></button>
            <button className="btn-icon disabled:opacity-30" disabled={isLast} onClick={() => move(task.id, 1)} aria-label="Move down"><ArrowDown className="h-4 w-4" /></button>
          </>
        )}
        {onEdit && <button className="btn-icon" onClick={() => onEdit(task)} aria-label="Edit task"><Pencil className="h-4 w-4" /></button>}
        {!compact && <button className="btn-icon hover:!text-red-400" onClick={() => { del(task.id); toast('Task removed', 'info'); }} aria-label="Delete task"><Trash2 className="h-4 w-4" /></button>}
      </div>
    </motion.li>
  );
}
