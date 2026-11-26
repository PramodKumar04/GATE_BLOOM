import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CalendarDays, ChevronDown, Flame, NotebookPen, RefreshCcw, Search, StickyNote } from 'lucide-react';
import { memo, useMemo, useState } from 'react';
import { TaskCheck } from '../components/TaskParts';
import { Counter, Field, Glass, Modal, NamedIcon, PageHeader, priorityChip, ProgressBar, ProgressRing, Segmented, Toggle } from '../components/ui';
import { CONCEPT_BY_ID, SUBJECTS, type Concept, type Subject, type Topic } from '../data/syllabus';
import { fmtDate, fmtMinutes, today } from '../lib/date';
import { overallProgress, subjectStats, topicStats } from '../lib/stats';
import { cn, sum } from '../lib/utils';
import { useStore } from '../store';
import type { ConceptState, ConceptStatus } from '../store/types';
import { useUI } from '../store/ui';

export const STATUS_META: Record<ConceptStatus, { label: string; cls: string }> = {
  not_started: { label: 'Not started', cls: 'bg-white/80 text-ink-faint' },
  in_progress: { label: 'In progress', cls: 'bg-peach-100 text-[#b0603c]' },
  completed: { label: 'Completed', cls: 'bg-sage-100 text-sage-600' },
  needs_revision: { label: 'Needs revision', cls: 'bg-lavender-100 text-lavender-600' },
};

type Filter = 'all' | 'pending' | 'in_progress' | 'weak' | 'revision';

function matches(c: Concept, st: ConceptState | undefined, filter: Filter, q: string) {
  if (q && !c.name.toLowerCase().includes(q)) return false;
  switch (filter) {
    case 'pending': return !st || st.status === 'not_started' || st.status === 'in_progress';
    case 'in_progress': return st?.status === 'in_progress';
    case 'weak': return !!(st?.weak || st?.difficult);
    case 'revision': return !!(st?.forRevision || st?.status === 'needs_revision');
    default: return true;
  }
}

