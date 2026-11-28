import { MotionConfig } from 'framer-motion';
import { Flower2, Moon } from 'lucide-react';
import { lazy, Suspense, useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AmbientEngine, CelebrationModal, MilestoneWatcher, PetalBurst, TimerEngine, Toasts } from './components/Overlays';
import { DistractedOverlay } from './components/DistractedOverlay';
import { Layout } from './components/Layout';
import { Field, Modal, Segmented } from './components/ui';
import { effectiveTheme, isDarkTheme, lastLook, lookOf, markFor, rememberLook } from './lib/look';
import type { Gender } from './store/types';
import { useStore } from './store';
import { useAuth } from './store/auth';

const Login = lazy(() => import('./pages/Login'));
const Home = lazy(() => import('./pages/Home'));
const Syllabus = lazy(() => import('./pages/Syllabus'));
const Plan = lazy(() => import('./pages/Plan'));
const Focus = lazy(() => import('./pages/Focus'));
const Revision = lazy(() => import('./pages/Revision'));
const Pyq = lazy(() => import('./pages/Pyq'));
const Mocks = lazy(() => import('./pages/Mocks'));
const Analytics = lazy(() => import('./pages/Analytics'));
const CalendarPage = lazy(() => import('./pages/Calendar'));
const Dream = lazy(() => import('./pages/Dream'));
const Milestones = lazy(() => import('./pages/Milestones'));
const Settings = lazy(() => import('./pages/Settings'));

function Splash({ text }: { text: string }) {
  return (
    <div className="flex h-screen flex-col items-center justify-center gap-3 text-bloom-500">
      {lastLook().look === 'night' ? <Moon className="anim-float h-10 w-10" /> : <Flower2 className="anim-float h-10 w-10" />}
      <p className="text-sm text-ink-soft">{text}</p>
    </div>
  );
}

function Onboarding() {
  const profile = useStore((s) => s.profile);
  const update = useStore((s) => s.updateProfile);
  const [name, setName] = useState(profile.name);
  const [examDate, setExamDate] = useState(profile.examDate);
  const [iit, setIit] = useState(profile.targetIIT);
  useEffect(() => { setName(profile.name); setExamDate(profile.examDate); setIit(profile.targetIIT); }, [profile.name, profile.examDate, profile.targetIIT]);
  const done = () => update({ name: name.trim(), examDate, targetIIT: iit.trim(), onboarded: true });
  // Choosing a gender switches the look straight away, so the choice is visible behind the dialog.
  const setGender = (g: Gender) => update({ gender: g, theme: g === 'male' ? 'noir' : 'blush' });
  const night = lookOf(profile) === 'night';
  return (
    <Modal open={!profile.onboarded} onClose={done} title={`Welcome to Bloom ${markFor(lookOf(profile))}`}>
      <p className="-mt-2 mb-5 text-sm text-ink-soft">Little steps. Daily growth. One big dream. Let’s make this space yours.</p>
      <div className="space-y-4">
        <Field label="What should Bloom call you?"><input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name or nickname" /></Field>
        <div>
          <span className="label">I am</span>
          <Segmented value={profile.gender || 'female'} onChange={(v) => setGender(v as Gender)} options={[{ value: 'female', label: 'Female' }, { value: 'male', label: 'Male' }]} />
          <p className="mt-1.5 text-xs text-ink-faint">{night ? 'Night city look · dark and white themes.' : 'Riverbank blossom look · pink, lavender and peach themes.'}</p>
        </div>
        <Field label="GATE 2027 exam date"><input type="date" className="field" value={examDate} onChange={(e) => setExamDate(e.target.value)} /></Field>
        <Field label="Your dream IIT"><input className="field" value={iit} onChange={(e) => setIit(e.target.value)} placeholder="e.g. IIT Bombay" /></Field>
      </div>
      <button className="btn-primary mt-6 w-full py-3" onClick={done}>{night ? <Moon className="h-4 w-4" /> : <Flower2 className="h-4 w-4" />}Begin my journey</button>
      <p className="mt-3 text-center text-xs text-ink-faint">You can change all of this later in Settings.</p>
    </Modal>
  );
}

export default function App() {
  const gender = useStore((s) => s.profile.gender);
  const rawTheme = useStore((s) => s.profile.theme);
  const reduceMotion = useStore((s) => s.profile.reduceMotion);
  const status = useAuth((s) => s.status);
  const restore = useAuth((s) => s.restore);
  const ready = status === 'ready';

  // Apply the theme + look. Before sign-in, reuse the last look seen on this device.
  const look = ready ? lookOf({ gender }) : lastLook().look;
  const theme = ready ? effectiveTheme({ gender, theme: rawTheme }) : lastLook().theme;
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.look = look;
    root.classList.toggle('reduce-motion', reduceMotion);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDarkTheme(theme) ? '#0c0d10' : theme === 'mono' ? '#fafafa' : '#f9dbe5');
    if (ready) rememberLook(look, theme);
  }, [theme, look, reduceMotion, ready]);

  useEffect(() => { void restore(); }, [restore]);

  if (status === 'checking') return <Splash text="Opening Bloom…" />;
  if (status === 'loading') return <Splash text="Gathering your progress…" />;

  if (status === 'anon') {
    return (
      <MotionConfig reducedMotion="user">
        <Suspense fallback={<Splash text="Opening Bloom…" />}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </Suspense>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion={reduceMotion ? 'always' : 'user'}>
      <Routes>
        <Route path="/login" element={<Navigate to="/" replace />} />
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="syllabus" element={<Syllabus />} />
          <Route path="plan" element={<Plan />} />
          <Route path="focus" element={<Focus />} />
          <Route path="revision" element={<Revision />} />
          <Route path="pyq" element={<Pyq />} />
          <Route path="mocks" element={<Mocks />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="dream" element={<Dream />} />
          <Route path="milestones" element={<Milestones />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<Home />} />
        </Route>
      </Routes>
      <TimerEngine />
      <AmbientEngine />
      <MilestoneWatcher />
      <DistractedOverlay />
      <Onboarding />
      <CelebrationModal />
      <PetalBurst />
      <Toasts />
    </MotionConfig>
  );
}
