import { motion } from 'framer-motion';
import { ArrowRight, BookOpen, CheckCircle2, ChevronDown, Clock, Flame, Play, Plus, Wind } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { QuoteCard } from '../components/QuoteCard';
import { Ambient, Mark, Scene } from '../components/Scene';
import { TaskForm, TaskItem } from '../components/TaskParts';
import { Counter, NamedIcon, ProgressBar, ProgressRing } from '../components/ui';
import { SUBJECTS } from '../data/syllabus';
import { fmtMinutes, fromDateStr, greeting, today } from '../lib/date';
import { minutesByDate, overallProgress, streaks, subjectStats } from '../lib/stats';
import { pct } from '../lib/utils';
import { useStore } from '../store';
import { useUI } from '../store/ui';

function useCountdown(examDate: string) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);
  const target = fromDateStr(examDate);
  target.setHours(9, 30, 0, 0);
  const ms = Math.max(0, target.getTime() - now);
  return { days: Math.floor(ms / 86400000), hours: Math.floor((ms % 86400000) / 3600000), minutes: Math.floor((ms % 3600000) / 60000) };
}

function personalMessage(todayMin: number, goal: number, tasksLeft: number, streak: number) {
  if (todayMin >= goal) return 'You’ve met today’s goal. Anything more is a gift to your future self — and rest is allowed too.';
  if (todayMin > 0 && tasksLeft === 0) return 'Every task for today is done. Take a slow breath and feel proud of this day.';
  if (todayMin > 0) return `You’ve already given ${fmtMinutes(todayMin)} to your dream today. Let’s add one more gentle session.`;
  if (streak > 1) return `${streak} days in a row. The bench is waiting — let’s keep the streak blooming.`;
  return 'The notebook is open and the river is calm. Begin with just one topic — that is enough to start.';
}

