import { Flame } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ChartCard, SoftTooltip, useChartTheme } from '../components/charts';
import { Glass, PageHeader, Segmented, Stat } from '../components/ui';
import { ALL_CONCEPTS, SUBJECTS, subjectName } from '../data/syllabus';
import { addDays, fmtDate, fmtMinutes, fromDateStr, today, toDateStr, weekStart } from '../lib/date';
import { completedSubjects, minutesByDate, overallProgress, pyqTotals, streaks, subjectStats, totalMinutes } from '../lib/stats';
import { cn, pct, sum } from '../lib/utils';
import { useStore } from '../store';

const h1 = (min: number) => Math.round((min / 60) * 10) / 10;

function Heatmap({ byDate }: { byDate: Map<string, number> }) {
  const ct = useChartTheme();
  const weeks = 26;
  const t = today();
  const start = addDays(weekStart(t), -(weeks - 1) * 7);
  const [hover, setHover] = useState<{ d: string; m: number } | null>(null);
  const max = Math.max(60, ...[...byDate.values()]);
  const level = (m: number) => (m <= 0 ? -1 : Math.min(4, Math.floor((m / max) * 5)));
  const cols = Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)));
  return (
    <div>
      <div className="no-scrollbar flex gap-[3px] overflow-x-auto pb-1" onMouseLeave={() => setHover(null)}>
        <div className="mr-1 flex flex-col gap-[3px] text-[9px] text-ink-faint">
          {['M', '', 'W', '', 'F', '', 'S'].map((l, i) => <span key={i} className="h-4 leading-4">{l}</span>)}
        </div>
        {cols.map((col, w) => (
          <div key={w} className="flex flex-col gap-[3px]">
            {col.map((d) => {
              const m = byDate.get(d) ?? 0;
              const lv = level(m);
              const future = d > t;
              return (
                <button
                  key={d} type="button"
                  className={cn('h-4 w-4 rounded-[4px] transition-transform hover:scale-125', future && 'opacity-0')}
                  style={{ background: lv < 0 ? ct.empty : ct.seq[lv], boxShadow: d === t ? `0 0 0 1.5px ${ct.today}` : undefined }}
                  onMouseEnter={() => setHover({ d, m })} onFocus={() => setHover({ d, m })}
                  aria-label={`${fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short' })}: ${fmtMinutes(m)}`}
                  disabled={future}
                />
              );
            })}
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-faint">
        <span className="min-h-[1rem] text-ink-soft">{hover ? `${fmtDate(hover.d, { weekday: 'long', day: 'numeric', month: 'short' })} — ${hover.m ? fmtMinutes(hover.m) : 'no study logged'}` : 'Hover a day to see details'}</span>
        <span className="flex items-center gap-1">Less {[ct.empty, ...ct.seq].map((c) => <span key={c} className="h-3 w-3 rounded-[3px]" style={{ background: c }} />)} More</span>
      </div>
    </div>
  );
}

export default function Analytics() {
  const ct = useChartTheme();
  const sessions = useStore((s) => s.sessions);
  const concepts = useStore((s) => s.concepts);
  const pyq = useStore((s) => s.pyq);
  const mocks = useStore((s) => s.mocks);
  const profile = useStore((s) => s.profile);
  const [range, setRange] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const t = today();
  const byDate = useMemo(() => minutesByDate(sessions), [sessions]);
  const total = totalMinutes(sessions);
  const { current, longest } = streaks(sessions);
  const prog = overallProgress(concepts);
  const pt = pyqTotals(pyq);
  const thisWeek = sum([...byDate.entries()].filter(([d]) => d >= weekStart(t)).map(([, m]) => m));
  const thisMonth = sum([...byDate.entries()].filter(([d]) => d.slice(0, 7) === t.slice(0, 7)).map(([, m]) => m));
  const revisionsDone = Object.values(concepts).reduce((a, c) => a + (c.revisionCount ?? 0), 0);
  const revisionsOverdue = Object.values(concepts).filter((c) => c.nextRevision && c.nextRevision < t).length;
  const hasStudy = sessions.length > 0;

  const timeData = useMemo(() => {
    if (range === 'daily') return Array.from({ length: 14 }, (_, i) => { const d = addDays(t, i - 13); return { name: fmtDate(d, { day: 'numeric', month: 'short' }), hours: h1(byDate.get(d) ?? 0) }; });
    if (range === 'weekly') return Array.from({ length: 10 }, (_, i) => {
      const ws = addDays(weekStart(t), (i - 9) * 7);
      return { name: fmtDate(ws, { day: 'numeric', month: 'short' }), hours: h1(sum(Array.from({ length: 7 }, (_, k) => byDate.get(addDays(ws, k)) ?? 0))) };
    });
    return Array.from({ length: 6 }, (_, i) => {
      const d = fromDateStr(t); d.setDate(1); d.setMonth(d.getMonth() - (5 - i));
      const key = toDateStr(d).slice(0, 7);
      return { name: d.toLocaleDateString(undefined, { month: 'short' }), hours: h1(sum([...byDate.entries()].filter(([k]) => k.slice(0, 7) === key).map(([, m]) => m))) };
    });
  }, [range, byDate, t]);
  const goalLine = range === 'daily' ? profile.dailyGoalMin / 60 : range === 'weekly' ? profile.weeklyGoalMin / 60 : null;

  const consistency = useMemo(() => Array.from({ length: 30 }, (_, i) => {
    const d = addDays(t, i - 29);
    const avg = sum(Array.from({ length: 7 }, (_, k) => byDate.get(addDays(d, -k)) ?? 0)) / 7;
    return { name: fmtDate(d), avg: h1(avg) };
  }), [byDate, t]);

  const subjects = useMemo(() => SUBJECTS.map((s) => { const st = subjectStats(s, concepts, sessions); return { name: s.short, full: s.name, pct: st.percent, hours: h1(st.minutes) }; }), [concepts, sessions]);

  const completion = useMemo(() => {
    const dates = ALL_CONCEPTS.map((c) => concepts[c.id]?.completedAt).filter((d): d is string => !!d).sort();
    if (!dates.length) return [];
    const first = dates[0];
    const span = Math.max(1, Math.min(120, Math.round((fromDateStr(t).getTime() - fromDateStr(first).getTime()) / 86400000)));
    let run = 0, i = 0;
    return Array.from({ length: span + 1 }, (_, k) => {
      const d = addDays(first, k);
      while (i < dates.length && dates[i] <= d) { run++; i++; }
      return { name: fmtDate(d), done: run };
    });
  }, [concepts, t]);

  const mockSeries = [...mocks].sort((a, b) => a.date.localeCompare(b.date)).map((m, i) => ({ name: `#${i + 1}`, label: m.name, score: m.outOf ? Math.round((m.marks / m.outOf) * 1000) / 10 : 0 }));

  const weakSubjects = useMemo(() => SUBJECTS.map((s) => {
    const ids = s.topics.flatMap((tp) => tp.concepts.map((c) => c.id));
    const flagged = ids.filter((id) => concepts[id]?.weak || concepts[id]?.difficult).length;
    const p = pyqTotals(pyq.filter((r) => r.subjectId === s.id));
    return { id: s.id, flagged, acc: p.attempted ? p.accuracy : null, attempted: p.attempted };
  }).filter((x) => x.flagged > 0 || (x.acc !== null && x.acc < 65)).sort((a, b) => (a.acc ?? 100) - (b.acc ?? 100) || b.flagged - a.flagged), [concepts, pyq]);

  const recentSessions = [...sessions].sort((a, b) => b.end - a.end).slice(0, 6);

  return (
    <div>
      <PageHeader eyebrow="Your journey in numbers" title="Analytics" subtitle="Everything here comes from what you’ve actually logged — nothing is estimated or invented." />

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="Total hours" value={h1(total)} />
        <Stat label="This week" value={fmtMinutes(thisWeek)} hint={`goal ${fmtMinutes(profile.weeklyGoalMin)}`} />
        <Stat label="This month" value={fmtMinutes(thisMonth)} />
        <Stat label="Streak" value={current} hint={`longest ${longest} days`} icon={<Flame className="h-4 w-4" />} />
        <Stat label="Syllabus" value={`${prog.percent}%`} hint={`${prog.done} concepts · ${completedSubjects(concepts)} subjects`} />
        <Stat label="PYQ accuracy" value={pt.attempted ? `${pt.accuracy}%` : '—'} hint={`${pt.attempted} attempted`} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Glass className="p-5 lg:col-span-3">
          <h3 className="section-title text-lg">Study heatmap</h3>
          <p className="mb-4 text-xs text-ink-faint">The last 26 weeks — every square is a day you showed up.</p>
          <Heatmap byDate={byDate} />
        </Glass>

        <ChartCard className="lg:col-span-2" title="Study time" subtitle={goalLine ? `Hours studied · dashed line is your ${range} goal` : 'Hours studied per month'} empty={!hasStudy} emptyText="Complete a focus session or log study time to see this chart."
          table={{ head: ['Period', 'Hours'], rows: timeData.map((d) => [d.name, d.hours]) }}>
          <div className="mb-2 -mt-1 flex justify-end"><Segmented size="sm" value={range} onChange={setRange} options={[{ value: 'daily', label: 'Daily' }, { value: 'weekly', label: 'Weekly' }, { value: 'monthly', label: 'Monthly' }]} /></div>
          <ResponsiveContainer height="85%">
            <BarChart data={timeData} barCategoryGap="30%">
              <CartesianGrid {...ct.gridProps} />
              <XAxis dataKey="name" {...ct.axisProps} interval="preserveStartEnd" />
              <YAxis {...ct.axisProps} width={30} />
              <Tooltip content={<SoftTooltip unit="h" />} cursor={{ fill: ct.cursorFill }} />
              {goalLine && <ReferenceLine y={goalLine} stroke={ct.refLine} strokeDasharray="4 4" />}
              <Bar dataKey="hours" name="Studied" fill={ct.series[0]} radius={[4, 4, 0, 0]} maxBarSize={26} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Study consistency" subtitle="7-day rolling average, hours per day" empty={!hasStudy}
          table={{ head: ['Day', 'Avg hours'], rows: consistency.map((d) => [d.name, d.avg]) }}>
          <ResponsiveContainer>
            <AreaChart data={consistency}>
              <defs><linearGradient id="cons" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={ct.series[1]} stopOpacity={0.25} /><stop offset="1" stopColor={ct.series[1]} stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid {...ct.gridProps} />
              <XAxis dataKey="name" {...ct.axisProps} interval={9} />
              <YAxis {...ct.axisProps} width={30} />
              <Tooltip content={<SoftTooltip unit="h" />} cursor={{ stroke: ct.cursorStroke }} />
              <Area type="monotone" dataKey="avg" name="7-day avg" stroke={ct.series[1]} strokeWidth={2} fill="url(#cons)" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard className="lg:col-span-2" title="Subject-wise progress" subtitle="Percent of concepts complete" height={300}
          table={{ head: ['Subject', '% complete', 'Hours'], rows: subjects.map((s) => [s.full, `${s.pct}%`, s.hours]) }}>
          <ResponsiveContainer>
            <BarChart data={subjects} layout="vertical" margin={{ left: 4 }}>
              <CartesianGrid {...ct.gridProps} horizontal={false} vertical />
              <XAxis type="number" domain={[0, 100]} {...ct.axisProps} />
              <YAxis type="category" dataKey="name" {...ct.axisProps} width={44} />
              <Tooltip content={<SoftTooltip unit="%" />} cursor={{ fill: ct.cursorFill }} />
              <Bar dataKey="pct" name="Complete" fill={ct.series[0]} radius={[0, 4, 4, 0]} maxBarSize={14} background={{ fill: ct.barBg, radius: 4 }} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Topic completion" subtitle="Concepts completed over time" empty={!completion.length} emptyText="Tick off concepts in My Syllabus to watch this line rise." height={300}
          table={{ head: ['Date', 'Concepts done'], rows: completion.filter((_, i) => i % 7 === 0 || i === completion.length - 1).map((d) => [d.name, d.done]) }}>
          <ResponsiveContainer>
            <AreaChart data={completion}>
              <defs><linearGradient id="comp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={ct.series[2]} stopOpacity={0.25} /><stop offset="1" stopColor={ct.series[2]} stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid {...ct.gridProps} />
              <XAxis dataKey="name" {...ct.axisProps} interval="preserveStartEnd" />
              <YAxis {...ct.axisProps} width={30} allowDecimals={false} />
              <Tooltip content={<SoftTooltip />} cursor={{ stroke: ct.cursorStroke }} />
              <Area type="stepAfter" dataKey="done" name="Concepts" stroke={ct.series[2]} strokeWidth={2} fill="url(#comp)" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Mock scores" subtitle="Score % by test" empty={mockSeries.length < 1} emptyText="Record a mock test to begin your score story."
          table={{ head: ['Test', 'Score %'], rows: mockSeries.map((m) => [m.label, m.score]) }}>
          <ResponsiveContainer>
            <LineChart data={mockSeries} margin={{ top: 8, right: 10 }}>
              <CartesianGrid {...ct.gridProps} />
              <XAxis dataKey="name" {...ct.axisProps} />
              <YAxis {...ct.axisProps} width={30} domain={[0, 100]} />
              <Tooltip content={<SoftTooltip unit="%" labelFmt={(l) => mockSeries.find((m) => m.name === l)?.label ?? l} />} cursor={{ stroke: ct.cursorStroke }} />
              <Line type="monotone" dataKey="score" name="Score" stroke={ct.series[0]} strokeWidth={2} dot={{ r: 4, fill: ct.series[0], stroke: ct.surface, strokeWidth: 2 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <Glass className="p-5">
          <h3 className="section-title text-lg">Revision</h3>
          <p className="mb-4 text-xs text-ink-faint">Spaced repetition health</p>
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="rounded-2xl bg-white/60 p-3"><div className="font-serif text-2xl">{revisionsDone}</div><div className="text-[10px] uppercase tracking-wider text-ink-faint">revisions done</div></div>
            <div className="rounded-2xl bg-white/60 p-3"><div className="font-serif text-2xl">{revisionsOverdue}</div><div className="text-[10px] uppercase tracking-wider text-ink-faint">overdue</div></div>
          </div>
          <h3 className="section-title mb-2 mt-5 text-lg">Weak subjects</h3>
          {weakSubjects.length === 0 ? <p className="text-sm text-ink-faint">Nothing flagged yet. Mark weak topics or log PYQs to surface them.</p> : (
            <ul className="space-y-2 text-sm">
              {weakSubjects.slice(0, 5).map((w) => (
                <li key={w.id} className="flex items-center justify-between rounded-xl bg-white/50 px-3 py-2">
                  <span>{subjectName(w.id)}</span>
                  <span className="text-xs text-ink-faint">{w.acc !== null ? `${w.acc}% acc` : ''}{w.acc !== null && w.flagged ? ' · ' : ''}{w.flagged ? `${w.flagged} weak` : ''}</span>
                </li>
              ))}
            </ul>
          )}
        </Glass>

        <Glass className="p-5">
          <h3 className="section-title text-lg">Recent focus sessions</h3>
          <p className="mb-3 text-xs text-ink-faint">{sessions.length} sessions · {pct(sessions.filter((s) => s.kind === 'timer').length, sessions.length)}% with the timer</p>
          {recentSessions.length === 0 ? <p className="text-sm text-ink-faint">No sessions yet.</p> : (
            <ul className="space-y-1.5 text-sm">
              {recentSessions.map((s) => (
                <li key={s.id} className="flex justify-between gap-2"><span className="truncate text-ink-soft">{fmtDate(s.date)} · {subjectName(s.subjectId) || 'General'}</span><span className="font-medium tabular-nums">{fmtMinutes(s.minutes)}</span></li>
              ))}
            </ul>
          )}
        </Glass>
      </div>
    </div>
  );
}
