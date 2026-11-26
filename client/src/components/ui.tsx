import { animate, AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion';
import {
  Award, Brain, CircuitBoard, Clipboard, Clock, Code2, Cpu, Crown, Database, FileCode2, Flame, Flower2, Gem,
  Infinity as InfinityIcon, Layers, Leaf, Mountain, Network, Sigma, Sparkles, Sprout, Target, Trophy, Workflow, X,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../lib/utils';

const ICONS: Record<string, LucideIcon> = {
  sigma: Sigma, circuit: CircuitBoard, cpu: Cpu, code: Code2, workflow: Workflow, infinity: InfinityIcon,
  filecode: FileCode2, layers: Layers, database: Database, network: Network, brain: Brain,
  sprout: Sprout, flower: Flower2, clock: Clock, trophy: Trophy, flame: Flame, crown: Crown, award: Award,
  clipboard: Clipboard, target: Target, gem: Gem, leaf: Leaf, mountain: Mountain, sparkles: Sparkles,
};

export function NamedIcon({ name, className }: { name: string; className?: string }) {
  const I = ICONS[name] ?? Sparkles;
  return <I className={className} />;
}

export function Glass({ className, children, strong, as = 'div', ...rest }: { className?: string; children: ReactNode; strong?: boolean; as?: 'div' | 'section' } & React.HTMLAttributes<HTMLDivElement>) {
  const Tag = as;
  return <Tag className={cn(strong ? 'glass-strong' : 'glass', className)} {...rest}>{children}</Tag>;
}

export function PageHeader({ eyebrow, title, subtitle, action }: { eyebrow?: string; title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && <p className="mb-1 text-xs font-medium uppercase tracking-[0.18em] text-bloom-500">{eyebrow}</p>}
        <h1 className="text-3xl text-ink sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-xl text-sm text-ink-soft">{subtitle}</p>}
      </div>
      {action && <div className="flex flex-wrap gap-2">{action}</div>}
    </header>
  );
}

export function ProgressBar({ value, className, color, height = 'h-2' }: { value: number; className?: string; color?: string; height?: string }) {
  return (
    <div className={cn('w-full overflow-hidden rounded-full bg-bloom-100/80', height, className)} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <motion.div
        className="h-full rounded-full bg-gradient-to-r from-bloom-300 to-bloom-500"
        style={color ? { background: color } : undefined}
        initial={{ width: 0 }}
        animate={{ width: `${Math.max(0, Math.min(100, value))}%` }}
        transition={{ type: 'spring', stiffness: 60, damping: 18 }}
      />
    </div>
  );
}

export function ProgressRing({ value, size = 120, stroke = 10, children, track = 'rgb(var(--b100))' }: { value: number; size?: number; stroke?: number; children?: ReactNode; track?: string }) {
  const id = useId();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="rgb(var(--b300))" />
            <stop offset="1" stopColor="rgb(var(--b500))" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r} stroke={`url(#${id})`} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - Math.max(0, Math.min(100, value)) / 100) }}
          transition={{ type: 'spring', stiffness: 50, damping: 18 }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}

export function Counter({ value, decimals = 0, suffix = '' }: { value: number; decimals?: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const prev = useRef(0);
  useEffect(() => {
    if (!inView || !ref.current) return;
    const node = ref.current;
    if (reduce) { node.textContent = value.toFixed(decimals) + suffix; return; }
    const ctrl = animate(prev.current, value, {
      duration: 1.1, ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => { node.textContent = v.toFixed(decimals) + suffix; },
    });
    prev.current = value;
    return () => ctrl.stop();
  }, [value, inView, decimals, suffix, reduce]);
  return <span ref={ref} className="tabular-nums">{(0).toFixed(decimals) + suffix}</span>;
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prevOverflow; };
  }, [open, onClose]);
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[60] flex items-end justify-center p-0 sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-ink/20 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            role="dialog" aria-modal="true" aria-label={title}
            className={cn('glass-strong relative max-h-[92vh] w-full overflow-y-auto thin-scroll rounded-b-none p-6 sm:rounded-3xl', wide ? 'sm:max-w-3xl' : 'sm:max-w-lg')}
            initial={{ y: 40, opacity: 0, scale: 0.98 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 30, opacity: 0, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 260, damping: 26 }}
          >
            <div className="mb-5 flex items-center justify-between gap-4">
              <h2 className="text-2xl">{title}</h2>
              <button className="btn-icon" onClick={onClose} aria-label="Close"><X className="h-5 w-5" /></button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

