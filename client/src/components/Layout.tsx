import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3, BookOpen, CalendarDays, Cloud, CloudOff, FileQuestion, Flower2, HardDrive, Heart, Home, ListChecks, Moon,
  Loader2, LogOut, MoreHorizontal, RefreshCcw, Settings, Timer, Trophy, Wind, X, ClipboardCheck,
} from 'lucide-react';
import { Suspense, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { cn } from '../lib/utils';
import { elapsedMs, useStore } from '../store';
import { useUI } from '../store/ui';
import { useAuth } from '../store/auth';
import { Mark, useLook } from './Scene';
import { fmtClock } from '../lib/date';

export const NAV = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/syllabus', label: 'My Syllabus', icon: BookOpen },
  { to: '/plan', label: "Today's Plan", icon: ListChecks },
  { to: '/focus', label: 'Focus Mode', icon: Timer },
  { to: '/revision', label: 'Revision', icon: RefreshCcw },
  { to: '/pyq', label: 'PYQ Tracker', icon: FileQuestion },
  { to: '/mocks', label: 'Mock Tests', icon: ClipboardCheck },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/dream', label: 'My Dream', icon: Heart },
];
const EXTRA = [
  { to: '/milestones', label: 'Milestones', icon: Trophy },
  { to: '/settings', label: 'Settings', icon: Settings },
];
const MOBILE_MAIN = ['/', '/syllabus', '/plan', '/focus'];

function SyncBadge() {
  const s = useStore((st) => st.syncStatus);
  const map = {
    idle: { icon: HardDrive, text: 'Ready' },
    syncing: { icon: Loader2, text: 'Saving to cloud…' },
    synced: { icon: Cloud, text: 'All changes saved' },
    offline: { icon: CloudOff, text: 'Offline — will sync later' },
  }[s];
  const I = map.icon;
  return (
    <div className="flex items-center gap-1.5 whitespace-nowrap text-[11px] text-ink-faint" role="status">
      <I className={cn('h-3.5 w-3.5', s === 'syncing' && 'animate-spin')} /> {map.text}
    </div>
  );
}

function UserChip() {
  const user = useAuth((s) => s.user);
  const logout = useAuth((s) => s.logout);
  const toast = useUI((s) => s.toast);
  if (!user) return null;
  const initials = user.name.split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
  return (
    <div className="flex items-center gap-2.5 rounded-2xl px-2 py-2">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-bloom-200 to-lavender-200 text-xs font-semibold text-bloom-700">{initials || <Mark />}</span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium text-ink">{user.name}</div>
        <SyncBadge />
      </div>
      <button className="btn-icon h-8 w-8" onClick={() => { void logout().then(() => toast('Signed out. See you soon 🌸', 'info')); }} aria-label="Sign out" title="Sign out">
        <LogOut className="h-4 w-4" />
      </button>
    </div>
  );
}

