import { AnimatePresence, motion } from 'framer-motion';
import { BookX, Check, Eye, Pencil, Plus, Target, Timer, Trash2, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartCard, Legend, SoftTooltip, useChartTheme } from '../components/charts';
import { SubjectSelect } from '../components/TaskParts';
import { EmptyState, Field, Glass, Modal, PageHeader, Segmented, Stat } from '../components/ui';
import { SUBJECT_BY_ID, SUBJECTS, subjectName, subjectShort } from '../data/syllabus';
import { fmtDate, fmtMinutes, today } from '../lib/date';
import { pyqTotals } from '../lib/stats';
import { cn, pct } from '../lib/utils';
import { useStore } from '../store';
import { MISTAKE_CATEGORIES, type Difficulty, type Mistake, type MistakeCategory, type PyqRecord } from '../store/types';
import { useUI } from '../store/ui';

type Draft = Omit<PyqRecord, 'id'>;
const YEARS = Array.from({ length: 2026 - 1991 + 1 }, (_, i) => 2026 - i);
const blank = (): Draft => ({ date: today(), subjectId: SUBJECTS[0].id, topic: '', year: 2024, attempted: 10, correct: 0, incorrect: 0, timeMin: 30, difficulty: 'Medium', revisionStatus: 'Pending' });

