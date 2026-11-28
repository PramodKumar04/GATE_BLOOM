import { AnimatePresence, motion } from 'framer-motion';
import { BarChart3, Heart, Play, Sparkles, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DISTRACTION_MESSAGES, QUOTES } from '../data/quotes';
import { daysUntil } from '../lib/date';
import { overallProgress, streaks } from '../lib/stats';
import { useStore } from '../store';
import { useUI } from '../store/ui';
import { genderize } from '../lib/look';
import { CampusSlideshow } from './CampusSlideshow';
import { Ambient, Scene } from './Scene';
import { ProgressBar } from './ui';

export function DistractedOverlay() {
  const open = useUI((s) => s.distracted);
  const setOpen = useUI((s) => s.setDistracted);
  const dream = useStore((s) => s.dream);
  const profile = useStore((s) => s.profile);
  const concepts = useStore((s) => s.concepts);
  const sessions = useStore((s) => s.sessions);
  const customQuotes = useStore((s) => s.customQuotes);
  const startTimer = useStore((s) => s.startTimer);
  const timerStatus = useStore((s) => s.timer.status);
  const pauseTimer = useStore((s) => s.pauseTimer);
  const navigate = useNavigate();

  const pool = useMemo(() => {
    const own = customQuotes.map((q) => q.text);
    const focus = QUOTES.filter((q) => ['Comeback', 'Focus', 'IIT Dreams', 'Self-belief'].includes(q.category)).map((q) => q.text);
    return [...new Set([...DISTRACTION_MESSAGES, ...own, ...focus])];
  }, [customQuotes]);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (!open) return;
    setIdx(Math.floor(Math.random() * DISTRACTION_MESSAGES.length));
    const id = setInterval(() => setIdx((i) => (i + 1 + Math.floor(Math.random() * 3)) % pool.length), 9000);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => { clearInterval(id); window.removeEventListener('keydown', onKey); };
  }, [open, pool.length, setOpen]);

  const days = daysUntil(profile.examDate);
  const prog = overallProgress(concepts);
  const streak = streaks(sessions).current;
  const name = profile.name || 'future IITian';
  const iit = dream.iit || profile.targetIIT;

  const back = (to?: string) => {
    setOpen(false);
    if (to) navigate(to);
  };
  const focus10 = () => {
    if (timerStatus === 'running') pauseTimer();
    startTimer({ mode: 'focus', minutes: 10 });
    back('/focus');
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[70] overflow-y-auto"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }}
          role="dialog" aria-modal="true" aria-label="A gentle reminder"
        >
          <div className="fixed inset-0">
            <Scene dream />
            <Ambient count={22} />
            <div className="absolute inset-0 bg-gradient-to-b from-bloom-100/30 via-transparent to-bloom-200/50" />
          </div>
          <button className="btn-icon fixed right-4 top-4 z-10 bg-white/60 backdrop-blur" onClick={() => back()} aria-label="Close">
            <X className="h-5 w-5" />
          </button>

          <div className="relative mx-auto flex min-h-full max-w-3xl flex-col items-center justify-center gap-5 px-5 py-16">
            <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2, duration: 0.8 }} className="glass-strong w-full p-7 text-center sm:p-10">
              <p className="text-xs font-medium uppercase tracking-[0.22em] text-bloom-500">Hey {name}, take a breath</p>
              <div className="relative mt-4 flex min-h-[7rem] items-center justify-center">
                <AnimatePresence mode="wait">
                  <motion.p
                    key={idx}
                    initial={{ opacity: 0, y: 12, filter: 'blur(4px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} exit={{ opacity: 0, y: -10, filter: 'blur(4px)' }}
                    transition={{ duration: 0.7 }}
                    className="font-serif text-2xl leading-snug text-ink sm:text-3xl"
                  >
                    {genderize(pool[idx % pool.length], profile.gender)}
                  </motion.p>
                </AnimatePresence>
              </div>
              <div className="mt-6 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-2xl bg-white/60 p-3"><div className="font-serif text-2xl text-bloom-600">{days}</div><div className="text-[11px] uppercase tracking-wider text-ink-faint">days to GATE</div></div>
                <div className="rounded-2xl bg-white/60 p-3"><div className="font-serif text-2xl text-bloom-600">{prog.percent}%</div><div className="text-[11px] uppercase tracking-wider text-ink-faint">syllabus done</div></div>
                <div className="rounded-2xl bg-white/60 p-3"><div className="font-serif text-2xl text-bloom-600">{streak}</div><div className="text-[11px] uppercase tracking-wider text-ink-faint">day streak</div></div>
              </div>
            </motion.div>

            <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.35, duration: 0.8 }} className="w-full">
              <CampusSlideshow dreamIIT={iit ?? ''} />
            </motion.div>

            <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.45, duration: 0.8 }} className="glass w-full p-6 sm:p-8">
              <div className="mb-3 flex items-center gap-2 text-bloom-600"><Heart className="h-4 w-4" /><span className="text-xs font-medium uppercase tracking-[0.2em]">Your Dream</span></div>
              <p className="font-serif text-xl text-ink">
                {iit ? <>Walking through the gates of <span className="text-bloom-600">{iit}</span>{(dream.specialization || profile.specialization) && <> to study <span className="text-bloom-600">{dream.specialization || profile.specialization}</span></>}.</> : 'Write your dream in “My Dream” so Bloom can remind you of it here.'}
              </p>
              {dream.why && <p className="mt-3 text-sm leading-relaxed text-ink-soft"><span className="font-medium text-ink">Why it matters: </span>{dream.why}</p>}
              {dream.futureMessage && (
                <blockquote className="mt-4 border-l-2 border-bloom-300 pl-4 font-serif italic text-bloom-700">“{dream.futureMessage}”</blockquote>
              )}
              <div className="mt-5">
                <div className="mb-1 flex justify-between text-xs text-ink-soft"><span>Your journey so far</span><span>{prog.done} / {prog.total} concepts</span></div>
                <ProgressBar value={prog.exact} />
              </div>
            </motion.div>

            <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.7 }} className="flex w-full flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-center [&>button]:whitespace-nowrap">
              <button className="btn-primary px-5 py-3 text-[15px]" onClick={() => back('/plan')} autoFocus><Sparkles className="h-4 w-4" />Okay, I’m back. Let’s study.</button>
              <button className="btn bg-white/80 px-5 py-3 text-[15px] text-bloom-700 shadow-soft hover:bg-white" onClick={focus10}><Play className="h-4 w-4" />Start a 10-minute focus</button>
              <button className="btn bg-white/60 px-5 py-3 text-[15px] text-ink-soft hover:bg-white" onClick={() => back('/analytics')}><BarChart3 className="h-4 w-4" />Show me my progress</button>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
