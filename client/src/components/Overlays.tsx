import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, XCircle } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { MILESTONES } from '../data/milestones';
import { chime, playAmbient, setAmbientVolume, stopAmbient } from '../lib/audio';
import { fmtClock } from '../lib/date';
import { completedSubjects, overallProgress, pyqTotals, streaks, totalMinutes } from '../lib/stats';
import { elapsedMs, useStore } from '../store';
import { useUI } from '../store/ui';
import { NamedIcon } from './ui';
import { Mark } from './Scene';
import { currentLook } from '../lib/look';

export function Toasts() {
  const toasts = useUI((s) => s.toasts);
  const dismiss = useUI((s) => s.dismiss);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-4 z-[80] flex flex-col items-center gap-2 px-4" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.button
            key={t.id} layout onClick={() => dismiss(t.id)}
            initial={{ opacity: 0, y: -16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10, scale: 0.96 }}
            className="glass-strong pointer-events-auto flex items-center gap-2.5 rounded-full px-4 py-2.5 text-sm text-ink"
          >
            {t.tone === 'success' && <CheckCircle2 className="h-4 w-4 text-sage-600" />}
            {t.tone === 'info' && <Info className="h-4 w-4 text-bloom-500" />}
            {t.tone === 'error' && <XCircle className="h-4 w-4 text-red-400" />}
            {t.message}
          </motion.button>
        ))}
      </AnimatePresence>
    </div>
  );
}

