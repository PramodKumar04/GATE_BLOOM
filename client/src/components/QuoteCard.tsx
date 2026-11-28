import { AnimatePresence, motion } from 'framer-motion';
import { Heart, RefreshCw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { dailyQuote, QUOTES, randomQuote, type Quote } from '../data/quotes';
import { cn } from '../lib/utils';
import { useStore } from '../store';
import { genderize } from '../lib/look';

export function useAllQuotes(): Quote[] {
  const custom = useStore((s) => s.customQuotes);
  return useMemo(() => [...QUOTES, ...custom], [custom]);
}

export function QuoteCard({ className }: { className?: string }) {
  const all = useAllQuotes();
  const favorites = useStore((s) => s.favorites);
  const gender = useStore((s) => s.profile.gender);
  const toggle = useStore((s) => s.toggleFavorite);
  const [q, setQ] = useState<Quote>(() => dailyQuote(QUOTES));
  const fav = favorites.includes(q.id);
  return (
    <div className={cn('glass relative overflow-hidden p-6', className)}>
      <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-bloom-200/40 blur-2xl" />
      <div className="mb-3 flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-[0.18em] text-bloom-500">Today’s thought · {q.category}</span>
        <div className="flex">
          <button className="btn-icon" onClick={() => setQ(randomQuote(all, q.id))} aria-label="Show another quote"><RefreshCw className="h-4 w-4" /></button>
          <button className={cn('btn-icon', fav && 'text-bloom-500')} onClick={() => toggle(q.id)} aria-label={fav ? 'Remove from favourites' : 'Save to favourites'} aria-pressed={fav}>
            <motion.span key={String(fav)} initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 14 }}>
              <Heart className="h-4 w-4" fill={fav ? 'currentColor' : 'none'} />
            </motion.span>
          </button>
        </div>
      </div>
      <AnimatePresence mode="wait">
        <motion.p key={q.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="font-serif text-xl leading-snug text-ink">
          “{genderize(q.text, gender)}”
        </motion.p>
      </AnimatePresence>
    </div>
  );
}
