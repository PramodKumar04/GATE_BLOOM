import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CalendarDays, Check, NotebookPen, Plus, Repeat } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ConceptSelect, SubjectSelect } from '../components/TaskParts';
import { EmptyState, Field, Glass, Modal, PageHeader, Segmented, Stat } from '../components/ui';
import { ALL_CONCEPTS, CONCEPT_BY_ID, subjectName, type Concept } from '../data/syllabus';
import { addDays, diffDays, fmtDate, relDay, today } from '../lib/date';
import { revisionItems } from '../lib/stats';
import { cn } from '../lib/utils';
import { REVISION_INTERVALS, useStore } from '../store';
import type { ConceptState } from '../store/types';
import { useUI } from '../store/ui';
import { ConceptModal } from './Syllabus';

type Tab = 'due' | 'upcoming' | 'weak' | 'mistakes';

function Stages({ count }: { count: number }) {
  return (
    <div className="flex gap-1" aria-label={`${count} of 5 revisions`}>
      {[0, 1, 2, 3, 4].map((i) => <span key={i} className={cn('h-1.5 w-4 rounded-full', i < count ? 'bg-bloom-400' : 'bg-bloom-100')} />)}
    </div>
  );
}

function RevisionRow({ c, st, onOpen }: { c: Concept; st: ConceptState; onOpen: (id: string) => void }) {
  const complete = useStore((s) => s.completeRevision);
  const patch = useStore((s) => s.patchConcept);
  const { toast, petalBurst } = useUI();
  const d = st.nextRevision ? diffDays(st.nextRevision, today()) : 0;
  const count = st.revisionCount ?? 0;
  return (
    <motion.li layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 30 }} className={cn('flex flex-wrap items-center gap-3 rounded-2xl border bg-white/60 p-3.5', d < 0 ? 'border-bloom-200' : 'border-white/70')}>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <button className="text-left text-sm font-medium text-ink hover:text-bloom-600" onClick={() => onOpen(c.id)}>{c.name}</button>
          {st.weak && <span className="chip bg-peach-100 text-peach-600">weak</span>}
          {d < 0 && <span className="chip bg-bloom-100 text-bloom-700">{-d}d overdue</span>}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-ink-faint">
          <span>{subjectName(c.subjectId)}</span>
          <span>Last: {st.lastRevised ? fmtDate(st.lastRevised) : 'never'}</span>
          <Stages count={count} />
        </div>
        {st.revisionNotes && <p className="mt-1 text-xs text-ink-soft">{st.revisionNotes}</p>}
      </div>
      <input type="date" className="field w-40 py-1.5 text-xs" value={st.nextRevision ?? ''} onChange={(e) => patch(c.id, { nextRevision: e.target.value || undefined })} aria-label="Next revision date" />
      <button className="btn-icon" onClick={() => onOpen(c.id)} aria-label="Notes"><NotebookPen className="h-4 w-4" /></button>
      <button className="btn-primary px-3.5 py-1.5 text-xs" onClick={() => {
        complete(c.id);
        const gap = REVISION_INTERVALS[Math.min(count + 1, REVISION_INTERVALS.length - 1)];
        toast(`Revised! Next review in ${gap} day${gap > 1 ? 's' : ''} 🌸`);
        if (count + 1 === 5) petalBurst();
      }}><Check className="h-3.5 w-3.5" />Revised</button>
    </motion.li>
  );
}

