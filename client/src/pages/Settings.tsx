import { Download, LogOut, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { BackendPanel } from '../components/BackendStatus';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../store/auth';
import { Field, Glass, PageHeader, Segmented, Toggle } from '../components/ui';
import { useStore } from '../store';
import { SYNC_KEYS, type PersistedState, type ThemeName } from '../store/types';
import { useUI } from '../store/ui';
import { cn } from '../lib/utils';
import { effectiveTheme, FLORAL_THEMES, lookOf, MALE_THEMES } from '../lib/look';
import type { Gender } from '../store/types';

const THEMES: { value: ThemeName; label: string; swatch: string }[] = [
  { value: 'blush', label: 'Blush', swatch: 'linear-gradient(135deg,#fad2e0,#d46a91)' },
  { value: 'lavender', label: 'Lavender', swatch: 'linear-gradient(135deg,#e0d4f8,#9274ce)' },
  { value: 'peach', label: 'Peach', swatch: 'linear-gradient(135deg,#fcd8c6,#dc7660)' },
  { value: 'noir', label: 'Dark', swatch: 'linear-gradient(135deg,#3a3d45,#0c0d10)' },
  { value: 'mono', label: 'White', swatch: 'linear-gradient(135deg,#ffffff,#d6d7da)' },
];

function AccountCard() {
  const user = useAuth((s) => s.user);
  const updateName = useAuth((s) => s.updateName);
  const logout = useAuth((s) => s.logout);
  const toast = useUI((s) => s.toast);
  const [name, setName] = useState(user?.name ?? '');
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [busy, setBusy] = useState(false);

  const saveName = async () => {
    if (!name.trim() || name.trim() === user?.name) return;
    try { await updateName(name.trim()); toast('Account name updated'); } catch (e) { toast(e instanceof ApiError ? e.message : 'Could not update name', 'error'); }
  };
  const changePw = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.changePassword(current, next);
      setCurrent(''); setNext('');
      toast('Password changed 🌸');
    } catch (err) {
      toast(err instanceof ApiError ? err.message : 'Could not change password', 'error');
    } finally { setBusy(false); }
  };

  return (
    <Glass className="space-y-4 p-6">
      <h2 className="section-title">Account</h2>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Account name"><input className="field" value={name} onChange={(e) => setName(e.target.value)} onBlur={() => void saveName()} /></Field>
        <Field label="Email"><input className="field" value={user?.email ?? ''} disabled /></Field>
      </div>
      <form onSubmit={changePw} className="space-y-3 rounded-2xl bg-white/50 p-4">
        <span className="label">Change password</span>
        <div className="grid grid-cols-2 gap-3">
          <input type="password" className="field" placeholder="Current password" aria-label="Current password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} />
          <input type="password" className="field" placeholder="New (8+ characters)" aria-label="New password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
        </div>
        <button className="btn-soft" disabled={busy || !current || next.length < 8}>Update password</button>
      </form>
      <button className="btn-ghost" onClick={() => void logout()}><LogOut className="h-4 w-4" />Sign out</button>
    </Glass>
  );
}

