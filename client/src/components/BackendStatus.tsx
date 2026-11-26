import { Database, RefreshCw, Server } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { api, type Health } from '../lib/api';
import { cn } from '../lib/utils';

type Check = { state: 'checking' } | { state: 'down' } | { state: 'up'; health: Health; rttMs: number; at: Date };

export function useBackendHealth(intervalMs = 20000) {
  const [check, setCheck] = useState<Check>({ state: 'checking' });
  const run = useCallback(async () => {
    const t = performance.now();
    try {
      const health = await api.health();
      setCheck({ state: 'up', health, rttMs: Math.round(performance.now() - t), at: new Date() });
    } catch {
      setCheck({ state: 'down' });
    }
  }, []);
  useEffect(() => {
    void run();
    const id = setInterval(() => void run(), intervalMs);
    return () => clearInterval(id);
  }, [run, intervalMs]);
  return { check, refresh: run };
}

const Dot = ({ ok, pending }: { ok: boolean; pending?: boolean }) => (
  <span className="relative flex h-2.5 w-2.5">
    {ok && !pending && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sage-400 opacity-60" />}
    <span className={cn('relative inline-flex h-2.5 w-2.5 rounded-full', pending ? 'bg-ink-faint' : ok ? 'bg-sage-600' : 'bg-red-400')} />
  </span>
);

/** Compact one-line pill (login page). */
export function BackendPill() {
  const { check } = useBackendHealth();
  const up = check.state === 'up';
  const dbOk = up && check.health.db;
  const text = check.state === 'checking' ? 'Checking server…'
    : check.state === 'down' ? 'Server unreachable'
    : dbOk ? `Server online · Database connected (${check.health.dbLatencyMs} ms)`
    : check.health.dbConfigured ? 'Server online · Database connecting…' : 'Server online · Database not configured';
  return (
    <div className="inline-flex items-center gap-2 rounded-full bg-white/60 px-3.5 py-1.5 text-xs text-ink-soft backdrop-blur" role="status" aria-live="polite">
      <Dot ok={dbOk} pending={check.state === 'checking'} />{text}
    </div>
  );
}

/** Detailed panel (Settings). */
export function BackendPanel() {
  const { check, refresh } = useBackendHealth(15000);
  const up = check.state === 'up';
  const rows = [
    { icon: Server, label: 'API server', ok: up, value: check.state === 'checking' ? 'Checking…' : up ? `Online · ${check.rttMs} ms round trip` : 'Unreachable' },
    {
      icon: Database, label: 'MongoDB', ok: up && check.health.db,
      value: check.state !== 'up' ? '—' : check.health.db ? `Connected · ping ${check.health.dbLatencyMs} ms` : check.health.dbConfigured ? 'Configured but not connected' : 'MONGODB_URI not set',
    },
  ];
  return (
    <div className="space-y-2">
      {rows.map((r) => (
        <div key={r.label} className="flex items-center gap-3 rounded-2xl bg-white/50 px-4 py-3 text-sm">
          <r.icon className="h-4 w-4 text-bloom-400" />
          <span className="text-ink">{r.label}</span>
          <span className="ml-auto flex items-center gap-2 text-xs text-ink-soft">{r.value}<Dot ok={r.ok} pending={check.state === 'checking'} /></span>
        </div>
      ))}
      <div className="flex items-center justify-between pt-1 text-xs text-ink-faint">
        <span>{up ? `Server up for ${Math.floor(check.health.uptimeSec / 60)} min · checked ${check.at.toLocaleTimeString()}` : ''}</span>
        <button className="btn-ghost px-2 py-1 text-xs" onClick={() => void refresh()}><RefreshCw className="h-3.5 w-3.5" />Check now</button>
      </div>
    </div>
  );
}
