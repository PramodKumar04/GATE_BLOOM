import { AnimatePresence, motion } from 'framer-motion';
import { CalendarClock, ChevronLeft, ChevronRight, Clock, ListChecks, Plus, Rows3 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { categoryStyle, TaskForm, TaskItem } from '../components/TaskParts';
import { Mark } from '../components/Scene';
import { EmptyState, Glass, PageHeader, ProgressBar, ProgressRing, Segmented } from '../components/ui';
import { addDays, fmtLong, fmtMinutes, hmToMin, nowHM, relDay, today } from '../lib/date';
import { isOverdue } from '../lib/stats';
import { cn, pct, sum } from '../lib/utils';
import { useStore } from '../store';
import type { Task } from '../store/types';
import { useUI } from '../store/ui';

function Timeline({ tasks, date, onEdit }: { tasks: Task[]; date: string; onEdit: (t: Task) => void }) {
  const toggle = useStore((s) => s.toggleTask);
  const scheduled = tasks.filter((t) => t.start).sort((a, b) => (hmToMin(a.start)! - hmToMin(b.start)!));
  const unscheduled = tasks.filter((t) => !t.start);
  const now = hmToMin(nowHM())!;
  const isToday = date === today();
  if (!scheduled.length) {
    return <p className="rounded-2xl bg-white/40 p-6 text-center text-sm text-ink-soft">Give your tasks a start time to see them on your timeline.</p>;
  }
  return (
    <div>
      <ol className="relative ml-3 border-l-2 border-bloom-100 pl-6">
        {scheduled.map((t, i) => {
          const s = hmToMin(t.start)!;
          const e = hmToMin(t.end) ?? s + t.estMin;
          const live = isToday && now >= s && now < e && !t.done;
          const showNow = isToday && now < s && (i === 0 || now >= hmToMin(scheduled[i - 1].start)!);
          return (
            <li key={t.id} className="relative pb-5">
              {showNow && (
                <div className="absolute -left-[31px] -top-3 flex items-center gap-2 text-[10px] font-medium uppercase tracking-wider text-bloom-500">
                  <span className="h-2.5 w-2.5 rounded-full bg-bloom-500 ring-4 ring-bloom-100" /> now · {nowHM()}
                </div>
              )}
              <span className={cn('absolute -left-[33px] top-1 h-4 w-4 rounded-full border-2 border-white', t.done ? 'bg-sage-400' : live ? 'anim-glow bg-bloom-500' : 'bg-bloom-200')} />
              <button onClick={() => onEdit(t)} className={cn('w-full rounded-2xl p-3 text-left transition', live ? 'bg-white shadow-soft ring-2 ring-bloom-200' : 'bg-white/55 hover:bg-white/80')}>
                <div className="flex items-center justify-between gap-2 text-xs text-ink-faint">
                  <span className="tabular-nums">{t.start} – {t.end ?? '…'}</span>
                  <span className={cn('chip', categoryStyle[t.category])}>{t.category}</span>
                </div>
                <div className={cn('mt-1 text-sm font-medium', t.done ? 'text-ink-faint line-through' : 'text-ink')}>{t.title}</div>
              </button>
              <button className="mt-1 text-xs text-bloom-600 hover:underline" onClick={() => toggle(t.id)}>{t.done ? 'Mark as not done' : 'Mark done'}</button>
            </li>
          );
        })}
      </ol>
      {unscheduled.length > 0 && <p className="mt-2 text-xs text-ink-faint">{unscheduled.length} task{unscheduled.length > 1 ? 's' : ''} without a time — see the checklist.</p>}
    </div>
  );
}

export default function Plan() {
  const tasks = useStore((s) => s.tasks);
  const updateTask = useStore((s) => s.updateTask);
  const target = useStore((s) => s.profile.dailyTaskTarget);
  const { toast, petalBurst } = useUI();
  const [date, setDate] = useState(today());
  const [view, setView] = useState<'list' | 'timeline'>('list');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);

  const dayTasks = useMemo(() => tasks.filter((t) => t.date === date).sort((a, b) => a.order - b.order), [tasks, date]);
  const pending = dayTasks.filter((t) => !t.done);
  const completed = dayTasks.filter((t) => t.done);
  const overduePast = useMemo(() => tasks.filter((t) => t.date < today() && isOverdue(t)).sort((a, b) => a.date.localeCompare(b.date)), [tasks]);
  const est = sum(dayTasks.map((t) => t.estMin));
  const actual = sum(dayTasks.map((t) => t.actualMin));
  const percent = pct(completed.length, dayTasks.length);

  // Celebrate once when every task of a day gets done.
  const prev = useRef({ date, pending: pending.length, completed: completed.length });
  useEffect(() => {
    const p = prev.current;
    if (p.date === date && p.pending > 0 && pending.length === 0 && completed.length > p.completed) {
      petalBurst();
      toast(`Every task for ${relDay(date).toLowerCase()} is complete. So proud of you 🌸`);
    }
    prev.current = { date, pending: pending.length, completed: completed.length };
  }, [date, pending.length, completed.length, petalBurst, toast]);

  const edit = (t: Task) => { setEditing(t); setFormOpen(true); };
  const add = () => { setEditing(null); setFormOpen(true); };
  const moveUnfinished = () => {
    pending.forEach((t) => updateTask(t.id, { date: addDays(date, 1) }));
    toast(`${pending.length} task${pending.length > 1 ? 's' : ''} moved to the next day`);
  };

  return (
    <div>
      <PageHeader
        eyebrow={relDay(date)}
        title={date === today() ? "Today's Plan" : fmtLong(date)}
        subtitle="Plan gently, check off proudly. Tap ▶ on any task to begin a focus session for it."
        action={<button className="btn-primary" onClick={add}><Plus className="h-4 w-4" />Add task</button>}
      />

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <div className="glass flex items-center gap-1 rounded-full p-1">
          <button className="btn-icon" onClick={() => setDate(addDays(date, -1))} aria-label="Previous day"><ChevronLeft className="h-4 w-4" /></button>
          <input type="date" className="rounded-full bg-transparent px-2 text-sm text-ink focus:outline-none" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} aria-label="Choose date" />
          <button className="btn-icon" onClick={() => setDate(addDays(date, 1))} aria-label="Next day"><ChevronRight className="h-4 w-4" /></button>
        </div>
        {date !== today() && <button className="btn-soft" onClick={() => setDate(today())}>Today</button>}
        {date === today() && <button className="btn-ghost" onClick={() => setDate(addDays(today(), 1))}>Plan tomorrow →</button>}
        <div className="ml-auto">
          <Segmented size="sm" value={view} onChange={setView} options={[{ value: 'list', label: <span className="flex items-center gap-1.5"><ListChecks className="h-3.5 w-3.5" />Checklist</span> }, { value: 'timeline', label: <span className="flex items-center gap-1.5"><Rows3 className="h-3.5 w-3.5" />Timeline</span> }]} />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          {overduePast.length > 0 && date === today() && (
            <Glass className="border-bloom-200 p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="section-title text-lg">Waiting for you</h2>
                  <p className="text-xs text-ink-faint">{overduePast.length} unfinished task{overduePast.length > 1 ? 's' : ''} from earlier days. No guilt — just bring them forward.</p>
                </div>
                <button className="btn-soft text-xs" onClick={() => { overduePast.forEach((t) => updateTask(t.id, { date: today() })); toast('Brought forward to today'); }}>
                  <CalendarClock className="h-4 w-4" />Move all to today
                </button>
              </div>
              <ul className="space-y-2">
                <AnimatePresence>{overduePast.slice(0, 5).map((t) => <TaskItem key={t.id} task={t} onEdit={edit} canMove={false} />)}</AnimatePresence>
              </ul>
            </Glass>
          )}

          <Glass className="p-5 sm:p-6">
            {dayTasks.length === 0 ? (
              <EmptyState icon="flower" title="A fresh, open day" text="Add a few intentional tasks. Three focused ones are better than ten rushed ones." action={<button className="btn-primary" onClick={add}><Plus className="h-4 w-4" />Plan this day</button>} />
            ) : view === 'timeline' ? (
              <Timeline tasks={dayTasks} date={date} onEdit={edit} />
            ) : (
              <>
                <h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-ink-faint">To do · {pending.length}</h2>
                <ul className="space-y-2">
                  <AnimatePresence>
                    {pending.map((t, i) => <TaskItem key={t.id} task={t} onEdit={edit} isFirst={i === 0} isLast={i === pending.length - 1} />)}
                  </AnimatePresence>
                </ul>
                {pending.length === 0 && (
                  <motion.p initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="rounded-2xl bg-gradient-to-r from-bloom-50 to-lavender-100 p-5 text-center font-serif text-lg text-bloom-700">
                    All done for the day. Look at you go. <Mark />
                  </motion.p>
                )}
                {completed.length > 0 && (
                  <>
                    <h2 className="mb-3 mt-6 text-xs font-medium uppercase tracking-wider text-ink-faint">Completed · {completed.length}</h2>
                    <ul className="space-y-2"><AnimatePresence>{completed.map((t) => <TaskItem key={t.id} task={t} onEdit={edit} canMove={false} />)}</AnimatePresence></ul>
                  </>
                )}
                {pending.length > 0 && date <= today() && (
                  <button className="btn-ghost mt-4 text-xs" onClick={moveUnfinished}><CalendarClock className="h-4 w-4" />Reschedule unfinished to next day</button>
                )}
              </>
            )}
          </Glass>
        </div>

        <div className="space-y-5">
          <Glass className="flex flex-col items-center p-6 text-center">
            <ProgressRing value={percent} size={140} stroke={12}>
              <span className="font-serif text-3xl">{percent}%</span>
              <span className="text-[10px] uppercase tracking-wider text-ink-faint">complete</span>
            </ProgressRing>
            <p className="mt-3 text-sm text-ink-soft">{completed.length} of {dayTasks.length} tasks done</p>
            {dayTasks.length < target && <p className="mt-1 text-xs text-ink-faint">Your daily target is {target} tasks.</p>}
          </Glass>
          <Glass className="space-y-4 p-6">
            <div>
              <div className="mb-1 flex justify-between text-sm"><span className="flex items-center gap-1.5 text-ink-soft"><Clock className="h-4 w-4 text-bloom-400" />Estimated</span><span className="font-medium">{fmtMinutes(est)}</span></div>
              <div className="mb-1 flex justify-between text-sm"><span className="text-ink-soft">Actual (from focus sessions)</span><span className="font-medium">{fmtMinutes(actual)}</span></div>
              <ProgressBar value={pct(actual, est)} className="mt-2" />
            </div>
            <div className="grid grid-cols-2 gap-2 text-center">
              {(['Study', 'Revision', 'Practice', 'Mock Test'] as const).map((c) => (
                <div key={c} className="rounded-2xl bg-white/50 p-2.5">
                  <div className="font-serif text-lg">{dayTasks.filter((t) => t.category === c).length}</div>
                  <div className="text-[10px] uppercase tracking-wider text-ink-faint">{c}</div>
                </div>
              ))}
            </div>
          </Glass>
        </div>
      </div>
      <TaskForm open={formOpen} onClose={() => setFormOpen(false)} task={editing} defaultDate={date} />
    </div>
  );
}