const ConceptRow = memo(function ConceptRow({ c, st, onOpen }: { c: Concept; st?: ConceptState; onOpen: (id: string) => void }) {
  const setStatus = useStore((s) => s.setConceptStatus);
  const patch = useStore((s) => s.patchConcept);
  const toast = useUI((s) => s.toast);
  const status = st?.status ?? 'not_started';
  const done = status === 'completed' || status === 'needs_revision';
  return (
    <li className={cn('flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-xl px-2.5 py-2 transition-colors hover:bg-white/60', done && 'bg-sage-100/30')}>
      <TaskCheck done={done} label={c.name} onToggle={() => { setStatus(c.id, done ? 'not_started' : 'completed'); if (!done) toast(`${c.name} — complete 🌸`); }} />
      <button className={cn('min-w-0 flex-1 text-left text-sm', done ? 'text-ink-soft' : 'text-ink')} onClick={() => onOpen(c.id)}>
        {c.name}
        <span className="ml-2 inline-flex gap-1 align-middle">
          {st?.notes && <StickyNote className="inline h-3.5 w-3.5 text-bloom-300" aria-label="Has notes" />}
          {st?.weak && <AlertTriangle className="inline h-3.5 w-3.5 text-[#d9895d]" aria-label="Weak" />}
          {st?.difficult && <Flame className="inline h-3.5 w-3.5 text-bloom-400" aria-label="Difficult" />}
          {(st?.revisionCount ?? 0) > 0 && <span className="chip bg-lavender-100 px-1.5 text-lavender-600">×{st!.revisionCount}</span>}
          {st?.targetDate && !done && <span className="chip bg-white/80 px-1.5 text-ink-faint"><CalendarDays className="h-3 w-3" />{fmtDate(st.targetDate)}</span>}
        </span>
      </button>
      <div className="flex items-center gap-1">
        <select
          aria-label={`Status of ${c.name}`}
          className={cn('chip cursor-pointer appearance-none border-0 py-1 pr-2 focus:ring-2 focus:ring-bloom-200', STATUS_META[status].cls)}
          value={status}
          onChange={(e) => setStatus(c.id, e.target.value as ConceptStatus)}
        >
          {Object.entries(STATUS_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <button className={cn('btn-icon h-8 w-8', st?.weak && 'text-[#d9895d]')} aria-pressed={!!st?.weak} onClick={() => patch(c.id, { weak: !st?.weak })} title="Mark as weak" aria-label="Mark as weak"><AlertTriangle className="h-4 w-4" /></button>
        <button className={cn('btn-icon h-8 w-8', st?.forRevision && 'text-lavender-600')} aria-pressed={!!st?.forRevision} onClick={() => { const on = !st?.forRevision; patch(c.id, { forRevision: on, nextRevision: on ? st?.nextRevision ?? today() : st?.status === 'completed' ? st?.nextRevision : undefined }); if (on) toast('Added to revision'); }} title="Mark for revision" aria-label="Mark for revision"><RefreshCcw className="h-4 w-4" /></button>
        <button className="btn-icon h-8 w-8" onClick={() => onOpen(c.id)} title="Notes & details" aria-label="Notes and details"><NotebookPen className="h-4 w-4" /></button>
      </div>
    </li>
  );
});

function TopicBlock({ topic, filter, q, onOpen, forceOpen }: { topic: Topic; filter: Filter; q: string; onOpen: (id: string) => void; forceOpen: boolean }) {
  const concepts = useStore((s) => s.concepts);
  const setStatus = useStore((s) => s.setConceptStatus);
  const [open, setOpen] = useState(false);
  const st = topicStats(topic.concepts.map((c) => c.id), concepts);
  const visible = topic.concepts.filter((c) => matches(c, concepts[c.id], filter, q));
  if (!visible.length) return null;
  const isOpen = open || forceOpen;
  return (
    <div className="rounded-2xl bg-white/40">
      <button className="flex w-full items-center gap-3 px-4 py-3 text-left" onClick={() => setOpen(!open)} aria-expanded={isOpen}>
        <motion.span animate={{ rotate: isOpen ? 180 : 0 }}><ChevronDown className="h-4 w-4 text-ink-faint" /></motion.span>
        <span className="flex-1 text-sm font-medium text-ink">{topic.name}</span>
        <span className="text-xs text-ink-faint">{st.done}/{st.total}</span>
        <div className="hidden w-24 shrink-0 sm:block"><ProgressBar value={st.percent} height="h-1.5" /></div>
      </button>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <ul className="space-y-0.5 px-2 pb-2">
              {visible.map((c) => <ConceptRow key={c.id} c={c} st={concepts[c.id]} onOpen={onOpen} />)}
            </ul>
            {st.done < st.total && (
              <div className="px-4 pb-3">
                <button className="text-xs text-bloom-600 hover:underline" onClick={() => topic.concepts.forEach((c) => { const s = concepts[c.id]?.status; if (s !== 'completed' && s !== 'needs_revision') setStatus(c.id, 'completed'); })}>
                  Mark whole topic complete
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function SubjectCard({ subject, filter, q, onOpen }: { subject: Subject; filter: Filter; q: string; onOpen: (id: string) => void }) {
  const concepts = useStore((s) => s.concepts);
  const sessions = useStore((s) => s.sessions);
  const [open, setOpen] = useState(false);
  const st = subjectStats(subject, concepts, sessions);
  const anyVisible = subject.topics.some((t) => t.concepts.some((c) => matches(c, concepts[c.id], filter, q)));
  if (!anyVisible) return null;
  const filtering = filter !== 'all' || q.length > 0;
  const isOpen = open || filtering;
  return (
    <Glass className={cn('overflow-hidden transition-shadow', st.percent === 100 && 'shadow-glow')}>
      <button className="flex w-full flex-col gap-4 p-5 text-left sm:flex-row sm:items-center" onClick={() => setOpen(!open)} aria-expanded={isOpen}>
        <div className="flex flex-1 items-center gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-soft" style={{ background: `linear-gradient(135deg, ${subject.color}cc, ${subject.color})` }}>
            <NamedIcon name={subject.icon} className="h-6 w-6" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-serif text-lg text-ink">{subject.name}</h3>
              <span className={cn('chip', priorityChip[subject.priority])}>{subject.priority}</span>
              <span className={cn('chip', st.status === 'Completed' ? 'bg-sage-100 text-sage-600' : st.status === 'In progress' ? 'bg-peach-100 text-[#b0603c]' : 'bg-white/80 text-ink-faint')}>{st.status}</span>
            </div>
            <div className="mt-2 flex items-center gap-3">
              <ProgressBar value={st.percent} className="max-w-xs" />
              <span className="text-sm font-medium text-bloom-600">{st.percent}%</span>
            </div>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4 text-center sm:w-72">
          <div><div className="font-serif text-lg">{st.done}<span className="text-sm text-ink-faint">/{st.total}</span></div><div className="text-[10px] uppercase tracking-wider text-ink-faint">concepts</div></div>
          <div><div className="font-serif text-lg">{subject.estHours}h</div><div className="text-[10px] uppercase tracking-wider text-ink-faint">estimated</div></div>
          <div><div className="font-serif text-lg">{fmtMinutes(st.minutes)}</div><div className="text-[10px] uppercase tracking-wider text-ink-faint">studied</div></div>
        </div>
        <motion.span animate={{ rotate: isOpen ? 180 : 0 }} className="hidden sm:block"><ChevronDown className="h-5 w-5 text-ink-faint" /></motion.span>
      </button>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="space-y-2 px-4 pb-5">
              {subject.topics.map((t) => <TopicBlock key={t.id} topic={t} filter={filter} q={q} onOpen={onOpen} forceOpen={filtering} />)}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Glass>
  );
}

export function ConceptModal({ id, onClose }: { id: string | null; onClose: () => void }) {
  const concepts = useStore((s) => s.concepts);
  const sessions = useStore((s) => s.sessions);
  const patch = useStore((s) => s.patchConcept);
  const setStatus = useStore((s) => s.setConceptStatus);
  const completeRevision = useStore((s) => s.completeRevision);
  const toast = useUI((s) => s.toast);
  const c = id ? CONCEPT_BY_ID.get(id) : undefined;
  const st: ConceptState = (id && concepts[id]) || { status: 'not_started' };
  const minutes = id ? sum(sessions.filter((s) => s.conceptId === id).map((s) => s.minutes)) : 0;
  const subject = c ? SUBJECTS.find((s) => s.id === c.subjectId) : undefined;
  return (
    <Modal open={!!c} onClose={onClose} title={c?.name ?? ''}>
      {c && id && (
        <div className="space-y-5">
          <p className="-mt-3 text-xs text-ink-faint">{subject?.name}</p>
          <Segmented size="sm" value={st.status} onChange={(v) => setStatus(id, v)} options={Object.entries(STATUS_META).map(([k, v]) => ({ value: k as ConceptStatus, label: v.label }))} />
          <Field label="Notes"><textarea className="field min-h-[110px]" value={st.notes ?? ''} onChange={(e) => patch(id, { notes: e.target.value })} placeholder="Key formulas, tricks, things to remember…" /></Field>
          <Field label="Revision notes"><textarea className="field" value={st.revisionNotes ?? ''} onChange={(e) => patch(id, { revisionNotes: e.target.value })} placeholder="What to focus on next time you revise" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Target completion"><input type="date" className="field" value={st.targetDate ?? ''} onChange={(e) => patch(id, { targetDate: e.target.value || undefined })} /></Field>
            <Field label="Next revision"><input type="date" className="field" value={st.nextRevision ?? ''} onChange={(e) => patch(id, { nextRevision: e.target.value || undefined })} /></Field>
          </div>
          <div className="rounded-2xl bg-white/50 px-4 py-1">
            <Toggle label="Weak topic" checked={!!st.weak} onChange={(v) => patch(id, { weak: v })} />
            <Toggle label="Difficult" checked={!!st.difficult} onChange={(v) => patch(id, { difficult: v })} />
            <Toggle label="Marked for revision" checked={!!st.forRevision} onChange={(v) => patch(id, { forRevision: v, nextRevision: v ? st.nextRevision ?? today() : st.nextRevision })} />
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl bg-white/50 p-3"><div className="font-serif text-xl">{st.revisionCount ?? 0}</div><div className="text-[10px] uppercase tracking-wider text-ink-faint">revisions</div></div>
            <div className="rounded-2xl bg-white/50 p-3"><div className="font-serif text-xl">{st.lastRevised ? fmtDate(st.lastRevised) : '—'}</div><div className="text-[10px] uppercase tracking-wider text-ink-faint">last revised</div></div>
            <div className="rounded-2xl bg-white/50 p-3"><div className="font-serif text-xl">{fmtMinutes(minutes)}</div><div className="text-[10px] uppercase tracking-wider text-ink-faint">time spent</div></div>
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <button className="btn-soft" onClick={() => { completeRevision(id); toast('Revision logged 🌸'); }}><RefreshCcw className="h-4 w-4" />Log a revision</button>
            <button className="btn-primary" onClick={onClose}>Done</button>
          </div>
        </div>
      )}
    </Modal>
  );
}

export default function Syllabus() {
  const concepts = useStore((s) => s.concepts);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const prog = overallProgress(concepts);
  const q = query.trim().toLowerCase();
  const counts = useMemo(() => {
    const v = Object.values(concepts);
    return { weak: v.filter((x) => x.weak || x.difficult).length, rev: v.filter((x) => x.forRevision || x.status === 'needs_revision').length, prog: v.filter((x) => x.status === 'in_progress').length };
  }, [concepts]);

  return (
    <div>
      <PageHeader eyebrow="GATE CSE 2027" title="My Syllabus" subtitle="Every concept, one checkbox at a time. Tap a concept for notes, target dates and revision details." />
      <Glass className="mb-6 flex flex-col gap-6 p-6 sm:flex-row sm:items-center">
        <ProgressRing value={prog.exact} size={130} stroke={11}>
          <span className="font-serif text-3xl"><Counter value={prog.percent} suffix="%" /></span>
          <span className="text-[10px] uppercase tracking-wider text-ink-faint">complete</span>
        </ProgressRing>
        <div className="grid flex-1 grid-cols-2 gap-4 sm:grid-cols-4">
          <div><div className="font-serif text-2xl">{prog.done}<span className="text-base text-ink-faint">/{prog.total}</span></div><div className="text-xs text-ink-faint">concepts complete</div></div>
          <div><div className="font-serif text-2xl">{counts.prog}</div><div className="text-xs text-ink-faint">in progress</div></div>
          <div><div className="font-serif text-2xl">{counts.rev}</div><div className="text-xs text-ink-faint">marked for revision</div></div>
          <div><div className="font-serif text-2xl">{counts.weak}</div><div className="text-xs text-ink-faint">weak or difficult</div></div>
        </div>
      </Glass>

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
          <input className="field pl-10" placeholder="Search concepts…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search concepts" />
        </div>
        <Segmented size="sm" value={filter} onChange={setFilter} options={[
          { value: 'all', label: 'All' }, { value: 'pending', label: 'Pending' }, { value: 'in_progress', label: 'In progress' },
          { value: 'weak', label: 'Weak' }, { value: 'revision', label: 'Revision' },
        ]} />
      </div>

      <div className="space-y-4">
        {SUBJECTS.map((s) => <SubjectCard key={s.id} subject={s} filter={filter} q={q} onOpen={setOpenId} />)}
      </div>
      <ConceptModal id={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}
