import { AnimatePresence, motion } from 'framer-motion';
import { Bookmark, Check, ChevronLeft, ChevronRight, Clock, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { MCQS, mcqsFor, type Mcq } from '../data/mcqs';
import { subjectName } from '../data/syllabus';
import { today } from '../lib/date';
import { cn, pct } from '../lib/utils';
import { useStore } from '../store';
import { useUI } from '../store/ui';

export const QUIZ_LEN = 20;
const SECONDS_PER_Q = 90;
const NEG = 1 / 3;

const shuffle = <T,>(a: T[]) => {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
};
const round2 = (n: number) => Math.round(n * 100) / 100;
const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export const quizTitle = (quiz: string) => (quiz === 'mixed' ? 'Mixed GATE mock' : subjectName(quiz));

function buildQuestions(quiz: string): Mcq[] {
  return shuffle(quiz === 'mixed' ? MCQS : mcqsFor(quiz)).slice(0, QUIZ_LEN);
}

export default function QuizRunner({ quiz, onClose }: { quiz: string | null; onClose: () => void }) {
  return <AnimatePresence>{quiz && <Runner key={quiz} quiz={quiz} onClose={onClose} />}</AnimatePresence>;
}

function Runner({ quiz, onClose }: { quiz: string; onClose: () => void }) {
  const addMock = useStore((s) => s.addMock);
  const toast = useUI((s) => s.toast);
  const [questions] = useState(() => buildQuestions(quiz));
  const total = questions.length * SECONDS_PER_Q;
  const [deadline] = useState(() => Date.now() + total * 1000);
  const [left, setLeft] = useState(total);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(() => questions.map(() => null));
  const [flags, setFlags] = useState<boolean[]>(() => questions.map(() => false));
  const [done, setDone] = useState<{ usedSec: number } | null>(null);
  const [confirm, setConfirm] = useState(false);

  const submit = useCallback(() => {
    if (done) return;
    const usedSec = Math.min(total, Math.round(total - (deadline - Date.now()) / 1000));
    let correct = 0, incorrect = 0;
    const bySubject = new Map<string, { marks: number; outOf: number }>();
    const wrong: string[] = [];
    questions.forEach((q, i) => {
      const a = answers[i];
      const s = bySubject.get(q.subjectId) ?? { marks: 0, outOf: 0 };
      s.outOf += 1;
      if (a === q.answer) { correct++; s.marks += 1; }
      else if (a !== null) { incorrect++; s.marks -= NEG; wrong.push(`• ${q.q}`); }
      bySubject.set(q.subjectId, s);
    });
    const ratio = usedSec / total;
    addMock({
      name: `${quizTitle(quiz)} · ${QUIZ_LEN} MCQs`,
      date: today(),
      marks: round2(correct - incorrect * NEG),
      outOf: questions.length,
      attempted: correct + incorrect,
      correct,
      incorrect,
      timeMgmt: ratio < 0.5 ? 5 : ratio < 0.7 ? 4 : ratio < 0.9 ? 3 : ratio < 1 ? 2 : 1,
      subjects: [...bySubject.entries()].map(([subjectId, s]) => ({ subjectId, marks: round2(s.marks), outOf: s.outOf })),
      mistakes: wrong.length ? `Answered wrongly:\n${wrong.join('\n')}` : undefined,
      quiz,
    });
    setDone({ usedSec });
    setConfirm(false);
    toast('Test submitted and saved to your mocks 🌸');
  }, [done, total, deadline, questions, answers, addMock, quiz, toast]);

  useEffect(() => {
    if (done) return;
    const t = setInterval(() => {
      const s = Math.max(0, Math.round((deadline - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) submit();
    }, 500);
    return () => clearInterval(t);
  }, [deadline, done, submit]);

  const choose = useCallback((o: number | null) => setAnswers((a) => a.map((x, i) => (i === idx ? o : x))), [idx]);

  useEffect(() => {
    if (done || confirm) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (['1', '2', '3', '4'].includes(e.key)) choose(Number(e.key) - 1);
      else if (e.key === 'ArrowRight') setIdx((i) => Math.min(questions.length - 1, i + 1));
      else if (e.key === 'ArrowLeft') setIdx((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [choose, done, confirm, questions.length]);

  const close = () => {
    if (!done && answers.some((a) => a !== null) && !window.confirm('Leave this test? Your answers will not be saved.')) return;
    onClose();
  };

  const answered = answers.filter((a) => a !== null).length;
  const q = questions[idx];

  return (
    <motion.div className="fixed inset-0 z-[65] overflow-y-auto bg-[color:var(--bg-base)]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      role="dialog" aria-modal="true" aria-label={`${quizTitle(quiz)} test`}>
      <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6">
        <header className="mb-5 flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-bloom-500">{done ? 'Results' : 'Mock test'}</p>
            <h2 className="truncate font-serif text-2xl">{quizTitle(quiz)}</h2>
          </div>
          {!done && (
            <div className={cn('flex items-center gap-2 rounded-full px-4 py-2 font-mono text-sm tabular-nums', left <= 60 ? 'bg-red-500/15 text-red-500' : 'bg-white/70 text-ink')} aria-live="off">
              <Clock className="h-4 w-4" />{mmss(left)}
            </div>
          )}
          <button className="btn-icon" onClick={close} aria-label="Close test"><X className="h-5 w-5" /></button>
        </header>

        {done ? (
          <Results questions={questions} answers={answers} usedSec={done.usedSec} onClose={onClose} />
        ) : (
          <div className="grid gap-5 lg:grid-cols-[1fr_260px]">
            <div className="glass p-5 sm:p-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-faint">
                <span>Question {idx + 1} of {questions.length}{quiz === 'mixed' && ` · ${subjectName(q.subjectId)}`}</span>
                <span>+1 correct · −⅓ wrong · 0 skipped</span>
              </div>
              <p className="mb-5 text-base leading-relaxed sm:text-lg">{q.q}</p>
              <div className="space-y-2.5" role="radiogroup" aria-label="Options">
                {q.options.map((o, i) => {
                  const sel = answers[idx] === i;
                  return (
                    <button key={i} role="radio" aria-checked={sel} onClick={() => choose(i)}
                      className={cn('flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left text-sm transition',
                        sel ? 'border-bloom-400 bg-bloom-100/70' : 'border-transparent bg-white/60 hover:bg-white/90')}>
                      <span className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold', sel ? 'bg-bloom-500 text-white' : 'bg-bloom-50 text-bloom-700')}>{String.fromCharCode(65 + i)}</span>
                      <span className="pt-0.5">{o}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-2">
                <button className="btn-ghost" disabled={idx === 0} onClick={() => setIdx(idx - 1)}><ChevronLeft className="h-4 w-4" />Previous</button>
                <button className={cn('btn-soft', flags[idx] && 'ring-2 ring-peach-400')} onClick={() => setFlags((f) => f.map((x, i) => (i === idx ? !x : x)))}>
                  <Bookmark className="h-4 w-4" />{flags[idx] ? 'Marked' : 'Mark for review'}
                </button>
                {answers[idx] !== null && <button className="btn-ghost" onClick={() => choose(null)}>Clear</button>}
                <div className="flex-1" />
                {idx < questions.length - 1
                  ? <button className="btn-primary" onClick={() => setIdx(idx + 1)}>Next<ChevronRight className="h-4 w-4" /></button>
                  : <button className="btn-primary" onClick={() => setConfirm(true)}><Check className="h-4 w-4" />Submit</button>}
              </div>
            </div>

            <aside className="glass h-fit p-5">
              <div className="mb-3 text-sm font-medium">{answered} of {questions.length} answered</div>
              <div className="grid grid-cols-5 gap-2">
                {questions.map((_, i) => (
                  <button key={i} onClick={() => setIdx(i)} aria-label={`Question ${i + 1}`} aria-current={i === idx}
                    className={cn('relative h-9 rounded-xl text-xs font-medium transition',
                      answers[i] !== null ? 'bg-bloom-500 text-white' : 'bg-white/70 text-ink-soft',
                      i === idx && 'ring-2 ring-bloom-300 ring-offset-1 ring-offset-transparent')}>
                    {i + 1}
                    {flags[i] && <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-peach-400" />}
                  </button>
                ))}
              </div>
              <div className="mt-3 space-y-1 text-[11px] text-ink-faint">
                <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded bg-bloom-500" />Answered</div>
                <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-peach-400" />Marked for review</div>
              </div>
              <button className="btn-primary mt-4 w-full justify-center" onClick={() => setConfirm(true)}>Submit test</button>
              <p className="mt-3 text-[11px] text-ink-faint">Keys 1–4 pick an option; ← → move between questions.</p>
            </aside>
          </div>
        )}
      </div>

      <AnimatePresence>
        {confirm && (
          <motion.div className="fixed inset-0 z-[66] flex items-center justify-center bg-black/30 p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="glass-strong w-full max-w-sm p-6 text-center">
              <h3 className="mb-2 font-serif text-xl">Submit your test?</h3>
              <p className="mb-5 text-sm text-ink-soft">
                {answered} answered · {questions.length - answered} unanswered{flags.some(Boolean) && ` · ${flags.filter(Boolean).length} marked for review`}
              </p>
              <div className="flex justify-center gap-2">
                <button className="btn-ghost" onClick={() => setConfirm(false)}>Keep going</button>
                <button className="btn-primary" onClick={submit}>Submit</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function Results({ questions, answers, usedSec, onClose }: { questions: Mcq[]; answers: (number | null)[]; usedSec: number; onClose: () => void }) {
  const [filter, setFilter] = useState<'all' | 'wrong' | 'skipped'>('all');
  const correct = questions.filter((q, i) => answers[i] === q.answer).length;
  const skipped = answers.filter((a) => a === null).length;
  const incorrect = questions.length - correct - skipped;
  const marks = round2(correct - incorrect * NEG);
  const rows = useMemo(() => questions.map((q, i) => ({ q, i, a: answers[i] })).filter(({ q, a }) =>
    filter === 'all' ? true : filter === 'skipped' ? a === null : a !== null && a !== q.answer), [questions, answers, filter]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          ['Marks', `${marks}/${questions.length}`],
          ['Correct', correct],
          ['Wrong', incorrect],
          ['Skipped', skipped],
          ['Accuracy', correct + incorrect ? `${pct(correct, correct + incorrect)}%` : '—'],
        ].map(([l, v]) => (
          <div key={l} className="glass p-4 text-center"><div className="font-serif text-2xl">{v}</div><div className="text-[10px] uppercase tracking-wide text-ink-faint">{l}</div></div>
        ))}
      </div>
      <p className="text-sm text-ink-soft">Time used: {mmss(usedSec)}. This result is saved in your mock history and charts.</p>

      <div className="flex flex-wrap items-center gap-2">
        {(['all', 'wrong', 'skipped'] as const).map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={cn('rounded-full px-3 py-1.5 text-xs capitalize', filter === f ? 'bg-bloom-500 text-white' : 'bg-white/60 text-ink-soft')}>{f}</button>
        ))}
        <div className="flex-1" />
        <button className="btn-primary" onClick={onClose}>Done</button>
      </div>

      <ol className="space-y-3">
        {rows.map(({ q, i, a }) => {
          const ok = a === q.answer;
          return (
            <li key={q.id} className="glass p-5">
              <div className="mb-2 flex items-center gap-2 text-xs">
                <span className="text-ink-faint">Q{i + 1} · {subjectName(q.subjectId)}</span>
                <span className={cn('rounded-full px-2 py-0.5 font-medium', a === null ? 'bg-white/70 text-ink-soft' : ok ? 'bg-sage-200/70 text-sage-600' : 'bg-red-500/15 text-red-500')}>
                  {a === null ? 'Skipped' : ok ? 'Correct +1' : 'Wrong −⅓'}
                </span>
              </div>
              <p className="mb-3 text-sm">{q.q}</p>
              <ul className="mb-3 grid gap-1.5 sm:grid-cols-2">
                {q.options.map((o, k) => (
                  <li key={k} className={cn('rounded-xl px-3 py-2 text-xs',
                    k === q.answer ? 'bg-sage-200/70 text-sage-600 font-medium' : k === a ? 'bg-red-500/15 text-red-500 line-through' : 'bg-white/50 text-ink-soft')}>
                    {String.fromCharCode(65 + k)}. {o}
                  </li>
                ))}
              </ul>
              <p className="text-xs text-ink-soft"><span className="font-medium">Why: </span>{q.explain}</p>
            </li>
          );
        })}
        {rows.length === 0 && <li className="glass p-5 text-center text-sm text-ink-faint">Nothing here. Lovely work!</li>}
      </ol>
    </div>
  );
}
