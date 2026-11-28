import { AnimatePresence, motion } from 'framer-motion';
import { Eye, EyeOff, Flower2, Moon, Loader2, Lock, Mail, User as UserIcon, KeyRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BackendPill } from '../components/BackendStatus';
import { Ambient, Mark, Scene, useLook } from '../components/Scene';
import { Segmented } from '../components/ui';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../store/auth';

type Mode = 'signin' | 'signup';

function InputRow({ icon: Icon, children }: { icon: typeof Mail; children: React.ReactNode }) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
      {children}
    </div>
  );
}

export default function Login() {
  const night = useLook().look === 'night';
  const login = useAuth((s) => s.login);
  const register = useAuth((s) => s.register);
  const [mode, setMode] = useState<Mode>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [needsCode, setNeedsCode] = useState(false);

  useEffect(() => { api.config().then((c) => setNeedsCode(c.signupCode)).catch(() => {}); }, []);
  useEffect(() => setError(''), [mode]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (mode === 'signup' && password.length < 8) { setError('Use at least 8 characters for your password.'); return; }
    setBusy(true);
    try {
      if (mode === 'signin') await login(email, password);
      else await register({ name, email, password, code: needsCode ? code : undefined });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 overflow-y-auto">
      <div className="fixed inset-0"><Scene /><Ambient count={16} /></div>
      <div className="relative flex min-h-full flex-col items-center justify-center gap-5 px-4 py-10">
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} className="glass-strong w-full max-w-md p-7 sm:p-9">
          <div className="mb-6 text-center">
            <div className="anim-float mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-bloom-200 to-bloom-400 text-white shadow-soft">{night ? <Moon className="h-7 w-7" /> : <Flower2 className="h-7 w-7" />}</div>
            <h1 className="text-3xl">Bloom</h1>
            <p className="mt-1 text-sm text-ink-soft">Your GATE 2027 Journey</p>
            <p className="mt-2 font-serif text-sm italic text-bloom-600">Little steps. Daily growth. One big dream.</p>
          </div>

          <div className="mb-6 flex justify-center">
            <Segmented value={mode} onChange={setMode} options={[{ value: 'signin', label: 'Sign in' }, { value: 'signup', label: 'Create account' }]} />
          </div>

          <form onSubmit={submit} className="space-y-3" noValidate>
            <AnimatePresence initial={false}>
              {mode === 'signup' && (
                <motion.div key="name" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <InputRow icon={UserIcon}><input className="field pl-10" placeholder="Your name" aria-label="Your name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required /></InputRow>
                </motion.div>
              )}
            </AnimatePresence>
            <InputRow icon={Mail}><input type="email" className="field pl-10" placeholder="Email" aria-label="Email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus /></InputRow>
            <InputRow icon={Lock}>
              <input type={show ? 'text' : 'password'} className="field pl-10 pr-11" placeholder={mode === 'signup' ? 'Password (8+ characters)' : 'Password'} aria-label="Password"
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} required />
              <button type="button" className="btn-icon absolute right-1 top-1/2 h-8 w-8 -translate-y-1/2" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'}>
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </InputRow>
            {mode === 'signup' && needsCode && (
              <InputRow icon={KeyRound}><input className="field pl-10" placeholder="Invite code" aria-label="Invite code" value={code} onChange={(e) => setCode(e.target.value)} /></InputRow>
            )}

            <AnimatePresence>
              {error && (
                <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-2xl bg-bloom-50 px-4 py-2.5 text-sm text-bloom-700" role="alert">{error}</motion.p>
              )}
            </AnimatePresence>

            <button className="btn-primary w-full py-3 text-base" disabled={busy || !email || !password || (mode === 'signup' && !name.trim())}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {mode === 'signin' ? 'Open my study space' : 'Begin my journey'} <Mark />
            </button>
          </form>
          <p className="mt-5 text-center text-xs text-ink-faint">
            {mode === 'signin' ? 'New here? ' : 'Already have an account? '}
            <button className="font-medium text-bloom-600 hover:underline" onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}>
              {mode === 'signin' ? 'Create an account' : 'Sign in'}
            </button>
          </p>
        </motion.div>
        <BackendPill />
      </div>
    </div>
  );
}
