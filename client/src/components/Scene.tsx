import { useState } from 'react';
import { effectiveTheme, lastLook, lookOf, markFor, type Look } from '../lib/look';
import { useStore } from '../store';
import { useAuth } from '../store/auth';
import type { ThemeName } from '../store/types';
import { CityScene } from './CityScene';
import { RiverScene } from './RiverScene';
import { Petals } from './ui';

/** Current look + theme. Before sign-in, uses the last look seen on this device. */
export function useLook(): { look: Look; theme: ThemeName } {
  const ready = useAuth((s) => s.status === 'ready');
  const gender = useStore((s) => s.profile.gender);
  const theme = useStore((s) => s.profile.theme);
  if (!ready) return lastLook();
  return { look: lookOf({ gender }), theme: effectiveTheme({ gender, theme }) };
}

/** The signature emoji for the current look (🌸 or ✦). */
export function Mark() {
  const { look } = useLook();
  return <>{markFor(look)}</>;
}

/** The animated background scene for the current look. */
export function Scene({ dream = false }: { dream?: boolean }) {
  const { look, theme } = useLook();
  if (look === 'night') return <CityScene mode={theme === 'mono' ? 'light' : 'dark'} dream={dream} />;
  return <RiverScene dream={dream} />;
}

function Rain({ count, light }: { count: number; light: boolean }) {
  const [drops] = useState(() =>
    Array.from({ length: count }, () => ({
      left: Math.random() * 105,
      h: 40 + Math.random() * 60,
      dur: 0.8 + Math.random() * 0.8,
      delay: -Math.random() * 2,
      op: 0.25 + Math.random() * 0.45,
    })),
  );
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {drops.map((d, i) => (
        <span
          key={i} className="raindrop"
          style={{
            left: `${d.left}%`, height: d.h,
            ['--dur' as string]: `${d.dur}s`, ['--delay' as string]: `${d.delay}s`, ['--op' as string]: d.op,
            ['--rain' as string]: light ? 'rgba(90, 94, 102, 0.55)' : 'rgba(215, 222, 235, 0.7)',
          } as React.CSSProperties}
        />
      ))}
    </div>
  );
}

/** Falling petals (floral look) or soft rain (night look). */
export function Ambient({ count = 16 }: { count?: number }) {
  const { look, theme } = useLook();
  if (look === 'night') return <Rain count={Math.round(count * 2.2)} light={theme === 'mono'} />;
  return <Petals count={count} />;
}