export default function Settings() {
  const p = useStore((s) => s.profile);
  const update = useStore((s) => s.updateProfile);
  const toast = useUI((s) => s.toast);
  const fileRef = useRef<HTMLInputElement>(null);
  const activeTheme = effectiveTheme(p);

  const exportData = () => {
    const s = useStore.getState();
    const data = Object.fromEntries(SYNC_KEYS.map((k) => [k, s[k]]));
    const blob = new Blob([JSON.stringify({ app: 'bloom', version: 1, exportedAt: new Date().toISOString(), data }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `bloom-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const importData = async (f: File) => {
    try {
      const json = JSON.parse(await f.text());
      if (json.app !== 'bloom' || !json.data) throw new Error('bad file');
      const patch: Partial<PersistedState> = {};
      for (const k of SYNC_KEYS) if (k in json.data) (patch as Record<string, unknown>)[k] = json.data[k];
      useStore.setState(patch);
      toast('Backup restored 🌸');
    } catch {
      toast('That file doesn’t look like a Bloom backup', 'error');
    }
  };

  const num = (k: keyof typeof p, mult = 1) => ({
    value: Number(p[k]) / mult,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => update({ [k]: Math.round(Number(e.target.value) * mult) } as Partial<typeof p>),
  });

  return (
    <div>
      <PageHeader eyebrow="Make it yours" title="Settings" subtitle="Everything saves instantly to your account." />
      <div className="grid gap-5 lg:grid-cols-2">
        <Glass className="space-y-4 p-6">
          <h2 className="section-title">About you</h2>
          <Field label="Name or nickname"><input className="field" value={p.name} onChange={(e) => update({ name: e.target.value })} placeholder="future IITian" /></Field>
          <div>
            <span className="label">Gender</span>
            <Segmented value={p.gender || 'female'} onChange={(g) => update({ gender: g as Gender, theme: g === 'male' ? 'noir' : 'blush' })} options={[{ value: 'female', label: 'Female' }, { value: 'male', label: 'Male' }]} />
            <p className="mt-1.5 text-xs text-ink-faint">Changes the scene and colours: a blossom riverbank, or a night-city rooftop in dark or white.</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Target GATE year"><input type="number" className="field" value={p.targetYear} onChange={(e) => update({ targetYear: Number(e.target.value) })} /></Field>
            <Field label="Exam date"><input type="date" className="field" value={p.examDate} onChange={(e) => e.target.value && update({ examDate: e.target.value })} /></Field>
            <Field label="Target IIT"><input className="field" value={p.targetIIT} onChange={(e) => update({ targetIIT: e.target.value })} /></Field>
            <Field label="Study start date"><input type="date" className="field" value={p.studyStartDate} onChange={(e) => e.target.value && update({ studyStartDate: e.target.value })} /></Field>
          </div>
          <Field label="Target specialisation"><input className="field" value={p.specialization} onChange={(e) => update({ specialization: e.target.value })} /></Field>
        </Glass>

        <Glass className="space-y-4 p-6">
          <h2 className="section-title">Goals & tasks</h2>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Daily study goal (hours)"><input type="number" min={0.5} step={0.5} className="field" {...num('dailyGoalMin', 60)} /></Field>
            <Field label="Weekly study goal (hours)"><input type="number" min={1} step={1} className="field" {...num('weeklyGoalMin', 60)} /></Field>
            <Field label="Tasks per day"><input type="number" min={1} className="field" {...num('dailyTaskTarget')} /></Field>
            <Field label="Default task length (min)"><input type="number" min={5} step={5} className="field" {...num('defaultTaskMin')} /></Field>
          </div>
        </Glass>

        <Glass className="space-y-4 p-6">
          <h2 className="section-title">Pomodoro</h2>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Focus (min)"><input type="number" min={1} className="field" {...num('focusMin')} /></Field>
            <Field label="Short break"><input type="number" min={1} className="field" {...num('shortBreakMin')} /></Field>
            <Field label="Long break"><input type="number" min={1} className="field" {...num('longBreakMin')} /></Field>
          </div>
          <div className="rounded-2xl bg-white/50 px-4 py-1">
            <Toggle label="Start a break automatically after focus" checked={p.autoStartBreak} onChange={(v) => update({ autoStartBreak: v })} />
            <Toggle label="Soft chime when a session ends" checked={p.sound} onChange={(v) => update({ sound: v })} />
          </div>
        </Glass>

        <Glass className="space-y-4 p-6">
          <h2 className="section-title">Look & feel</h2>
          <div className="flex gap-3">
            {THEMES.filter((t) => (lookOf(p) === 'night' ? MALE_THEMES : FLORAL_THEMES).includes(t.value)).map((t) => (
              <button key={t.value} onClick={() => update({ theme: t.value })} aria-pressed={activeTheme === t.value} className={cn('flex flex-1 flex-col items-center gap-2 rounded-2xl p-3 text-xs transition', activeTheme === t.value ? 'bg-white shadow-soft ring-2 ring-bloom-300' : 'bg-white/40 hover:bg-white/70')}>
                <span className="h-10 w-10 rounded-full shadow-soft" style={{ background: t.swatch }} />{t.label}
              </button>
            ))}
          </div>
          <div className="rounded-2xl bg-white/50 px-4 py-1">
            <Toggle label="Show motivational messages" checked={p.showMotivation} onChange={(v) => update({ showMotivation: v })} />
            <Toggle label="Reduce motion" checked={p.reduceMotion} onChange={(v) => update({ reduceMotion: v })} />
          </div>
          <div>
            <span className="label">Ambient sound in focus</span>
            <Segmented size="sm" value={p.ambient} onChange={(v) => update({ ambient: v })} options={[{ value: 'off', label: 'Off' }, { value: 'rain', label: 'Rain' }, { value: 'river', label: 'River' }, { value: 'breeze', label: 'Breeze' }]} />
          </div>
        </Glass>

        <AccountCard />

        <Glass className="space-y-3 p-6">
          <h2 className="section-title">Backend status</h2>
          <p className="text-sm text-ink-soft">Live check of the Bloom server and your MongoDB database.</p>
          <BackendPanel />
        </Glass>

        <Glass className="space-y-3 p-6 lg:col-span-2">
          <h2 className="section-title">Your data</h2>
          <p className="text-sm text-ink-soft">Your progress lives in your account on the server (MongoDB) and follows you to any device you sign in on. A copy is cached on this device so Bloom keeps working offline. Download a backup any time.</p>
          <div className="flex flex-wrap gap-2">
            <button className="btn-soft" onClick={exportData}><Download className="h-4 w-4" />Download backup</button>
            <button className="btn-ghost" onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4" />Restore from backup</button>
            <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void importData(f); e.target.value = ''; }} />
          </div>
        </Glass>
      </div>
    </div>
  );
}
