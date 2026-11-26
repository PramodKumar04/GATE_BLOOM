import { ClipboardCheck, Pencil, Plus, Trash2, TrendingUp, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { axisProps, ChartCard, gridProps, Legend, SERIES, SoftTooltip } from '../components/charts';
import { SubjectSelect } from '../components/TaskParts';
import { EmptyState, Field, Glass, Modal, PageHeader, ProgressBar, Stat } from '../components/ui';
import { SUBJECTS, subjectName, subjectShort } from '../data/syllabus';
import { fmtDate, today } from '../lib/date';
import { cn, pct } from '../lib/utils';
import { useStore } from '../store';
import type { MockTest } from '../store/types';
import { useUI } from '../store/ui';

type Draft = Omit<MockTest, 'id'>;
const blank = (): Draft => ({ name: '', date: today(), marks: 0, outOf: 100, attempted: 0, correct: 0, incorrect: 0, timeMgmt: 3, subjects: [] });
const scorePct = (m: MockTest) => (m.outOf > 0 ? Math.round((m.marks / m.outOf) * 1000) / 10 : 0);

function MockForm({ open, onClose, mock }: { open: boolean; onClose: () => void; mock?: MockTest | null }) {
  const add = useStore((s) => s.addMock);
  const update = useStore((s) => s.updateMock);
  const toast = useUI((s) => s.toast);
  const [d, setD] = useState<Draft>(blank());
  useEffect(() => { if (open) setD(mock ? { ...mock, subjects: [...mock.subjects] } : blank()); }, [open, mock]);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!d.name.trim()) return;
    const payload = { ...d, name: d.name.trim(), subjects: d.subjects.filter((s) => s.subjectId) };
    if (mock) update(mock.id, payload); else add(payload);
    toast(mock ? 'Mock updated' : 'Mock test recorded. Brave work 🌸');
    onClose();
  };
  return (
    <Modal open={open} onClose={onClose} title={mock ? 'Edit mock test' : 'Record a mock test'} wide>
      <form onSubmit={save} className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Field label="Test name" className="col-span-2"><input className="field" value={d.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Full-length Mock 3" required /></Field>
          <Field label="Date"><input type="date" className="field" value={d.date} onChange={(e) => set('date', e.target.value)} /></Field>
          <Field label="Time management (1–5)"><input type="range" min={1} max={5} value={d.timeMgmt} onChange={(e) => set('timeMgmt', Number(e.target.value))} className="mt-3 w-full accent-bloom-500" aria-valuetext={`${d.timeMgmt} of 5`} /></Field>
          <Field label="Marks obtained"><input type="number" step={0.01} className="field" value={d.marks} onChange={(e) => set('marks', Number(e.target.value))} /></Field>
          <Field label="Out of"><input type="number" min={1} className="field" value={d.outOf} onChange={(e) => set('outOf', Number(e.target.value))} /></Field>
          <Field label="Attempted"><input type="number" min={0} className="field" value={d.attempted} onChange={(e) => set('attempted', Number(e.target.value))} /></Field>
          <Field label="Correct"><input type="number" min={0} className="field" value={d.correct} onChange={(e) => set('correct', Number(e.target.value))} /></Field>
          <Field label="Incorrect"><input type="number" min={0} className="field" value={d.incorrect} onChange={(e) => set('incorrect', Number(e.target.value))} /></Field>
        </div>
        <div className="rounded-2xl bg-white/50 p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="label mb-0">Subject-wise performance</span>
            <button type="button" className="btn-soft px-3 py-1 text-xs" onClick={() => set('subjects', [...d.subjects, { subjectId: SUBJECTS[0].id, marks: 0, outOf: 10 }])}><Plus className="h-3.5 w-3.5" />Add subject</button>
          </div>
          <div className="space-y-2">
            {d.subjects.map((s, i) => (
              <div key={i} className="flex items-center gap-2">
                <SubjectSelect allowEmpty={false} className="flex-1" value={s.subjectId} onChange={(v) => set('subjects', d.subjects.map((x, j) => (j === i ? { ...x, subjectId: v } : x)))} />
                <input type="number" step={0.01} className="field w-20" aria-label="Marks" value={s.marks} onChange={(e) => set('subjects', d.subjects.map((x, j) => (j === i ? { ...x, marks: Number(e.target.value) } : x)))} />
                <span className="text-ink-faint">/</span>
                <input type="number" min={1} className="field w-20" aria-label="Out of" value={s.outOf} onChange={(e) => set('subjects', d.subjects.map((x, j) => (j === i ? { ...x, outOf: Number(e.target.value) } : x)))} />
                <button type="button" className="btn-icon" onClick={() => set('subjects', d.subjects.filter((_, j) => j !== i))} aria-label="Remove"><X className="h-4 w-4" /></button>
              </div>
            ))}
          </div>
        </div>
        <Field label="Mistakes"><textarea className="field" value={d.mistakes ?? ''} onChange={(e) => set('mistakes', e.target.value)} placeholder="Silly errors, unattempted sections, traps you fell into…" /></Field>
        <Field label="Analysis notes"><textarea className="field min-h-[90px]" value={d.analysis ?? ''} onChange={(e) => set('analysis', e.target.value)} placeholder="What went well? What will you change next time?" /></Field>
        <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary">{mock ? 'Save' : 'Record mock'}</button></div>
      </form>
    </Modal>
  );
}

