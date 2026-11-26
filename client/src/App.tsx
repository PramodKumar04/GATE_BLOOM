import { MotionConfig } from 'framer-motion';
import { Flower2 } from 'lucide-react';
import { lazy, Suspense, useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AmbientEngine, CelebrationModal, MilestoneWatcher, PetalBurst, TimerEngine, Toasts } from './components/Overlays';
import { DistractedOverlay } from './components/DistractedOverlay';
import { Layout } from './components/Layout';
import { Field, Modal } from './components/ui';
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
      <Flower2 className="anim-float h-10 w-10" />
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
  return (
    <Modal open={!profile.onboarded} onClose={done} title="Welcome to Bloom 🌸">
      <p className="-mt-2 mb-5 text-sm text-ink-soft">Little steps. Daily growth. One big dream. Let’s make this space yours.</p>
      <div className="space-y-4">
        <Field label="What should Bloom call you?"><input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name or nickname" /></Field>
        <Field label="GATE 2027 exam date"><input type="date" className="field" value={examDate} onChange={(e) => setExamDate(e.target.value)} /></Field>
        <Field label="Your dream IIT"><input className="field" value={iit} onChange={(e) => setIit(e.target.value)} placeholder="e.g. IIT Bombay" /></Field>
      </div>
      <button className="btn-primary mt-6 w-full py-3" onClick={done}><Flower2 className="h-4 w-4" />Begin my journey</button>
      <p className="mt-3 text-center text-xs text-ink-faint">You can change all of this later in Settings.</p>
    </Modal>
  );
}

export default function App() {
  const theme = useStore((s) => s.profile.theme);
  const reduceMotion = useStore((s) => s.profile.reduceMotion);
  const status = useAuth((s) => s.status);
  const restore = useAuth((s) => s.restore);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.classList.toggle('reduce-motion', reduceMotion);
  }, [theme, reduceMotion]);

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
