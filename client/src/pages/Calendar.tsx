import { ChevronLeft, ChevronRight, Flag, Plus, RefreshCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { categoryStyle, TaskForm, TaskItem } from '../components/TaskParts';
import { Glass, PageHeader, Segmented } from '../components/ui';
import { CONCEPT_BY_ID, conceptName, subjectShort } from '../data/syllabus';
import { addDays, fmtDate, fmtLong, fromDateStr, relDay, today, toDateStr, weekStart } from '../lib/date';
import { cn } from '../lib/utils';
import { useStore } from '../store';
import type { Task } from '../store/types';
import { useUI } from '../store/ui';

const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const dot: Record<string, string> = { Study: 'bg-bloom-400', Revision: 'bg-lavender-400', Practice: 'bg-peach-400', 'Mock Test': 'bg-[#c2457a]', Break: 'bg-sage-400' };

export default function CalendarPage() {
  const tasks = useStore((s) => s.tasks);
  const concepts = useStore((s) => s.concepts);
  const updateTask = useStore((s) => s.updateTask);
  const examDate = useStore((s) => s.profile.examDate);
  const toast = useUI((s) => s.toast);
  const t = today();
  const [cursor, setCursor] = useState(() => t.slice(0, 7) + '-01');
  const [selected, setSelected] = useState(t);
  const [view, setView] = useState<'month' | 'week'>('month');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [dragOver, setDragOver] = useState<string | null>(null);

  const tasksByDate = useMemo(() => {
    const m = new Map<string, Task[]>();
    tasks.forEach((x) => m.set(x.date, [...(m.get(x.date) ?? []), x]));
    m.forEach((l) => l.sort((a, b) => a.order - b.order));
    return m;
  }, [tasks]);
  const revByDate = useMemo(() => {
    const m = new Map<string, string[]>();
    Object.entries(concepts).forEach(([id, c]) => { if (c.nextRevision) m.set(c.nextRevision, [...(m.get(c.nextRevision) ?? []), id]); });
    return m;
  }, [concepts]);
  const targetsByDate = useMemo(() => {
    const m = new Map<string, string[]>();
    Object.entries(concepts).forEach(([id, c]) => { if (c.targetDate && c.status !== 'completed') m.set(c.targetDate, [...(m.get(c.targetDate) ?? []), id]); });
    return m;
  }, [concepts]);

  const days = useMemo(() => {
    if (view === 'week') { const ws = weekStart(selected); return Array.from({ length: 7 }, (_, i) => addDays(ws, i)); }
    const lastDay = fromDateStr(cursor);
    lastDay.setMonth(lastDay.getMonth() + 1, 0);
    const end = addDays(weekStart(toDateStr(lastDay)), 6);
    const out: string[] = [];
    for (let d = weekStart(cursor); d <= end; d = addDays(d, 1)) out.push(d);
    return out;
  }, [cursor, view, selected]);

  const shiftMonth = (n: number) => { const d = fromDateStr(cursor); d.setMonth(d.getMonth() + n); setCursor(toDateStr(d)); };
  const shift = (n: number) => (view === 'month' ? shiftMonth(n) : setSelected(addDays(selected, 7 * n)));
  const onDrop = (date: string, e: React.DragEvent) => {
    e.preventDefault(); setDragOver(null);
    const id = e.dataTransfer.getData('text/task');
    if (id) { updateTask(id, { date }); toast(`Moved to ${fmtDate(date)}`); }
  };

  const selTasks = tasksByDate.get(selected) ?? [];
  const selRev = revByDate.get(selected) ?? [];
  const selTargets = targetsByDate.get(selected) ?? [];
  const upcoming = useMemo(() => {
    const end = addDays(t, 14);
    const items: { date: string; label: string; kind: string }[] = [];
    tasks.filter((x) => !x.done && x.date >= t && x.date <= end && (x.category === 'Mock Test' || x.priority === 'High')).forEach((x) => items.push({ date: x.date, label: x.title, kind: x.category }));
    targetsByDate.forEach((ids, d) => { if (d >= t && d <= end) ids.forEach((id) => items.push({ date: d, label: `Finish ${conceptName(id)}`, kind: 'Target' })); });
    if (examDate >= t) items.push({ date: examDate, label: 'GATE exam day 🌸', kind: 'Exam' });
    return items.sort((a, b) => a.date.localeCompare(b.date)).slice(0, 10);
  }, [tasks, targetsByDate, t, examDate]);

  const title = view === 'month' ? fromDateStr(cursor).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : `Week of ${fmtDate(weekStart(selected), { day: 'numeric', month: 'long' })}`;

  return (
    <div>
      <PageHeader eyebrow="Planner" title="Calendar" subtitle="Drag a task onto another day to move it. Revisions from your Revision Center appear automatically."
        action={<button className="btn-primary" onClick={() => { setEditing(null); setFormOpen(true); }}><Plus className="h-4 w-4" />Schedule</button>} />

      <div className="grid gap-5 lg:grid-cols-3">
        <Glass className="p-4 sm:p-5 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <button className="btn-icon" onClick={() => shift(-1)} aria-label="Previous"><ChevronLeft className="h-4 w-4" /></button>
            <h2 className="min-w-[10rem] text-center font-serif text-xl">{title}</h2>
            <button className="btn-icon" onClick={() => shift(1)} aria-label="Next"><ChevronRight className="h-4 w-4" /></button>
            <button className="btn-ghost text-xs" onClick={() => { setCursor(t.slice(0, 7) + '-01'); setSelected(t); }}>Today</button>
            <div className="ml-auto"><Segmented size="sm" value={view} onChange={setView} options={[{ value: 'month', label: 'Month' }, { value: 'week', label: 'Week' }]} /></div>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-medium uppercase tracking-wider text-ink-faint">
            {DOW.map((d) => <div key={d} className="pb-1">{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {days.map((d) => {
              const list = tasksByDate.get(d) ?? [];
              const rev = revByDate.get(d)?.length ?? 0;
              const inMonth = view === 'week' || d.slice(0, 7) === cursor.slice(0, 7);
              const isSel = d === selected;
              return (
                <button
                  key={d} onClick={() => setSelected(d)}
                  onDragOver={(e) => { e.preventDefault(); setDragOver(d); }} onDragLeave={() => setDragOver(null)} onDrop={(e) => onDrop(d, e)}
                  className={cn('flex flex-col rounded-2xl p-1.5 text-left transition', view === 'week' ? 'min-h-[220px]' : 'min-h-[74px] sm:min-h-[92px]',
                    isSel ? 'bg-white shadow-soft ring-2 ring-bloom-200' : 'bg-white/40 hover:bg-white/70', !inMonth && 'opacity-40', dragOver === d && 'ring-2 ring-bloom-400')}
                  aria-label={`${fmtLong(d)}: ${list.length} tasks, ${rev} revisions`} aria-pressed={isSel}
                >
                  <span className={cn('mb-1 flex h-6 w-6 items-center justify-center rounded-full text-xs', d === t ? 'bg-bloom-500 font-semibold text-white' : 'text-ink-soft', d === examDate && 'ring-2 ring-[#c2457a]')}>{fromDateStr(d).getDate()}</span>
                  <span className="hidden flex-col gap-0.5 sm:flex">
                    {list.slice(0, view === 'week' ? 8 : 2).map((x) => (
                      <span key={x.id} draggable onDragStart={(e) => e.dataTransfer.setData('text/task', x.id)} className={cn('chip block cursor-grab truncate px-1.5 text-left', categoryStyle[x.category], x.done && 'line-through opacity-60')}>{x.title}</span>
                    ))}
                    {list.length > (view === 'week' ? 8 : 2) && <span className="px-1 text-[10px] text-ink-faint">+{list.length - (view === 'week' ? 8 : 2)} more</span>}
                  </span>
                  <span className="mt-auto flex flex-wrap items-center gap-0.5 pt-1">
                    {list.slice(0, 5).map((x) => <span key={x.id} className={cn('h-1.5 w-1.5 rounded-full sm:hidden', dot[x.category])} />)}
                    {rev > 0 && <span className="flex items-center gap-0.5 text-[10px] text-lavender-600"><RefreshCcw className="h-2.5 w-2.5" />{rev}</span>}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-4 flex flex-wrap gap-3 text-[11px] text-ink-soft">
            {Object.entries(dot).map(([k, c]) => <span key={k} className="flex items-center gap-1.5"><span className={cn('h-2 w-2 rounded-full', c)} />{k}</span>)}
            <span className="flex items-center gap-1.5"><RefreshCcw className="h-3 w-3 text-lavender-600" />Revision due</span>
          </div>
        </Glass>

        <div className="space-y-5">
          <Glass className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-wider text-bloom-500">{relDay(selected)}</p>
                <h3 className="font-serif text-lg">{fmtLong(selected)}</h3>
              </div>
              <button className="btn-soft px-3 text-xs" onClick={() => { setEditing(null); setFormOpen(true); }}><Plus className="h-4 w-4" />Add</button>
            </div>
            {selTasks.length + selRev.length + selTargets.length === 0 ? <p className="text-sm text-ink-faint">Nothing planned for this day.</p> : (
              <div className="space-y-3">
                {selTasks.length > 0 && <ul className="space-y-2">{selTasks.map((x) => <TaskItem key={x.id} task={x} compact onEdit={(tk) => { setEditing(tk); setFormOpen(true); }} />)}</ul>}
                {selRev.length > 0 && (
                  <div>
                    <div className="label">Revision due</div>
                    <ul className="space-y-1">{selRev.map((id) => <li key={id} className="flex items-center gap-2 rounded-xl bg-lavender-100/60 px-3 py-2 text-sm"><RefreshCcw className="h-3.5 w-3.5 text-lavender-600" />{conceptName(id)}<span className="ml-auto text-xs text-ink-faint">{subjectShort(CONCEPT_BY_ID.get(id)?.subjectId)}</span></li>)}</ul>
                    <Link to="/revision" className="mt-2 inline-block text-xs text-bloom-600 hover:underline">Open Revision Center →</Link>
                  </div>
                )}
                {selTargets.length > 0 && (
                  <div>
                    <div className="label">Target completion</div>
                    <ul className="space-y-1">{selTargets.map((id) => <li key={id} className="flex items-center gap-2 rounded-xl bg-peach-100/60 px-3 py-2 text-sm"><Flag className="h-3.5 w-3.5 text-[#b0603c]" />{conceptName(id)}</li>)}</ul>
                  </div>
                )}
              </div>
            )}
          </Glass>
          <Glass className="p-5">
            <h3 className="section-title mb-3 text-lg">Upcoming deadlines</h3>
            {upcoming.length === 0 ? <p className="text-sm text-ink-faint">No deadlines in the next two weeks. Set target dates on concepts or plan mock tests.</p> : (
              <ul className="space-y-2">
                {upcoming.map((u, i) => (
                  <li key={i} className="flex items-center gap-3 text-sm">
                    <span className="w-16 shrink-0 text-xs text-ink-faint">{relDay(u.date)}</span>
                    <span className="min-w-0 flex-1 truncate">{u.label}</span>
                    <span className="chip bg-white/80 text-ink-soft">{u.kind}</span>
                  </li>
                ))}
              </ul>
            )}
          </Glass>
        </div>
      </div>
      <TaskForm open={formOpen} onClose={() => setFormOpen(false)} task={editing} defaultDate={selected} />
    </div>
  );
}