function PyqForm({ open, onClose, record }: { open: boolean; onClose: () => void; record?: PyqRecord | null }) {
  const add = useStore((s) => s.addPyq);
  const update = useStore((s) => s.updatePyq);
  const addMistake = useStore((s) => s.addMistake);
  const toast = useUI((s) => s.toast);
  const [d, setD] = useState<Draft>(blank());
  const [mistakes, setMistakes] = useState<{ category: MistakeCategory; description: string }[]>([]);
  useEffect(() => { if (open) { setD(record ? { ...record } : blank()); setMistakes([]); } }, [open, record]);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));
  const topics = SUBJECT_BY_ID.get(d.subjectId)?.topics.flatMap((t) => t.concepts.map((c) => c.name)) ?? [];
  const invalid = d.correct + d.incorrect > d.attempted;

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (invalid || d.attempted <= 0) return;
    const payload = { ...d, topic: d.topic.trim() };
    let id = record?.id;
    if (record) update(record.id, payload);
    else id = add(payload);
    mistakes.filter((m) => m.description.trim()).forEach((m) => addMistake({ ...m, date: d.date, source: 'PYQ', refId: id, subjectId: d.subjectId, topic: payload.topic }));
    toast(record ? 'Practice updated' : `${d.attempted} questions logged 🌸`);
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title={record ? 'Edit practice' : 'Log PYQ practice'} wide>
      <form onSubmit={save} className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Field label="Date"><input type="date" className="field" value={d.date} onChange={(e) => set('date', e.target.value)} /></Field>
          <Field label="Subject" className="col-span-1 sm:col-span-2"><SubjectSelect allowEmpty={false} value={d.subjectId} onChange={(v) => set('subjectId', v)} /></Field>
          <Field label="GATE year"><select className="field" value={d.year} onChange={(e) => set('year', Number(e.target.value))}>{YEARS.map((y) => <option key={y}>{y}</option>)}</select></Field>
          <Field label="Topic" className="col-span-2 sm:col-span-4">
            <input className="field" list="pyq-topics" value={d.topic} onChange={(e) => set('topic', e.target.value)} placeholder="e.g. Paging" />
            <datalist id="pyq-topics">{topics.map((t) => <option key={t} value={t} />)}</datalist>
          </Field>
          <Field label="Attempted"><input type="number" min={1} className="field" value={d.attempted} onChange={(e) => set('attempted', Number(e.target.value))} /></Field>
          <Field label="Correct"><input type="number" min={0} className="field" value={d.correct} onChange={(e) => set('correct', Number(e.target.value))} /></Field>
          <Field label="Incorrect"><input type="number" min={0} className="field" value={d.incorrect} onChange={(e) => set('incorrect', Number(e.target.value))} /></Field>
          <Field label="Time (min)"><input type="number" min={0} className="field" value={d.timeMin} onChange={(e) => set('timeMin', Number(e.target.value))} /></Field>
          <Field label="Difficulty"><select className="field" value={d.difficulty} onChange={(e) => set('difficulty', e.target.value as Difficulty)}>{['Easy', 'Medium', 'Hard'].map((x) => <option key={x}>{x}</option>)}</select></Field>
          <Field label="Revision"><select className="field" value={d.revisionStatus} onChange={(e) => set('revisionStatus', e.target.value as Draft['revisionStatus'])}>{['Pending', 'Revised', 'Not needed'].map((x) => <option key={x}>{x}</option>)}</select></Field>
        </div>
        {invalid && <p className="text-xs text-red-400">Correct + incorrect can’t be more than attempted.</p>}
        <Field label="Notes"><textarea className="field" value={d.notes ?? ''} onChange={(e) => set('notes', e.target.value)} placeholder="What did you notice?" /></Field>
        {!record && (
          <div className="rounded-2xl bg-white/50 p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="label mb-0">Mistakes made</span>
              <button type="button" className="btn-soft px-3 py-1 text-xs" onClick={() => setMistakes([...mistakes, { category: 'Conceptual mistake', description: '' }])}><Plus className="h-3.5 w-3.5" />Add mistake</button>
            </div>
            {mistakes.length === 0 && <p className="text-xs text-ink-faint">Optional — mistakes you add go into your error notebook.</p>}
            <div className="space-y-2">
              {mistakes.map((m, i) => (
                <div key={i} className="flex flex-col gap-2 sm:flex-row">
                  <select className="field sm:w-52" value={m.category} onChange={(e) => setMistakes(mistakes.map((x, j) => (j === i ? { ...x, category: e.target.value as MistakeCategory } : x)))}>
                    {MISTAKE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                  <input className="field flex-1" value={m.description} placeholder="What went wrong?" onChange={(e) => setMistakes(mistakes.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))} />
                  <button type="button" className="btn-icon" onClick={() => setMistakes(mistakes.filter((_, j) => j !== i))} aria-label="Remove mistake"><X className="h-4 w-4" /></button>
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={invalid}>{record ? 'Save' : 'Log practice'}</button></div>
      </form>
    </Modal>
  );
}

function MistakeForm({ open, onClose }: { open: boolean; onClose: () => void }) {
  const add = useStore((s) => s.addMistake);
  const toast = useUI((s) => s.toast);
  const [m, setM] = useState({ subjectId: SUBJECTS[0].id, topic: '', category: 'Conceptual mistake' as MistakeCategory, description: '', lesson: '', source: 'Practice' as Mistake['source'] });
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!m.description.trim()) return;
    add({ ...m, date: today() });
    toast('Added to your error notebook');
    setM({ ...m, topic: '', description: '', lesson: '' });
    onClose();
  };
  return (
    <Modal open={open} onClose={onClose} title="Add to error notebook">
      <form onSubmit={save} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Subject"><SubjectSelect allowEmpty={false} value={m.subjectId} onChange={(v) => setM({ ...m, subjectId: v })} /></Field>
          <Field label="Topic"><input className="field" value={m.topic} onChange={(e) => setM({ ...m, topic: e.target.value })} /></Field>
          <Field label="Category"><select className="field" value={m.category} onChange={(e) => setM({ ...m, category: e.target.value as MistakeCategory })}>{MISTAKE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Source"><select className="field" value={m.source} onChange={(e) => setM({ ...m, source: e.target.value as Mistake['source'] })}>{['PYQ', 'Mock', 'Practice'].map((c) => <option key={c}>{c}</option>)}</select></Field>
        </div>
        <Field label="What went wrong?"><textarea className="field" value={m.description} onChange={(e) => setM({ ...m, description: e.target.value })} required /></Field>
        <Field label="Lesson for next time"><textarea className="field" value={m.lesson} onChange={(e) => setM({ ...m, lesson: e.target.value })} /></Field>
        <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary">Save</button></div>
      </form>
    </Modal>
  );
}

export function ErrorNotebook() {
  const mistakes = useStore((s) => s.mistakes);
  const update = useStore((s) => s.updateMistake);
  const del = useStore((s) => s.deleteMistake);
  const [cat, setCat] = useState<string>('all');
  const [show, setShow] = useState<'open' | 'resolved' | 'all'>('open');
  const [adding, setAdding] = useState(false);
  const list = useMemo(() => [...mistakes].filter((m) => (cat === 'all' || m.category === cat) && (show === 'all' || (show === 'open' ? !m.resolved : m.resolved))).sort((a, b) => b.date.localeCompare(a.date)), [mistakes, cat, show]);
  return (
    <Glass className="p-5">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h2 className="section-title mr-auto flex items-center gap-2"><BookX className="h-5 w-5 text-bloom-400" />Error notebook</h2>
        <select className="field w-auto py-1.5 text-xs" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Filter by category">
          <option value="all">All categories</option>{MISTAKE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <Segmented size="sm" value={show} onChange={setShow} options={[{ value: 'open', label: 'To revisit' }, { value: 'resolved', label: 'Resolved' }, { value: 'all', label: 'All' }]} />
        <button className="btn-soft text-xs" onClick={() => setAdding(true)}><Plus className="h-4 w-4" />Add</button>
      </div>
      {list.length === 0 ? (
        <EmptyState icon="target" title={mistakes.length ? 'Nothing here' : 'Your error notebook is empty'} text="Mistakes you log from PYQs and mocks collect here so you can revisit them before the exam." />
      ) : (
        <ul className="space-y-2">
          <AnimatePresence>
            {list.map((m) => (
              <motion.li key={m.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className={cn('rounded-2xl bg-white/60 p-4', m.resolved && 'opacity-70')}>
                <div className="flex flex-wrap items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="chip bg-bloom-100 text-bloom-700">{m.category}</span>
                      <span className="chip bg-white text-ink-soft">{m.source}</span>
                      <span className="text-ink-faint">{subjectShort(m.subjectId)}{m.topic ? ` · ${m.topic}` : ''} · {fmtDate(m.date)}</span>
                      {m.revisits > 0 && <span className="chip bg-lavender-100 text-lavender-600">revisited ×{m.revisits}</span>}
                    </div>
                    <p className="mt-1.5 text-sm text-ink">{m.description}</p>
                    <input className="mt-2 w-full rounded-xl bg-transparent text-xs italic text-ink-soft placeholder:text-ink-faint focus:bg-white/70 focus:outline-none focus:ring-2 focus:ring-bloom-100" placeholder="+ Add the lesson learned" value={m.lesson ?? ''} onChange={(e) => update(m.id, { lesson: e.target.value })} aria-label="Lesson learned" />
                  </div>
                  <div className="flex">
                    <button className="btn-icon" onClick={() => update(m.id, { revisits: m.revisits + 1 })} title="I revisited this" aria-label="Mark revisited"><Eye className="h-4 w-4" /></button>
                    <button className={cn('btn-icon', m.resolved && 'text-sage-600')} onClick={() => update(m.id, { resolved: !m.resolved })} title={m.resolved ? 'Reopen' : 'Resolved'} aria-label="Toggle resolved"><Check className="h-4 w-4" /></button>
                    <button className="btn-icon hover:!text-red-400" onClick={() => del(m.id)} aria-label="Delete"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
      <MistakeForm open={adding} onClose={() => setAdding(false)} />
    </Glass>
  );
}

export default function Pyq() {
  const ct = useChartTheme();
  const records = useStore((s) => s.pyq);
  const mistakes = useStore((s) => s.mistakes);
  const del = useStore((s) => s.deletePyq);
  const [tab, setTab] = useState<'dashboard' | 'log' | 'errors'>('dashboard');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PyqRecord | null>(null);
  const tot = pyqTotals(records);

  const bySubject = useMemo(() => SUBJECTS.map((s) => {
    const r = records.filter((x) => x.subjectId === s.id);
    const t = pyqTotals(r);
    return { name: s.short, full: s.name, attempted: t.attempted, correct: t.correct, accuracy: t.accuracy };
  }).filter((x) => x.attempted > 0), [records]);

  const byTopic = useMemo(() => {
    const m = new Map<string, { subjectId: string; topic: string; att: number; cor: number; inc: number }>();
    for (const r of records) {
      const k = `${r.subjectId}|${r.topic.toLowerCase() || '—'}`;
      const e = m.get(k) ?? { subjectId: r.subjectId, topic: r.topic || 'General', att: 0, cor: 0, inc: 0 };
      e.att += r.attempted; e.cor += r.correct; e.inc += r.incorrect;
      m.set(k, e);
    }
    return [...m.values()].map((e) => ({ ...e, acc: pct(e.cor, e.cor + e.inc || e.att) })).sort((a, b) => a.acc - b.acc);
  }, [records]);

  const byCategory = useMemo(() => MISTAKE_CATEGORIES.map((c) => ({ name: c.replace(' mistake', ''), count: mistakes.filter((m) => m.category === c).length })), [mistakes]);

  return (
    <div>
      <PageHeader eyebrow="Previous year questions" title="PYQ Tracker" subtitle="Log practice without uploading anything. Patterns, weak topics and mistakes reveal themselves over time."
        action={<button className="btn-primary" onClick={() => { setEditing(null); setFormOpen(true); }}><Plus className="h-4 w-4" />Log practice</button>} />

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Attempted" value={tot.attempted} icon={<Target className="h-4 w-4" />} />
        <Stat label="Correct" value={tot.correct} hint={`${tot.incorrect} incorrect`} icon={<Check className="h-4 w-4" />} />
        <Stat label="Accuracy" value={records.length ? `${tot.accuracy}%` : '—'} />
        <Stat label="Time spent" value={fmtMinutes(tot.time)} icon={<Timer className="h-4 w-4" />} />
      </div>

      <div className="mb-4"><Segmented value={tab} onChange={setTab} size="sm" options={[{ value: 'dashboard', label: 'Dashboard' }, { value: 'log', label: `Practice log (${records.length})` }, { value: 'errors', label: `Error notebook (${mistakes.filter((m) => !m.resolved).length})` }]} /></div>

      {tab === 'dashboard' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <ChartCard title="Subject-wise practice" subtitle="Questions attempted vs solved correctly" empty={!bySubject.length} emptyText="Log your first PYQ session to see subject-wise practice."
            legend={<Legend items={[{ label: 'Attempted', color: ct.series[1] }, { label: 'Correct', color: ct.series[0] }]} />}
            table={{ head: ['Subject', 'Attempted', 'Correct', 'Accuracy'], rows: bySubject.map((s) => [s.full, s.attempted, s.correct, `${s.accuracy}%`]) }}>
            <ResponsiveContainer>
              <BarChart data={bySubject} barGap={2} barCategoryGap="28%">
                <CartesianGrid {...ct.gridProps} />
                <XAxis dataKey="name" {...ct.axisProps} />
                <YAxis {...ct.axisProps} width={32} allowDecimals={false} />
                <Tooltip content={<SoftTooltip />} cursor={{ fill: ct.cursorFill }} />
                <Bar dataKey="attempted" name="Attempted" fill={ct.series[1]} radius={[4, 4, 0, 0]} maxBarSize={18} />
                <Bar dataKey="correct" name="Correct" fill={ct.series[0]} radius={[4, 4, 0, 0]} maxBarSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
          <ChartCard title="Mistake history" subtitle="Where your marks slip away" empty={!mistakes.length} emptyText="Mistakes you log will be grouped by category here."
            table={{ head: ['Category', 'Count'], rows: byCategory.map((c) => [c.name, c.count]) }}>
            <ResponsiveContainer>
              <BarChart data={byCategory} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid {...ct.gridProps} horizontal={false} vertical />
                <XAxis type="number" {...ct.axisProps} allowDecimals={false} />
                <YAxis type="category" dataKey="name" {...ct.axisProps} width={110} />
                <Tooltip content={<SoftTooltip />} cursor={{ fill: ct.cursorFill }} />
                <Bar dataKey="count" name="Mistakes" fill={ct.series[0]} radius={[0, 4, 4, 0]} maxBarSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
          <Glass className="p-5 lg:col-span-2">
            <h3 className="section-title mb-1 text-lg">Topic-wise performance</h3>
            <p className="mb-3 text-xs text-ink-faint">Weakest first — topics under 60% accuracy are worth a revision.</p>
            {byTopic.length === 0 ? <EmptyState icon="target" title="No topics yet" text="Topic performance appears as you log practice." /> : (
              <div className="thin-scroll max-h-80 overflow-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-xs text-ink-faint"><tr><th className="py-2 font-medium">Topic</th><th className="font-medium">Subject</th><th className="text-right font-medium">Attempted</th><th className="text-right font-medium">Accuracy</th></tr></thead>
                  <tbody>
                    {byTopic.map((t) => (
                      <tr key={t.subjectId + t.topic} className="border-t border-bloom-100/70">
                        <td className="py-2">{t.topic}{t.acc < 60 && <span className="chip ml-2 bg-bloom-100 text-bloom-700">weak</span>}</td>
                        <td className="text-ink-soft">{subjectShort(t.subjectId)}</td>
                        <td className="text-right tabular-nums">{t.att}</td>
                        <td className="text-right font-medium tabular-nums">{t.acc}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Glass>
        </div>
      )}

      {tab === 'log' && (
        <Glass className="p-5">
          {records.length === 0 ? (
            <EmptyState icon="target" title="No practice logged yet" text="After solving a set of PYQs, log how it went. It takes ten seconds." action={<button className="btn-primary" onClick={() => setFormOpen(true)}><Plus className="h-4 w-4" />Log practice</button>} />
          ) : (
            <ul className="space-y-2">
              {[...records].sort((a, b) => b.date.localeCompare(a.date)).map((r) => {
                const acc = pct(r.correct, r.correct + r.incorrect || r.attempted);
                return (
                  <li key={r.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-white/60 p-3.5">
                    <div className="flex h-12 w-12 flex-col items-center justify-center rounded-2xl bg-bloom-50 text-bloom-700"><span className="font-serif text-lg leading-none">{acc}%</span></div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium">{subjectName(r.subjectId)}{r.topic ? ` · ${r.topic}` : ''}</div>
                      <div className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-ink-faint">
                        <span>GATE {r.year}</span><span>{r.correct}/{r.attempted} correct</span><span>{fmtMinutes(r.timeMin)}</span><span>{r.difficulty}</span><span>{fmtDate(r.date)}</span>
                        <span className={cn(r.revisionStatus === 'Pending' ? 'text-bloom-600' : 'text-sage-600')}>{r.revisionStatus}</span>
                      </div>
                    </div>
                    <button className="btn-icon" onClick={() => { setEditing(r); setFormOpen(true); }} aria-label="Edit"><Pencil className="h-4 w-4" /></button>
                    <button className="btn-icon hover:!text-red-400" onClick={() => del(r.id)} aria-label="Delete"><Trash2 className="h-4 w-4" /></button>
                  </li>
                );
              })}
            </ul>
          )}
        </Glass>
      )}

      {tab === 'errors' && <ErrorNotebook />}
      <PyqForm open={formOpen} onClose={() => setFormOpen(false)} record={editing} />
    </div>
  );
}
