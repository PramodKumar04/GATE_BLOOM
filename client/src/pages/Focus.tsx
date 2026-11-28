import { AnimatePresence, motion } from 'framer-motion';
import { Check, Coffee, Flower2, Headphones, Minimize2, Pause, Play, Plus, RotateCcw, SkipForward, Square, Trash2, Trophy } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ConceptSelect, SubjectSelect } from '../components/TaskParts';
import { EmptyState, Field, Glass, Modal, PageHeader, ProgressBar, Segmented } from '../components/ui';
import { Ambient as AmbientFx } from '../components/Scene';
import { QUOTES } from '../data/quotes';
import { conceptName, subjectName } from '../data/syllabus';
import type { Ambient } from '../lib/audio';
import { fmtClock, fmtDate, fmtMinutes, relDay, today } from '../lib/date';
import { minutesByDate } from '../lib/stats';
import { cn, pct } from '../lib/utils';
import { genderize } from '../lib/look';
import { elapsedMs, useStore } from '../store';
import { useUI } from '../store/ui';

const FOCUS_PRESETS = [25, 50, 90];
const BREAK_PRESETS = [5, 10, 15];
const FOCUS_LINES = QUOTES.filter((q) => ['Focus', 'Discipline', 'Progress', 'Patience'].includes(q.category)).map((q) => q.text);

function useNow(active: boolean) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [active]);
  return now;
}