export default function Mocks() {
  const mocks = useStore((s) => s.mocks);
  const del = useStore((s) => s.deleteMock);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<MockTest | null>(null);
  const [viewing, setViewing] = useState<MockTest | null>(null);
  const sorted = useMemo(() => [...mocks].sort((a, b) => a.date.localeCompare(b.date)), [mocks]);
  const series = sorted.map((m, i) => ({ name: `#${i + 1}`, label: `${m.name} · ${fmtDate(m.date)}`, score: scorePct(m), accuracy: pct(m.correct, m.correct + m.incorrect) }));
  const best = sorted.reduce((b, m) => Math.max(b, scorePct(m)), 0);
  const avg = sorted.length ? Math.round(sorted.reduce((a, m) => a + scorePct(m), 0) / sorted.length) : 0;
  const trend = sorted.length >= 2 ? scorePct(sorted[sorted.length - 1]) - scorePct(sorted[sorted.length - 2]) : 0;
  const totC = sorted.reduce((a, m) => a + m.correct, 0), totI = sorted.reduce((a, m) => a + m.incorrect, 0);

  const subjectAvg = useMemo(() => {
    const m = new Map<string, { s: number; n: number }>();
    for (const t of mocks) for (const s of t.subjects) {
      const e = m.get(s.subjectId) ?? { s: 0, n: 0 };
      e.s += s.outOf > 0 ? (s.marks / s.outOf) * 100 : 0; e.n++;
      m.set(s.subjectId, e);
    }
    return [...m.entries()].map(([id, e]) => ({ name: subjectShort(id), full: subjectName(id), avg: Math.round(e.s / e.n) })).sort((a, b) => a.avg - b.avg);
  }, [mocks]);

  const edit = (m: MockTest) => { setEditing(m); setViewing(null); setFormOpen(true); };

  return (
    <div>
      <PageHeader eyebrow="Exam rehearsal" title="Mock Tests" subtitle="Every mock is practice for the real day. The score matters less than what you learn from it."
        action={<button className="btn-primary" onClick={() => { setEditing(null); setFormOpen(true); }}><Plus className="h-4 w-4" />Record mock</button>} />

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Mocks taken" value={mocks.length} icon={<ClipboardCheck className="h-4 w-4" />} />
        <Stat label="Best score" value={mocks.length ? `${best}%` : '—'} />
        <Stat label="Average" value={mocks.length ? `${avg}%` : '—'} hint={sorted.length >= 2 ? `${trend >= 0 ? '▲' : '▼'} ${Math.abs(Math.round(trend * 10) / 10)} pts vs previous` : undefined} icon={<TrendingUp className="h-4 w-4" />} />
        <Stat label="Accuracy" value={totC + totI ? `${pct(totC, totC + totI)}%` : '—'} />
      </div>

      <div className="mb-5 grid gap-5 lg:grid-cols-3">
        <ChartCard className="lg:col-span-2" title="Score progression" subtitle="Score and accuracy, in percent, test by test" empty={series.length < 2} emptyText="Record at least two mock tests to see your progression."
          legend={<Legend items={[{ label: 'Score %', color: SERIES[0] }, { label: 'Accuracy %', color: SERIES[1] }]} />}
          table={{ head: ['Test', 'Score %', 'Accuracy %'], rows: series.map((s) => [s.label, s.score, s.accuracy]) }}>
          <ResponsiveContainer>
            <LineChart data={series} margin={{ top: 8, right: 12 }}>
              <CartesianGrid {...gridProps} />
              <XAxis dataKey="name" {...axisProps} />
              <YAxis {...axisProps} width={32} domain={[0, 100]} />
              <Tooltip content={<SoftTooltip unit="%" labelFmt={(l) => series.find((s) => s.name === l)?.label ?? l} />} cursor={{ stroke: '#ecc6d4' }} />
              <Line type="monotone" dataKey="score" name="Score" stroke={SERIES[0]} strokeWidth={2} dot={{ r: 4, strokeWidth: 2, stroke: '#fff', fill: SERIES[0] }} activeDot={{ r: 6 }} />
              <Line type="monotone" dataKey="accuracy" name="Accuracy" stroke={SERIES[1]} strokeWidth={2} dot={{ r: 4, strokeWidth: 2, stroke: '#fff', fill: SERIES[1] }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Subject weaknesses" subtitle="Average % across mocks — lowest first" empty={!subjectAvg.length} emptyText="Add subject-wise marks to your mocks to find weak subjects."
          table={{ head: ['Subject', 'Average %'], rows: subjectAvg.map((s) => [s.full, s.avg]) }}>
          <ResponsiveContainer>
            <BarChart data={subjectAvg} layout="vertical">
              <CartesianGrid {...gridProps} horizontal={false} vertical />
              <XAxis type="number" domain={[0, 100]} {...axisProps} />
              <YAxis type="category" dataKey="name" {...axisProps} width={44} />
              <Tooltip content={<SoftTooltip unit="%" />} cursor={{ fill: 'rgba(244,178,202,0.15)' }} />
              <Bar dataKey="avg" name="Average" fill={SERIES[0]} radius={[0, 4, 4, 0]} maxBarSize={14} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <Glass className="p-5">
        <h2 className="section-title mb-3">All mock tests</h2>
        {mocks.length === 0 ? (
          <EmptyState icon="clipboard" title="No mocks yet" text="Your first mock is a milestone in itself. Record it here when you’re ready." />
        ) : (
          <ul className="space-y-2">
            {[...sorted].reverse().map((m) => (
              <li key={m.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-white/60 p-3.5">
                <button className="flex min-w-0 flex-1 items-center gap-3 text-left" onClick={() => setViewing(m)}>
                  <div className="flex h-12 w-14 items-center justify-center rounded-2xl bg-bloom-50 font-serif text-lg text-bloom-700">{Math.round(scorePct(m))}%</div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">{m.name}</div>
                    <div className="text-xs text-ink-faint">{fmtDate(m.date, { day: 'numeric', month: 'short', year: 'numeric' })} · {m.marks}/{m.outOf} · {m.correct} correct, {m.incorrect} wrong</div>
                  </div>
                </button>
                <button className="btn-soft px-3 py-1.5 text-xs" onClick={() => setViewing(m)}>Analysis</button>
                <button className="btn-icon" onClick={() => edit(m)} aria-label="Edit"><Pencil className="h-4 w-4" /></button>
                <button className="btn-icon hover:!text-red-400" onClick={() => del(m.id)} aria-label="Delete"><Trash2 className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
        )}
      </Glass>

      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing?.name ?? ''}>
        {viewing && (
          <div className="space-y-5">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-2xl bg-white/60 p-3"><div className="font-serif text-2xl">{scorePct(viewing)}%</div><div className="text-[10px] uppercase text-ink-faint">score</div></div>
              <div className="rounded-2xl bg-white/60 p-3"><div className="font-serif text-2xl">{pct(viewing.correct, viewing.correct + viewing.incorrect)}%</div><div className="text-[10px] uppercase text-ink-faint">accuracy</div></div>
              <div className="rounded-2xl bg-white/60 p-3"><div className="font-serif text-2xl">{viewing.timeMgmt}/5</div><div className="text-[10px] uppercase text-ink-faint">time mgmt</div></div>
            </div>
            {viewing.subjects.length > 0 && (
              <div className="space-y-2.5">
                {viewing.subjects.map((s, i) => (
                  <div key={i}>
                    <div className="mb-1 flex justify-between text-xs"><span>{subjectName(s.subjectId)}</span><span className="text-ink-faint">{s.marks}/{s.outOf}</span></div>
                    <ProgressBar value={pct(s.marks, s.outOf)} height="h-1.5" />
                  </div>
                ))}
              </div>
            )}
            {viewing.mistakes && <div><div className="label">Mistakes</div><p className="whitespace-pre-wrap text-sm text-ink-soft">{viewing.mistakes}</p></div>}
            <div><div className="label">Analysis</div><p className={cn('whitespace-pre-wrap text-sm', viewing.analysis ? 'text-ink-soft' : 'text-ink-faint')}>{viewing.analysis || 'No analysis yet. Reflecting for 10 minutes after a mock is one of the best habits you can build.'}</p></div>
            <div className="flex justify-end"><button className="btn-primary" onClick={() => edit(viewing)}><Pencil className="h-4 w-4" />Edit analysis</button></div>
          </div>
        )}
      </Modal>
      <MockForm open={formOpen} onClose={() => setFormOpen(false)} mock={editing} />
    </div>
  );
}