function MiniTimer() {
  const timer = useStore((s) => s.timer);
  const location = useLocation();
  const [, force] = useState(0);
  useEffect(() => {
    if (timer.status !== 'running') return;
    const id = setInterval(() => force((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [timer.status]);
  if (timer.status === 'idle' || timer.status === 'done' || location.pathname.startsWith('/focus')) return null;
  const remaining = timer.durationSec - elapsedMs(timer) / 1000;
  return (
    <NavLink to="/focus" className="glass-strong flex items-center gap-2 rounded-full px-3.5 py-2 text-sm text-bloom-700">
      <Timer className="h-4 w-4" />
      <span className="tabular-nums">{fmtClock(remaining)}</span>
      <span className="text-xs text-ink-faint">{timer.status === 'paused' ? 'paused' : timer.mode}</span>
    </NavLink>
  );
}

export function Layout() {
  const night = useLook().look === 'night';
  const location = useLocation();
  const setDistracted = useUI((s) => s.setDistracted);
  const [drawer, setDrawer] = useState(false);
  const isHome = location.pathname === '/';

  return (
    <div className="min-h-screen">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col p-4 lg:flex">
        <div className="glass flex h-full flex-col p-3">
          <NavLink to="/" className="mb-4 flex items-center gap-3 px-3 pt-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-bloom-200 to-bloom-400 text-white shadow-soft">
              {night ? <Moon className="h-5 w-5" /> : <Flower2 className="h-5 w-5" />}
            </span>
            <span>
              <span className="block font-serif text-xl leading-none text-ink">Bloom</span>
              <span className="text-[11px] text-ink-faint">Your GATE 2027 Journey</span>
            </span>
          </NavLink>
          <nav className="thin-scroll -mr-1 flex-1 space-y-0.5 overflow-y-auto pr-1" aria-label="Main">
            {[...NAV, ...EXTRA].map((n, i) => (
              <div key={n.to}>
                {i === NAV.length && <div className="mx-3 my-2 h-px bg-bloom-100" />}
                <NavLink
                  to={n.to} end={n.to === '/'}
                  className={({ isActive }) => cn('group relative flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm transition-colors', isActive ? 'text-bloom-700' : 'text-ink-soft hover:bg-white/50 hover:text-ink')}
                >
                  {({ isActive }) => (
                    <>
                      {isActive && <motion.span layoutId="nav-active" className="absolute inset-0 rounded-2xl bg-white/80 shadow-soft" transition={{ type: 'spring', stiffness: 380, damping: 32 }} />}
                      <n.icon className="relative h-[18px] w-[18px]" />
                      <span className="relative">{n.label}</span>
                    </>
                  )}
                </NavLink>
              </div>
            ))}
          </nav>
          <button onClick={() => setDistracted(true)} className="mt-3 flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-bloom-100 to-lavender-100 px-3 py-3 text-sm font-medium text-bloom-700 transition hover:shadow-soft active:scale-[0.98]">
            <Wind className="h-4 w-4" /> I’m getting distracted
          </button>
          <div className="mt-2"><UserChip /></div>
        </div>
      </aside>

      {/* Floating helpers */}
      <div className="fixed bottom-24 right-4 z-40 flex flex-col items-end gap-2 lg:bottom-6 lg:right-6">
        <MiniTimer />
        <button
          onClick={() => setDistracted(true)}
          className="glass-strong flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium text-bloom-700 transition hover:shadow-glow active:scale-95 lg:hidden"
        >
          <Wind className="h-4 w-4" /> Distracted?
        </button>
      </div>

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-3 bottom-3 z-40 lg:hidden" aria-label="Main">
        <div className="glass-strong flex items-center justify-around rounded-full px-2 py-1.5" style={{ paddingBottom: 'max(0.375rem, env(safe-area-inset-bottom))' }}>
          {NAV.filter((n) => MOBILE_MAIN.includes(n.to)).map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === '/'} className={({ isActive }) => cn('flex flex-col items-center gap-0.5 rounded-full px-3 py-1.5 text-[10px] transition', isActive ? 'text-bloom-600' : 'text-ink-faint')}>
              <n.icon className="h-5 w-5" />
              {n.label.replace("Today's ", '').replace('My ', '').replace(' Mode', '')}
            </NavLink>
          ))}
          <button onClick={() => setDrawer(true)} className="flex flex-col items-center gap-0.5 rounded-full px-3 py-1.5 text-[10px] text-ink-faint" aria-label="More sections">
            <MoreHorizontal className="h-5 w-5" /> More
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {drawer && (
          <motion.div className="fixed inset-0 z-50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-ink/20 backdrop-blur-sm" onClick={() => setDrawer(false)} />
            <motion.div className="glass-strong absolute inset-x-0 bottom-0 rounded-b-none p-5 pb-8" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ type: 'spring', stiffness: 300, damping: 32 }}>
              <div className="mb-4 flex items-center justify-between">
                <span className="font-serif text-xl">All sections</span>
                <button className="btn-icon" onClick={() => setDrawer(false)} aria-label="Close"><X className="h-5 w-5" /></button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[...NAV, ...EXTRA].map((n) => (
                  <NavLink key={n.to} to={n.to} end={n.to === '/'} onClick={() => setDrawer(false)} className={({ isActive }) => cn('flex flex-col items-center gap-1.5 rounded-2xl p-3 text-center text-xs', isActive ? 'bg-white text-bloom-700 shadow-soft' : 'bg-white/40 text-ink-soft')}>
                    <n.icon className="h-5 w-5" />{n.label}
                  </NavLink>
                ))}
              </div>
              <div className="mt-4 rounded-2xl bg-white/50"><UserChip /></div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className={cn('lg:pl-64', !isHome && 'px-4 pb-32 pt-6 sm:px-6 lg:px-10 lg:pb-12 lg:pt-10')}>
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className={cn(!isHome && 'mx-auto max-w-6xl')}
        >
          <Suspense fallback={<div className="flex h-[60vh] items-center justify-center text-bloom-400"><Loader2 className="h-6 w-6 animate-spin" /></div>}>
            <Outlet />
          </Suspense>
        </motion.div>
      </main>
    </div>
  );
}
