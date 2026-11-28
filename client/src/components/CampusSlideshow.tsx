import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, MapPin, Pause, Play, Star } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { orderForDream } from '../data/campus';
import { cn } from '../lib/utils';

const INTERVAL = 6000;

export function CampusSlideshow({ dreamIIT }: { dreamIIT: string }) {
  const photos = useMemo(() => orderForDream(dreamIIT), [dreamIIT]);
  const isDream = (i: number) => i === 0 && photos[0].match.some((m) => dreamIIT.toLowerCase().includes(m));
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [hover, setHover] = useState(false);
  const go = (d: number) => setI((x) => (x + d + photos.length) % photos.length);

  useEffect(() => {
    if (!playing || hover) return;
    const t = setTimeout(() => go(1), INTERVAL);
    return () => clearTimeout(t);
  });

  useEffect(() => {
    const next = new Image();
    next.src = photos[(i + 1) % photos.length].src;
  }, [i, photos]);

  const p = photos[i];
  return (
    <div className="glass w-full overflow-hidden p-0" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
      role="region" aria-roledescription="carousel" aria-label="IIT campus photos">
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-black/20">
        <AnimatePresence initial={false}>
          <motion.img key={p.id} src={p.src} alt={`${p.iit}: ${p.caption.toLowerCase()}`}
            className="absolute inset-0 h-full w-full object-cover"
            initial={{ opacity: 0, scale: 1.06 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
            transition={{ opacity: { duration: 1 }, scale: { duration: INTERVAL / 1000 + 1, ease: 'linear' } }} />
        </AnimatePresence>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/70 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-4 text-left text-[#fff] sm:p-5" aria-live="polite">
          {isDream(i) && <div className="mb-1 inline-flex items-center gap-1 rounded-full bg-[rgba(255,255,255,0.25)] px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider backdrop-blur"><Star className="h-3 w-3" />Your dream</div>}
          <div className="font-serif text-xl sm:text-2xl">{p.iit}</div>
          <div className="flex items-center gap-1 truncate text-xs text-[rgba(255,255,255,0.85)]"><MapPin className="h-3 w-3 shrink-0" />{p.place} · {p.caption}</div>
        </div>
        <div className="absolute right-3 top-3 flex gap-1.5">
            {[
              { label: 'Previous photo', icon: <ChevronLeft className="h-4 w-4" />, on: () => go(-1) },
              { label: playing ? 'Pause slideshow' : 'Play slideshow', icon: playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />, on: () => setPlaying(!playing) },
              { label: 'Next photo', icon: <ChevronRight className="h-4 w-4" />, on: () => go(1) },
            ].map((b) => (
              <button key={b.label} onClick={b.on} aria-label={b.label} className="flex h-8 w-8 items-center justify-center rounded-full bg-[rgba(0,0,0,0.35)] text-[#fff] backdrop-blur transition hover:bg-[rgba(0,0,0,0.55)]">{b.icon}</button>
            ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
        <div className="flex gap-1.5">
          {photos.map((x, k) => (
            <button key={x.id} onClick={() => setI(k)} aria-label={`Show ${x.iit}`} aria-current={k === i}
              className={cn('h-1.5 rounded-full transition-all', k === i ? 'w-5 bg-bloom-500' : 'w-1.5 bg-bloom-200 hover:bg-bloom-300')} />
          ))}
        </div>
        <a href={p.source} target="_blank" rel="noopener noreferrer" className="text-[10px] text-ink-faint hover:text-ink-soft hover:underline">
          Photo: {p.author} · {p.license} · Wikimedia Commons
        </a>
      </div>
    </div>
  );
}