function AddRevision({ open, onClose }: { open: boolean; onClose: () => void }) {
  const patch = useStore((s) => s.patchConcept);
  const toast = useUI((s) => s.toast);
  const [subjectId, setSubjectId] = useState<string>();
  const [conceptId, setConceptId] = useState<string>();
  const [date, setDate] = useState(today());
  const [notes, setNotes] = useState('');
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!conceptId) return;
    patch(conceptId, { forRevision: true, nextRevision: date, revisionNotes: notes || undefined });
    toast('Scheduled for revision');
    setConceptId(undefined); setNotes('');
    onClose();
  };
  return (
    <Modal open={open} onClose={onClose} title="Schedule a revision">
      <form onSubmit={save} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Subject"><SubjectSelect allowEmpty={false} value={subjectId ?? ''} onChange={(v) => { setSubjectId(v); setConceptId(undefined); }} /></Field>
          <Field label="Topic"><ConceptSelect subjectId={subjectId} value={conceptId} onChange={(v) => setConceptId(v || undefined)} /></Field>
        </div>
        <Field label="Revise on"><input type="date" className="field" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field label="Revision notes"><textarea className="field" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="What to focus on when revising" /></Field>
        <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={!conceptId}>Schedule</button></div>
      </form>
    </Modal>
  );
}

