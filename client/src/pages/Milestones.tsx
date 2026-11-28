import { motion } from 'framer-motion';
import { Lock } from 'lucide-react';
import { Glass, NamedIcon, PageHeader, ProgressBar } from '../components/ui';
import { useLook } from '../components/Scene';
import { MILESTONES } from '../data/milestones';
import { daysUntil, diffDays, fmtDate } from '../lib/date';
import { completedSubjects, overallProgress, pyqTotals, streaks, totalMinutes } from '../lib/stats';
import { cn } from '../lib/utils';
import { useStore } from '../store';

function Journey({ percent, daysLeft, totalDays }: { percent: number; daysLeft: number; totalDays: number }) {
  const night = useLook().look === 'night';
  const stops = [
    { at: 0, label: 'The first step' },
    { at: 25, label: 'Roots' },
    { at: 50, label: 'Halfway' },
    { at: 75, label: 'Blossoming' },
    { at: 100, label: 'Full bloom' },
  ];
  const timePct = totalDays > 0 ? Math.min(100, Math.max(0, ((totalDays - daysLeft) / totalDays) * 100)) : 0;
  return (
    <div className="relative py-8">
      <svg viewBox="0 0 1000 120" className="h-28 w-full" preserveAspectRatio="none" aria-hidden="true">
        <path d="M10 90 C200 20 300 110 500 60 S800 20 990 50" stroke="rgb(var(--b100))" strokeWidth="10" fill="none" strokeLinecap="round" />
        <motion.path d="M10 90 C200 20 300 110 500 60 S800 20 990 50" stroke="url(#jg)" strokeWidth="10" fill="none" strokeLinecap="round"
          pathLength={100} strokeDasharray="100 100" initial={{ strokeDashoffset: 100 }} animate={{ strokeDashoffset: 100 - Math.max(1, percent) }} transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1] }} />
        <defs><linearGradient id="jg"><stop offset="0" stopColor="rgb(var(--b300))" /><stop offset="1" stopColor="rgb(var(--b500))" /></linearGradient></defs>
      </svg>
      <div className="mt-2 grid grid-cols-5 text-center">
        {stops.map((s) => (
          <div key={s.at} className="flex flex-col items-center">
            <span className={cn('flex h-9 w-9 items-center justify-center rounded-full text-lg transition', percent >= s.at ? 'bg-gradient-to-br from-bloom-200 to-bloom-400 shadow-glow' : 'bg-white/60 grayscale')}>{night ? '★' : '🌸'}</span>
            <span className="mt-1.5 text-xs font-medium text-ink">{s.label}</span>
            <span className="text-[10px] text-ink-faint">{s.at}%</span>
          </div>
        ))}
      </div>
      <div className="mt-6">
        <div className="mb-1 flex justify-between text-xs text-ink-soft"><span>Time travelled toward exam day</span><span>{daysLeft} days left</span></div>
        <ProgressBar value={timePct} height="h-1.5" />
      </div>
    </div>
  );
}

export default function Milestones() {
  const sessions = useStore((s) => s.sessions);
  const concepts = useStore((s) => s.concepts);
  const mocks = useStore((s) => s.mocks);
  const pyq = useStore((s) => s.pyq);
  const unlocked = useStore((s) => s.milestones);
  const profile = useStore((s) => s.profile);
  const prog = overallProgress(concepts);
  const input = {
    sessions: sessions.length, hours: totalMinutes(sessions) / 60, longestStreak: streaks(sessions).longest,
    conceptsDone: prog.done, subjectsDone: completedSubjects(concepts), mocks: mocks.length, pyqSolved: pyqTotals(pyq).correct, syllabusPct: prog.exact,
  };
  const count = Object.keys(unlocked).length;
  const daysLeft = daysUntil(profile.examDate);
  const totalDays = Math.max(1, diffDays(profile.examDate, profile.studyStartDate));

  return (
    <div>
      <PageHeader eyebrow={`${count} of ${MILESTONES.length} unlocked`} title="Milestones" subtitle="Quiet celebrations for every step of the journey. Each badge is earned from your real progress." />
      <Glass className="mb-6 p-6">
        <h2 className="section-title">Your journey to GATE {profile.targetYear}</h2>
        <Journey percent={prog.exact} daysLeft={daysLeft} totalDays={totalDays} />
      </Glass>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {MILESTONES.map((m, i) => {
          const date = unlocked[m.id];
          const p = Math.min(1, m.progress(input));
          return (
            <motion.div key={m.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
              className={cn('glass relative overflow-hidden p-5 text-center', date && 'shadow-glow')}>
              {date && <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-bloom-200/50 blur-2xl" />}
              <div className={cn('mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full', date ? 'bg-gradient-to-br from-bloom-200 via-bloom-300 to-lavender-200 text-white' : 'bg-white/60 text-ink-faint')}>
                {date ? <NamedIcon name={m.icon} className="h-6 w-6" /> : <Lock className="h-5 w-5" />}
              </div>
              <h3 className="font-serif text-base text-ink">{m.title}</h3>
              <p className="mt-1 text-xs text-ink-soft">{date ? m.message : `${Math.round(p * 100)}% of the way`}</p>
              {date ? <p className="mt-2 text-[10px] uppercase tracking-wider text-bloom-500">Unlocked {fmtDate(date)}</p> : <ProgressBar value={p * 100} height="h-1" className="mt-3" />}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