export function EmptyState({ icon = 'sprout', title, text, action }: { icon?: string; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="anim-float mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-bloom-100 to-lavender-100 text-bloom-500 shadow-soft">
        <NamedIcon name={icon} className="h-7 w-7" />
      </div>
      <h3 className="text-lg text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-ink-soft">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Segmented<T extends string>({ options, value, onChange, size = 'md' }: { options: { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void; size?: 'sm' | 'md' }) {
  const id = useId();
  return (
    <div className="inline-flex flex-wrap rounded-full bg-white/50 p-1 shadow-inner ring-1 ring-white/70" role="tablist">
      {options.map((o) => (
        <button
          key={o.value} role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)}
          className={cn('relative rounded-full font-medium transition-colors', size === 'sm' ? 'px-3 py-1 text-xs' : 'px-4 py-1.5 text-sm', value === o.value ? 'text-bloom-700' : 'text-ink-soft hover:text-ink')}
        >
          {value === o.value && <motion.span layoutId={`seg-${id}`} className="absolute inset-0 rounded-full bg-white shadow-soft" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

export function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={cn('block', className)}>
      <span className="label">{label}</span>
      {children}
    </label>
  );
}

export function Stat({ label, value, hint, icon }: { label: string; value: ReactNode; hint?: ReactNode; icon?: ReactNode }) {
  return (
    <Glass className="p-4 sm:p-5">
      <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wider text-ink-faint">
        {label}
        {icon && <span className="text-bloom-400">{icon}</span>}
      </div>
      <div className="mt-2 font-serif text-3xl text-ink">{value}</div>
      {hint && <div className="mt-1 text-xs text-ink-soft">{hint}</div>}
    </Glass>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex w-full items-center justify-between gap-4 py-2 text-left text-sm text-ink">
      {label}
      <span className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors', checked ? 'bg-bloom-400' : 'bg-ink/15')}>
        <motion.span className="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow" animate={{ left: checked ? 22 : 2 }} transition={{ type: 'spring', stiffness: 500, damping: 30 }} />
      </span>
    </button>
  );
}

/** Ambient falling petals (CSS-only). */
export function Petals({ count = 16 }: { count?: number }) {
  const [petals] = useState(() =>
    Array.from({ length: count }, (_, i) => ({
      left: Math.random() * 100,
      size: 8 + Math.random() * 10,
      dur: 12 + Math.random() * 12,
      delay: -Math.random() * 20,
      dx: (Math.random() - 0.3) * 200,
      rot: 360 + Math.random() * 540,
      hue: i % 3,
    })),
  );
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {petals.map((p, i) => (
        <svg
          key={i} className="petal" viewBox="0 0 20 20" width={p.size} height={p.size}
          style={{ left: `${p.left}%`, ['--dur' as string]: `${p.dur}s`, ['--delay' as string]: `${p.delay}s`, ['--dx' as string]: `${p.dx}px`, ['--rot' as string]: `${p.rot}deg` } as React.CSSProperties}
        >
          <path d="M10 1 C15 5 17 12 10 19 C3 12 5 5 10 1 Z" fill={['#f6b6ca', '#fbd3df', '#eea0bb'][p.hue]} opacity="0.9" />
        </svg>
      ))}
    </div>
  );
}

export const priorityChip: Record<string, string> = {
  High: 'bg-bloom-100 text-bloom-700',
  Medium: 'bg-peach-100 text-[#b0603c]',
  Low: 'bg-sage-100 text-sage-600',
};