function BigRing({ progress, children, size = 300 }: { progress: number; children: React.ReactNode; size?: number }) {
  const stroke = 8;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative mx-auto" style={{ width: size, height: size, maxWidth: '78vw', maxHeight: '78vw' }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full -rotate-90">
        <defs>
          <linearGradient id="ring-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="rgb(var(--b300))" /><stop offset="1" stopColor="rgb(var(--b500))" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgb(var(--surface) / 0.6)" strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke="url(#ring-grad)" strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - progress)} style={{ transition: 'stroke-dashoffset 0.3s linear' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}

function Immersive({ onMinimize }: { onMinimize: () => void }) {
  const timer = useStore((s) => s.timer);
  const pause = useStore((s) => s.pauseTimer);
  const resume = useStore((s) => s.resumeTimer);
  const finish = useStore((s) => s.finishTimer);
  const reset = useStore((s) => s.resetTimer);
  const now = useNow(timer.status === 'running');
  const elapsed = elapsedMs(timer, now) / 1000;
  const remaining = Math.max(0, timer.durationSec - elapsed);
  const gender = useStore((s) => s.profile.gender);
  const [line, setLine] = useState(() => FOCUS_LINES[Math.floor(Math.random() * FOCUS_LINES.length)]);
  useEffect(() => {
    const id = setInterval(() => setLine(FOCUS_LINES[Math.floor(Math.random() * FOCUS_LINES.length)]), 5 * 60 * 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <motion.div className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden px-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.8 }}>
      <motion.div
        className="absolute inset-0"
        style={{ background: 'linear-gradient(120deg, rgb(var(--b100)), rgb(var(--lav100)), rgb(var(--pea100)), rgb(var(--b50)), rgb(var(--sag100)))', backgroundSize: '400% 400%' }}
        animate={{ backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'] }}
        transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
      />
      <AmbientFx count={10} />
      <motion.div className="absolute h-[70vmin] w-[70vmin] rounded-full bg-white/30 blur-3xl" animate={{ scale: timer.status === 'running' ? [1, 1.12, 1] : 1 }} transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }} />
      <button className="btn-icon absolute right-4 top-4 bg-white/40" onClick={onMinimize} aria-label="Leave focus view (timer keeps running)" title="Minimise"><Minimize2 className="h-4 w-4" /></button>

      <div className="relative w-full max-w-lg text-center">
        <p className="text-xs font-medium uppercase tracking-[0.25em] text-bloom-500">{subjectName(timer.subjectId) || 'Deep focus'}</p>
        <p className="mt-1 font-serif text-xl text-ink">{conceptName(timer.conceptId) || 'One thing at a time'}</p>
        <div className="my-8">
          <BigRing progress={elapsed / timer.durationSec}>
            <div className="font-serif text-6xl tabular-nums text-ink sm:text-7xl" role="timer" aria-live="off">{fmtClock(remaining)}</div>
            <div className="mt-2 text-xs uppercase tracking-[0.2em] text-ink-faint">{timer.status === 'paused' ? 'paused' : 'focusing'}</div>
          </BigRing>
        </div>
        <AnimatePresence mode="wait">
          <motion.p key={line} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mx-auto max-w-md font-serif text-lg italic text-ink-soft">“{genderize(line, gender)}”</motion.p>
        </AnimatePresence>
        <div className="mt-8 flex justify-center gap-3">
          {timer.status === 'running' ? (
            <button className="btn bg-white/80 px-7 py-3.5 text-base text-ink shadow-soft hover:bg-white" onClick={pause} autoFocus><Pause className="h-5 w-5" />Pause</button>
          ) : (
            <button className="btn-primary px-7 py-3.5 text-base" onClick={resume} autoFocus><Play className="h-5 w-5" />Resume</button>
          )}
          <button className="btn bg-white/50 px-7 py-3.5 text-base text-bloom-700 hover:bg-white/80" onClick={() => finish(true)}><Square className="h-4 w-4" />Finish</button>
        </div>
        {timer.status === 'paused' && (
          <div className="mt-4 flex justify-center gap-4 text-xs">
            <button className="text-ink-faint hover:text-ink" onClick={reset}><RotateCcw className="mr-1 inline h-3.5 w-3.5" />Reset without saving</button>
            <button className="text-ink-faint hover:text-ink" onClick={() => finish(false)}><SkipForward className="mr-1 inline h-3.5 w-3.5" />Skip session</button>
          </div>
        )}
      </div>
    </motion.div>
  );
}

function ManualLog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const add = useStore((s) => s.addSession);
  const toast = useUI((s) => s.toast);
  const [date, setDate] = useState(today());
  const [minutes, setMinutes] = useState(60);
  const [subjectId, setSubjectId] = useState<string>();
  const [conceptId, setConceptId] = useState<string>();
  const [note, setNote] = useState('');
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (minutes <= 0) return;
    const end = Date.now();
    add({ date, minutes, start: end - minutes * 60000, end, subjectId, conceptId, kind: 'manual', note: note || undefined });
    toast(`${fmtMinutes(minutes)} logged 🌸`);
    onClose();
  };
  return (
    <Modal open={open} onClose={onClose} title="Log study time">
      <form onSubmit={save} className="space-y-4">
        <p className="-mt-2 text-sm text-ink-soft">Studied away from Bloom? Add it here so your progress stays honest.</p>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date"><input type="date" className="field" value={date} max={today()} onChange={(e) => setDate(e.target.value)} /></Field>
          <Field label="Minutes"><input type="number" min={1} className="field" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} /></Field>
          <Field label="Subject"><SubjectSelect value={subjectId} onChange={(v) => { setSubjectId(v || undefined); setConceptId(undefined); }} /></Field>
          <Field label="Topic"><ConceptSelect subjectId={subjectId} value={conceptId} onChange={(v) => setConceptId(v || undefined)} /></Field>
        </div>
        <Field label="Note"><input className="field" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional" /></Field>
        <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-primary">Log time</button></div>
      </form>
    </Modal>
  );
}