export default function Home() {
  const profile = useStore((s) => s.profile);
  const sessions = useStore((s) => s.sessions);
  const tasks = useStore((s) => s.tasks);
  const concepts = useStore((s) => s.concepts);
  const setDistracted = useUI((s) => s.setDistracted);
  const navigate = useNavigate();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<null | (typeof tasks)[number]>(null);

  const t = today();
  const cd = useCountdown(profile.examDate);
  const todayMin = minutesByDate(sessions).get(t) ?? 0;
  const { current: streak } = streaks(sessions);
  const todays = useMemo(() => tasks.filter((x) => x.date === t).sort((a, b) => Number(a.done) - Number(b.done) || a.order - b.order), [tasks, t]);
  const doneCount = todays.filter((x) => x.done).length;
  const prog = overallProgress(concepts);
  const subjectsInMotion = useMemo(
    () => SUBJECTS.map((s) => ({ s, st: subjectStats(s, concepts, sessions) })).sort((a, b) => b.st.percent - a.st.percent).slice(0, 4),
    [concepts, sessions],
  );
  const name = profile.name || 'future IITian';

  return (
    <div>
      {/* ---------- Immersive hero ---------- */}
      <section className="relative h-[100svh] min-h-[620px] overflow-hidden">
        <Scene />
        <Ambient count={18} />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[color:var(--bg-base)] to-transparent" />

        <div className="relative mx-auto flex h-full max-w-6xl flex-col px-4 pt-6 sm:px-8 sm:pt-10">
          <motion.div
            initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="glass w-full max-w-md p-6 sm:p-8"
          >
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-bloom-500">Bloom · GATE {profile.targetYear}</p>
            <h1 className="mt-2 text-3xl leading-tight text-ink sm:text-4xl">
              {greeting()}, <span className="italic text-bloom-600">{name}</span> <Mark />
            </h1>
            {profile.showMotivation && (
              <p className="mt-3 text-sm leading-relaxed text-ink-soft">{personalMessage(todayMin, profile.dailyGoalMin, todays.length - doneCount, streak)}</p>
            )}

            <div className="mt-5 flex items-end gap-4">
              <div>
                <div className="font-serif text-6xl leading-none text-bloom-600"><Counter value={cd.days} /></div>
                <div className="mt-1 text-xs uppercase tracking-wider text-ink-faint">days to GATE {profile.targetYear}</div>
              </div>
              <div className="mb-1 flex gap-3 text-ink-soft">
                <div className="text-center"><div className="font-serif text-2xl tabular-nums">{cd.hours}</div><div className="text-[10px] uppercase tracking-wider text-ink-faint">hrs</div></div>
                <div className="text-center"><div className="font-serif text-2xl tabular-nums">{cd.minutes}</div><div className="text-[10px] uppercase tracking-wider text-ink-faint">min</div></div>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              <button className="btn-primary px-6 py-3 text-base" onClick={() => navigate('/focus')}><Play className="h-4 w-4" fill="currentColor" />Start Studying</button>
              <button className="btn bg-white/60 px-4 py-3 text-ink-soft hover:bg-white" onClick={() => setDistracted(true)}><Wind className="h-4 w-4" />I’m getting distracted</button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25, duration: 0.9 }}
            className="mt-4 grid max-w-md grid-cols-3 gap-2 sm:gap-3"
          >
            {[
              { icon: Flame, label: 'Streak', value: <><Counter value={streak} /> <span className="text-sm text-ink-faint">days</span></> },
              { icon: Clock, label: 'Today', value: fmtMinutes(todayMin) },
              { icon: CheckCircle2, label: 'Tasks', value: `${doneCount}/${todays.length}` },
            ].map((s) => (
              <div key={s.label} className="glass rounded-2xl p-3 sm:p-4">
                <div className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-ink-faint"><s.icon className="h-3.5 w-3.5 text-bloom-400" />{s.label}</div>
                <div className="mt-1 font-serif text-xl text-ink sm:text-2xl">{s.value}</div>
              </div>
            ))}
          </motion.div>

          <a href="#today" className="anim-float mx-auto mb-28 mt-auto flex flex-col items-center text-xs text-ink-soft lg:mb-8">
            Your day
            <ChevronDown className="h-5 w-5" />
          </a>
        </div>
      </section>

      {/* ---------- Your space ---------- */}
      <section id="today" className="relative mx-auto max-w-6xl scroll-mt-4 px-4 pb-36 pt-4 sm:px-8 lg:pb-16">
        <div className="grid gap-5 lg:grid-cols-5">
          <div className="glass p-6 lg:col-span-3">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="section-title">Today’s study plan</h2>
                <p className="text-xs text-ink-faint">{doneCount} of {todays.length} complete · {pct(doneCount, todays.length)}%</p>
              </div>
              <div className="flex gap-1">
                <button className="btn-soft" onClick={() => { setEditing(null); setFormOpen(true); }}><Plus className="h-4 w-4" />Add</button>
                <Link to="/plan" className="btn-ghost">All<ArrowRight className="h-4 w-4" /></Link>
              </div>
            </div>
            <ProgressBar value={pct(doneCount, todays.length)} className="mb-4" />
            {todays.length === 0 ? (
              <div className="rounded-2xl bg-white/40 p-6 text-center text-sm text-ink-soft">
                Nothing planned yet. What is one topic you’d love to finish today?
                <div className="mt-3"><button className="btn-primary" onClick={() => setFormOpen(true)}><Plus className="h-4 w-4" />Plan my day</button></div>
              </div>
            ) : (
              <ul className="space-y-2">
                {todays.slice(0, 6).map((task) => (
                  <TaskItem key={task.id} task={task} compact onEdit={(x) => { setEditing(x); setFormOpen(true); }} />
                ))}
                {todays.length > 6 && <li className="pt-1 text-center text-xs text-ink-faint"><Link to="/plan" className="hover:text-bloom-600">+{todays.length - 6} more in Today’s Plan</Link></li>}
              </ul>
            )}
          </div>

          <div className="flex flex-col gap-5 lg:col-span-2">
            <QuoteCard />
            <div className="glass p-6">
              <div className="flex items-center gap-5">
                <ProgressRing value={prog.exact} size={112}>
                  <span className="font-serif text-2xl text-ink"><Counter value={prog.percent} suffix="%" /></span>
                  <span className="text-[10px] uppercase tracking-wider text-ink-faint">syllabus</span>
                </ProgressRing>
                <div className="flex-1">
                  <h3 className="section-title text-lg">Your progress</h3>
                  <p className="text-xs text-ink-soft">{prog.done} of {prog.total} concepts complete</p>
                  <div className="mt-3">
                    <div className="mb-1 flex justify-between text-xs text-ink-soft"><span>Today’s focus</span><span>{fmtMinutes(todayMin)} / {fmtMinutes(profile.dailyGoalMin)}</span></div>
                    <ProgressBar value={pct(todayMin, profile.dailyGoalMin)} />
                  </div>
                </div>
              </div>
              <div className="mt-5 space-y-3">
                {subjectsInMotion.map(({ s, st }) => (
                  <div key={s.id} className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/70 text-bloom-500"><NamedIcon name={s.icon} className="h-4 w-4" /></span>
                    <div className="flex-1">
                      <div className="mb-1 flex justify-between text-xs"><span className="text-ink">{s.short}</span><span className="text-ink-faint">{st.percent}%</span></div>
                      <ProgressBar value={st.percent} height="h-1.5" />
                    </div>
                  </div>
                ))}
              </div>
              <Link to="/syllabus" className="btn-soft mt-5 w-full"><BookOpen className="h-4 w-4" />Open my syllabus</Link>
            </div>
          </div>
        </div>
        <p className="mt-10 text-center font-serif text-lg italic text-bloom-600/80">Little steps. Daily growth. One big dream. <Mark /></p>
      </section>
      <TaskForm open={formOpen} onClose={() => setFormOpen(false)} task={editing} />
    </div>
  );
}