export default function Revision() {
  const concepts = useStore((s) => s.concepts);
  const mistakes = useStore((s) => s.mistakes);
  const [tab, setTab] = useState<Tab>('due');
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const t = today();

  const items = useMemo(() => revisionItems(concepts).sort((a, b) => a.state.nextRevision!.localeCompare(b.state.nextRevision!)), [concepts]);
  const due = items.filter((i) => i.state.nextRevision! <= t);
  const overdue = due.filter((i) => i.state.nextRevision! < t);
  const upcoming = items.filter((i) => i.state.nextRevision! > t);
  const weak = useMemo(() => ALL_CONCEPTS.filter((c) => concepts[c.id]?.weak || concepts[c.id]?.difficult), [concepts]);
  const totalRevisions = Object.values(concepts).reduce((a, c) => a + (c.revisionCount ?? 0), 0);
  const repeated = useMemo(() => {
    const m = new Map<string, { label: string; subjectId?: string; count: number; cats: Set<string> }>();
    for (const x of mistakes) {
      const key = `${x.subjectId ?? ''}|${(x.topic ?? '').toLowerCase()}`;
      const e = m.get(key) ?? { label: x.topic || 'General', subjectId: x.subjectId, count: 0, cats: new Set<string>() };
      e.count++; e.cats.add(x.category);
      m.set(key, e);
    }
    return [...m.values()].filter((e) => e.count >= 2).sort((a, b) => b.count - a.count);
  }, [mistakes]);

  // 14-day strip
  const strip = Array.from({ length: 14 }, (_, i) => {
    const d = addDays(t, i);
    return { d, n: items.filter((x) => (i === 0 ? x.state.nextRevision! <= d : x.state.nextRevision === d)).length };
  });
  const grouped = useMemo(() => {
    const g = new Map<string, typeof upcoming>();
    upcoming.forEach((i) => { const k = i.state.nextRevision!; g.set(k, [...(g.get(k) ?? []), i]); });
    return [...g.entries()];
  }, [upcoming]);

  return (
    <div>
      <PageHeader eyebrow="Spaced repetition" title="Revision Center" subtitle={`Finished concepts return for review after ${REVISION_INTERVALS.slice(0, 5).join(', ')} days — so they stay with you until exam day.`} action={<button className="btn-primary" onClick={() => setAdding(true)}><Plus className="h-4 w-4" />Schedule revision</button>} />

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Due today" value={due.length - overdue.length} icon={<CalendarDays className="h-4 w-4" />} />
        <Stat label="Overdue" value={overdue.length} icon={<AlertTriangle className="h-4 w-4" />} />
        <Stat label="Upcoming" value={upcoming.length} icon={<Repeat className="h-4 w-4" />} />
        <Stat label="Revisions done" value={totalRevisions} icon={<Check className="h-4 w-4" />} />
      </div>

      <Glass className="no-scrollbar mb-5 flex gap-2 overflow-x-auto p-3">
        {strip.map((s, i) => (
          <div key={s.d} className={cn('flex min-w-[62px] flex-col items-center rounded-2xl px-2 py-2.5 text-center', i === 0 ? 'bg-white shadow-soft' : 'bg-white/40')}>
            <span className="text-[10px] uppercase tracking-wider text-ink-faint">{i === 0 ? 'Today' : fmtDate(s.d, { weekday: 'short' })}</span>
            <span className="font-serif text-lg">{fmtDate(s.d, { day: 'numeric' })}</span>
            <span className={cn('mt-1 h-5 min-w-[20px] rounded-full px-1.5 text-[11px] font-medium leading-5', s.n ? 'bg-bloom-400 text-white' : 'text-ink-faint')}>{s.n || '·'}</span>
          </div>
        ))}
      </Glass>

      <div className="mb-4">
        <Segmented value={tab} onChange={setTab} size="sm" options={[
          { value: 'due', label: `Due (${due.length})` }, { value: 'upcoming', label: `Upcoming (${upcoming.length})` },
          { value: 'weak', label: `Weak (${weak.length})` }, { value: 'mistakes', label: `Repeated mistakes (${repeated.length})` },
        ]} />
      </div>

      <Glass className="p-5">
        {tab === 'due' && (due.length === 0 ? (
          <EmptyState icon="leaf" title="Nothing due right now" text="When you complete a concept in your syllabus, it will come back here for review at just the right time." />
        ) : (
          <ul className="space-y-2"><AnimatePresence>{due.map(({ concept, state }) => <RevisionRow key={concept.id} c={concept} st={state} onOpen={setOpenId} />)}</AnimatePresence></ul>
        ))}
        {tab === 'upcoming' && (grouped.length === 0 ? (
          <EmptyState icon="leaf" title="No upcoming revisions" text="Mark concepts complete or schedule a revision to build your review calendar." />
        ) : (
          <div className="space-y-5">
            {grouped.map(([d, list]) => (
              <div key={d}>
                <h3 className="mb-2 text-xs font-medium uppercase tracking-wider text-ink-faint">{relDay(d)} · {fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short' })}</h3>
                <ul className="space-y-2">{list.map(({ concept, state }) => <RevisionRow key={concept.id} c={concept} st={state} onOpen={setOpenId} />)}</ul>
              </div>
            ))}
          </div>
        ))}
        {tab === 'weak' && (weak.length === 0 ? (
          <EmptyState icon="sprout" title="No weak topics marked" text="Use the ⚠ button in your syllabus to flag topics that need extra love." />
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {weak.map((c) => {
              const st = concepts[c.id];
              return (
                <li key={c.id}>
                  <button onClick={() => setOpenId(c.id)} className="w-full rounded-2xl bg-white/60 p-3.5 text-left transition hover:bg-white">
                    <div className="text-sm font-medium">{c.name}</div>
                    <div className="mt-1 flex flex-wrap gap-1.5 text-xs text-ink-faint">
                      {subjectName(c.subjectId)}
                      {st.weak && <span className="chip bg-peach-100 text-peach-600">weak</span>}
                      {st.difficult && <span className="chip bg-bloom-100 text-bloom-700">difficult</span>}
                      {st.nextRevision && <span className="chip bg-lavender-100 text-lavender-600">revise {relDay(st.nextRevision).toLowerCase()}</span>}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        ))}
        {tab === 'mistakes' && (repeated.length === 0 ? (
          <EmptyState icon="target" title="No repeated mistakes" text="Topics where you log two or more mistakes (in PYQs or mocks) will gather here." />
        ) : (
          <ul className="space-y-2">
            {repeated.map((r) => (
              <li key={r.label + r.subjectId} className="flex items-center gap-3 rounded-2xl bg-white/60 p-3.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-bloom-100 font-serif text-lg text-bloom-700">{r.count}</span>
                <div className="flex-1">
                  <div className="text-sm font-medium">{r.label}</div>
                  <div className="text-xs text-ink-faint">{subjectName(r.subjectId)} · {[...r.cats].join(', ')}</div>
                </div>
              </li>
            ))}
          </ul>
        ))}
      </Glass>
      <ConceptModal id={openId && CONCEPT_BY_ID.has(openId) ? openId : null} onClose={() => setOpenId(null)} />
      <AddRevision open={adding} onClose={() => setAdding(false)} />
    </div>
  );
}