/** A soft burst of petals from the centre of the screen. */
export function PetalBurst() {
  const burst = useUI((s) => s.burst);
  const [active, setActive] = useState(0);
  useEffect(() => {
    if (!burst) return;
    setActive(burst);
    const t = setTimeout(() => setActive(0), 2600);
    return () => clearTimeout(t);
  }, [burst]);
  const petals = useMemo(
    () => Array.from({ length: 36 }, (_, i) => ({ a: (i / 36) * Math.PI * 2 + Math.random() * 0.3, d: 140 + Math.random() * 260, r: Math.random() * 720, s: 10 + Math.random() * 12, c: (currentLook() === 'night' ? ['#f4f4f5', '#c9ccd2', '#8e939c', '#e2e4e8', '#a9adb5'] : ['#f6b6ca', '#fbd3df', '#eea0bb', '#d9c8f3', '#fde2c9'])[i % 5] })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [active],
  );
  return (
    <div className="pointer-events-none fixed inset-0 z-[90] flex items-center justify-center" aria-hidden="true">
      <AnimatePresence>
        {active > 0 && petals.map((p, i) => (
          <motion.svg
            key={`${active}-${i}`} viewBox="0 0 20 20" width={p.s} height={p.s} className="absolute"
            initial={{ x: 0, y: 0, opacity: 0, rotate: 0, scale: 0.4 }}
            animate={{ x: Math.cos(p.a) * p.d, y: Math.sin(p.a) * p.d + 160, opacity: [0, 1, 1, 0], rotate: p.r, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 2.2, ease: [0.16, 1, 0.3, 1] }}
          >
            <path d="M10 1 C15 5 17 12 10 19 C3 12 5 5 10 1 Z" fill={p.c} />
          </motion.svg>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function CelebrationModal() {
  const c = useUI((s) => s.celebration);
  const close = useUI((s) => s.closeCelebration);
  return (
    <AnimatePresence>
      {c && (
        <motion.div className="fixed inset-0 z-[85] flex items-center justify-center p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-bloom-100/40 backdrop-blur-md" onClick={close} />
          <motion.div
            role="dialog" aria-modal="true" aria-label={c.title}
            className="glass-strong relative w-full max-w-sm p-8 text-center"
            initial={{ scale: 0.85, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 220, damping: 18 }}
          >
            <motion.div
              className="anim-glow mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-bloom-200 via-bloom-300 to-lavender-200 text-white shadow-glow"
              initial={{ rotate: -20, scale: 0.6 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 180, damping: 10, delay: 0.1 }}
            >
              <NamedIcon name={c.badge ?? 'sparkles'} className="h-9 w-9" />
            </motion.div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-bloom-500">Milestone unlocked</p>
            <h2 className="mt-2 text-2xl">{c.title}</h2>
            <p className="mt-2 text-sm text-ink-soft">{c.message}</p>
            <button className="btn-primary mt-6" onClick={close} autoFocus>Thank you, Bloom <Mark /></button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Drives the timer from timestamps; detects completion even after the tab was in the background. */
export function TimerEngine() {
  const timer = useStore((s) => s.timer);
  const finishTimer = useStore((s) => s.finishTimer);
  const startTimer = useStore((s) => s.startTimer);
  const profile = useStore((s) => s.profile);
  const toast = useUI((s) => s.toast);
  const location = useLocation();
  const baseTitle = useRef(document.title);

  useEffect(() => {
    if (timer.status !== 'running') {
      document.title = baseTitle.current;
      return;
    }
    const tick = () => {
      const t = useStore.getState().timer;
      if (t.status !== 'running') return;
      const remaining = t.durationSec - elapsedMs(t) / 1000;
      document.title = `${fmtClock(remaining)} · ${t.mode === 'focus' ? 'Focus' : 'Break'} — Bloom`;
      if (remaining <= 0) {
        const mode = t.mode;
        finishTimer(true);
        if (profile.sound) chime();
        const msg = mode === 'focus' ? 'Focus session complete. Beautifully done 🌸' : 'Break is over. Ready when you are.';
        if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
          try { new Notification('Bloom', { body: msg, icon: '/favicon.svg' }); } catch { /* ignore */ }
        }
        if (!location.pathname.startsWith('/focus')) toast(msg, 'success');
        if (mode === 'focus') {
          useUI.getState().petalBurst();
          if (profile.autoStartBreak) startTimer({ mode: 'break', minutes: profile.shortBreakMin });
        }
      }
    };
    tick();
    const id = setInterval(tick, 500);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick); };
  }, [timer.status, timer.startedAt, finishTimer, startTimer, profile.sound, profile.autoStartBreak, profile.shortBreakMin, toast, location.pathname]);

  return null;
}

/** Evaluates milestones against real data and celebrates newly reached ones. */
export function MilestoneWatcher() {
  const sessions = useStore((s) => s.sessions);
  const concepts = useStore((s) => s.concepts);
  const mocks = useStore((s) => s.mocks);
  const pyq = useStore((s) => s.pyq);
  const milestones = useStore((s) => s.milestones);
  const syncStatus = useStore((s) => s.syncStatus);
  const record = useStore((s) => s.recordMilestone);
  const celebrate = useUI((s) => s.celebrate);
  const burst = useUI((s) => s.petalBurst);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 2500);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!ready || syncStatus === 'syncing') return;
    const prog = overallProgress(concepts);
    const input = {
      sessions: sessions.length,
      hours: totalMinutes(sessions) / 60,
      longestStreak: streaks(sessions).longest,
      conceptsDone: prog.done,
      subjectsDone: completedSubjects(concepts),
      mocks: mocks.length,
      pyqSolved: pyqTotals(pyq).correct,
      syllabusPct: prog.exact,
    };
    const fresh = MILESTONES.filter((m) => !milestones[m.id] && m.check(input));
    if (!fresh.length) return;
    fresh.forEach((m) => record(m.id));
    const last = fresh[fresh.length - 1];
    celebrate({
      title: last.title,
      message: fresh.length > 1 ? `${last.message} (+${fresh.length - 1} more badge${fresh.length > 2 ? 's' : ''} unlocked)` : last.message,
      badge: last.icon,
    });
    burst();
  }, [ready, syncStatus, sessions, concepts, mocks, pyq, milestones, record, celebrate, burst]);

  return null;
}

/** Plays the chosen ambient sound only while a focus session is running. */
export function AmbientEngine() {
  const running = useStore((s) => s.timer.status === 'running' && s.timer.mode === 'focus');
  const ambient = useStore((s) => s.profile.ambient);
  const volume = useStore((s) => s.profile.ambientVolume);
  useEffect(() => {
    if (running && ambient !== 'off') playAmbient(ambient, volumeRef.current);
    else stopAmbient();
    return () => stopAmbient();
  }, [running, ambient]);
  const volumeRef = useRef(volume);
  useEffect(() => { volumeRef.current = volume; setAmbientVolume(volume); }, [volume]);
  return null;
}