export default function Focus() {
  const timer = useStore((s) => s.timer);
  const profile = useStore((s) => s.profile);
  const sessions = useStore((s) => s.sessions);
  const updateProfile = useStore((s) => s.updateProfile);
  const start = useStore((s) => s.startTimer);
  const pause = useStore((s) => s.pauseTimer);
  const resume = useStore((s) => s.resumeTimer);
  const reset = useStore((s) => s.resetTimer);
  const finish = useStore((s) => s.finishTimer);
  const setLink = useStore((s) => s.setTimerLink);
  const deleteSession = useStore((s) => s.deleteSession);
  const toast = useUI((s) => s.toast);

  const [mode, setMode] = useState<'focus' | 'break'>(timer.mode);
  const [focusMin, setFocusMin] = useState(profile.focusMin);
  const [breakMin, setBreakMin] = useState(profile.shortBreakMin);
  const [custom, setCustom] = useState(!FOCUS_PRESETS.includes(profile.focusMin));
  const [customBreak, setCustomBreak] = useState(!BREAK_PRESETS.includes(profile.shortBreakMin));
  const [minimized, setMinimized] = useState(false);
  const [manual, setManual] = useState(false);
  const now = useNow(timer.status === 'running');

  const active = timer.status === 'running' || timer.status === 'paused';
  const immersive = active && timer.mode === 'focus' && !minimized;
  useEffect(() => { if (!active) setMinimized(false); }, [active]);

  const t = today();
  const byDate = minutesByDate(sessions);
  const todayMin = byDate.get(t) ?? 0;
  const todaySessions = sessions.filter((s) => s.date === t);
  const longest = sessions.reduce((m, s) => Math.max(m, s.minutes), 0);
  const recent = useMemo(() => [...sessions].sort((a, b) => b.end - a.end).slice(0, 25), [sessions]);

  const begin = (m: 'focus' | 'break', minutes: number) => {
    if ('Notification' in window && Notification.permission === 'default') void Notification.requestPermission();
    start({ mode: m, minutes, subjectId: timer.subjectId, conceptId: timer.conceptId, taskId: m === 'focus' ? timer.taskId : undefined });
    setMode(m);
  };

  const elapsed = elapsedMs(timer, now) / 1000;
  const remaining = Math.max(0, timer.durationSec - elapsed);

  return (
    <div>
      <AnimatePresence>{immersive && <Immersive onMinimize={() => setMinimized(true)} />}</AnimatePresence>

      <PageHeader eyebrow="Study with intention" title="Focus Mode" subtitle="Paused time never counts. Your timer keeps accurate time even if you switch tabs." action={<button className="btn-soft" onClick={() => setManual(true)}><Plus className="h-4 w-4" />Log time manually</button>} />

      <div className="grid gap-5 lg:grid-cols-5">
        <Glass className="relative overflow-hidden p-6 sm:p-8 lg:col-span-3">
          <AnimatePresence mode="wait">
            {timer.status === 'done' ? (
              <motion.div key="done" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="py-6 text-center">
                <motion.div initial={{ scale: 0.5, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 10 }} className="anim-glow mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-bloom-200 to-bloom-400 text-white">
                  {timer.mode === 'focus' ? <Flower2 className="h-9 w-9" /> : <Coffee className="h-9 w-9" />}
                </motion.div>
                {timer.mode === 'focus' ? (
                  <>
                    <h2 className="text-3xl">{timer.lastLoggedMin ? 'Beautifully done' : 'Session skipped'}</h2>
                    <p className="mt-2 text-ink-soft">{timer.lastLoggedMin ? `${fmtMinutes(timer.lastLoggedMin)} of focus added to your journey${timer.conceptId ? ` · ${conceptName(timer.conceptId)}` : ''}.` : 'No time was logged. That’s okay — the next one is yours.'}</p>
                    <p className="mt-6 text-sm font-medium text-ink">Would you like to take a break or keep going?</p>
                    <div className="mt-3 flex flex-wrap justify-center gap-2">
                      <button className="btn-primary" onClick={() => begin('break', profile.shortBreakMin)} autoFocus><Coffee className="h-4 w-4" />{profile.shortBreakMin}-min break</button>
                      <button className="btn-soft" onClick={() => begin('break', profile.longBreakMin)}>{profile.longBreakMin}-min break</button>
                      <button className="btn-soft" onClick={() => begin('focus', Math.round(timer.durationSec / 60))}><Play className="h-4 w-4" />Continue focusing</button>
                      <button className="btn-ghost" onClick={reset}>I’m done</button>
                    </div>
                  </>
                ) : (
                  <>
                    <h2 className="text-3xl">Break’s over</h2>
                    <p className="mt-2 text-ink-soft">Rested and ready? Your desk is waiting.</p>
                    <div className="mt-5 flex flex-wrap justify-center gap-2">
                      <button className="btn-primary" onClick={() => begin('focus', focusMin)} autoFocus><Play className="h-4 w-4" />Start {focusMin}-min focus</button>
                      <button className="btn-ghost" onClick={reset}>Not now</button>
                    </div>
                  </>
                )}
              </motion.div>
            ) : active ? (
              <motion.div key="active" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center">
                <p className="text-xs font-medium uppercase tracking-[0.2em] text-bloom-500">{timer.mode === 'focus' ? subjectName(timer.subjectId) || 'Focus' : 'Break time · breathe'}</p>
                <div className="my-6"><BigRing progress={elapsed / timer.durationSec} size={260}>
                  <div className="font-serif text-5xl tabular-nums">{fmtClock(remaining)}</div>
                  <div className="mt-1 text-xs uppercase tracking-wider text-ink-faint">{timer.status}</div>
                </BigRing></div>
                <div className="flex flex-wrap justify-center gap-2">
                  {timer.status === 'running' ? <button className="btn-soft" onClick={pause}><Pause className="h-4 w-4" />Pause</button> : <button className="btn-primary" onClick={resume}><Play className="h-4 w-4" />Resume</button>}
                  {timer.mode === 'focus' && <button className="btn-soft" onClick={() => setMinimized(false)}>Enter focus view</button>}
                  <button className="btn-ghost" onClick={() => finish(true)}><Check className="h-4 w-4" />Finish</button>
                  <button className="btn-ghost" onClick={() => finish(false)}><SkipForward className="h-4 w-4" />Skip</button>
                  <button className="btn-ghost" onClick={reset}><RotateCcw className="h-4 w-4" />Reset</button>
                </div>
              </motion.div>
            ) : (
              <motion.div key="setup" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-6">
                <div className="flex justify-center">
                  <Segmented value={mode} onChange={setMode} options={[{ value: 'focus', label: 'Focus' }, { value: 'break', label: 'Break' }]} />
                </div>
                <div className="text-center">
                  <div className="font-serif text-7xl tabular-nums text-ink">{fmtClock((mode === 'focus' ? focusMin : breakMin) * 60)}</div>
                  <p className="mt-1 text-sm text-ink-faint">{mode === 'focus' ? (focusMin >= 90 ? 'Deep work' : 'Focus session') : 'A gentle pause'}</p>
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  {(mode === 'focus' ? FOCUS_PRESETS : BREAK_PRESETS).map((m) => {
                    const sel = mode === 'focus' ? !custom && focusMin === m : !customBreak && breakMin === m;
                    return (
                      <button key={m} className={cn('btn', sel ? 'bg-white text-bloom-700 shadow-soft' : 'bg-white/40 text-ink-soft hover:bg-white/70')}
                        onClick={() => (mode === 'focus' ? (setFocusMin(m), setCustom(false), updateProfile({ focusMin: m })) : (setBreakMin(m), setCustomBreak(false), updateProfile({ shortBreakMin: m })))}>
                        {m} min{mode === 'focus' && m === 90 ? ' · deep' : ''}
                      </button>
                    );
                  })}
                  <button className={cn('btn', (mode === 'focus' ? custom : customBreak) ? 'bg-white text-bloom-700 shadow-soft' : 'bg-white/40 text-ink-soft hover:bg-white/70')} onClick={() => (mode === 'focus' ? setCustom(true) : setCustomBreak(true))}>Custom</button>
                </div>
                {(mode === 'focus' ? custom : customBreak) && (
                  <div className="mx-auto flex max-w-xs items-center gap-2">
                    <input type="number" min={1} max={240} className="field text-center" aria-label="Custom minutes"
                      value={mode === 'focus' ? focusMin : breakMin}
                      onChange={(e) => { const v = Math.max(1, Math.min(240, Number(e.target.value) || 1)); if (mode === 'focus') setFocusMin(v); else setBreakMin(v); }} />
                    <span className="text-sm text-ink-faint">minutes</span>
                  </div>
                )}
                {mode === 'focus' && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Subject"><SubjectSelect value={timer.subjectId} onChange={(v) => setLink({ subjectId: v || undefined, conceptId: undefined, taskId: undefined })} /></Field>
                    <Field label="Topic"><ConceptSelect subjectId={timer.subjectId} value={timer.conceptId} onChange={(v) => setLink({ conceptId: v || undefined })} /></Field>
                  </div>
                )}
                <div className="flex justify-center">
                  <button className="btn-primary px-10 py-3.5 text-base" onClick={() => begin(mode, mode === 'focus' ? focusMin : breakMin)}>
                    <Play className="h-5 w-5" fill="currentColor" />{mode === 'focus' ? 'Begin focus' : 'Start break'}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </Glass>

        <div className="space-y-5 lg:col-span-2">
          <Glass className="p-6">
            <h2 className="section-title text-lg">Today’s focus</h2>
            <div className="mt-3 flex items-baseline gap-2"><span className="font-serif text-4xl">{fmtMinutes(todayMin)}</span><span className="text-sm text-ink-faint">of {fmtMinutes(profile.dailyGoalMin)} goal</span></div>
            <ProgressBar value={pct(todayMin, profile.dailyGoalMin)} className="mt-3" />
            <div className="mt-4 grid grid-cols-2 gap-2 text-center">
              <div className="rounded-2xl bg-white/50 p-3"><div className="font-serif text-xl">{todaySessions.length}</div><div className="text-[10px] uppercase tracking-wider text-ink-faint">sessions today</div></div>
              <div className="rounded-2xl bg-white/50 p-3"><div className="flex items-center justify-center gap-1 font-serif text-xl"><Trophy className="h-4 w-4 text-bloom-400" />{fmtMinutes(longest)}</div><div className="text-[10px] uppercase tracking-wider text-ink-faint">longest session</div></div>
            </div>
            <label className="mt-4 flex items-center justify-between gap-3 text-sm text-ink-soft">
              Daily goal (hours)
              <input type="number" min={0.5} max={16} step={0.5} className="field w-24 text-center" value={profile.dailyGoalMin / 60} onChange={(e) => updateProfile({ dailyGoalMin: Math.round(Number(e.target.value) * 60) })} />
            </label>
          </Glass>

          <Glass className="p-6">
            <h2 className="section-title flex items-center gap-2 text-lg"><Headphones className="h-4 w-4 text-bloom-400" />Ambient sound</h2>
            <div className="mt-3">
              <Segmented size="sm" value={profile.ambient} onChange={(v: Ambient) => updateProfile({ ambient: v })} options={[{ value: 'off', label: 'Off' }, { value: 'rain', label: 'Rain' }, { value: 'river', label: 'River' }, { value: 'breeze', label: 'Breeze' }]} />
            </div>
            <input type="range" min={0} max={1} step={0.05} value={profile.ambientVolume} onChange={(e) => updateProfile({ ambientVolume: Number(e.target.value) })} className="mt-4 w-full accent-bloom-500" aria-label="Ambient volume" />
            <p className="mt-1 text-xs text-ink-faint">Plays softly during focus sessions.</p>
          </Glass>
        </div>
      </div>

      <Glass className="mt-5 p-6">
        <h2 className="section-title mb-4">Session history</h2>
        {recent.length === 0 ? (
          <EmptyState icon="clock" title="No sessions yet" text="Your first focus session will appear here. Start with just 25 minutes." />
        ) : (
          <ul className="divide-y divide-bloom-100/70">
            {recent.map((s) => (
              <li key={s.id} className="flex items-center gap-3 py-2.5 text-sm">
                <span className={cn('h-2 w-2 rounded-full', s.kind === 'timer' ? 'bg-bloom-400' : 'bg-lavender-400')} />
                <span className="w-24 shrink-0 text-ink-faint">{relDay(s.date) === 'Today' ? 'Today' : fmtDate(s.date)}</span>
                <span className="min-w-0 flex-1 truncate text-ink">{subjectName(s.subjectId) || 'General study'}{s.conceptId ? ` · ${conceptName(s.conceptId)}` : ''}{s.note ? ` — ${s.note}` : ''}</span>
                <span className="font-medium tabular-nums">{fmtMinutes(s.minutes)}</span>
                <button className="btn-icon h-8 w-8 hover:!text-red-400" onClick={() => { deleteSession(s.id); toast('Session removed', 'info'); }} aria-label="Delete session"><Trash2 className="h-3.5 w-3.5" /></button>
              </li>
            ))}
          </ul>
        )}
      </Glass>
      <ManualLog open={manual} onClose={() => setManual(false)} />
    </div>
  );
}
