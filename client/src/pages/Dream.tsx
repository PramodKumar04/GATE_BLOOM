import { AnimatePresence, motion } from 'framer-motion';
import { Heart, Mail, MailOpen, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useAllQuotes } from '../components/QuoteCard';
import { Scene } from '../components/Scene';
import { Field, Glass, PageHeader, Segmented } from '../components/ui';
import { QUOTE_CATEGORIES } from '../data/quotes';
import { diffDays, fmtDate, today } from '../lib/date';
import { cn } from '../lib/utils';
import { genderize } from '../lib/look';
import { useStore } from '../store';
import { useUI } from '../store/ui';

function Letter() {
  const dream = useStore((s) => s.dream);
  const update = useStore((s) => s.updateDream);
  const { toast, petalBurst } = useUI();
  const [editing, setEditing] = useState(!dream.letter);
  const [draft, setDraft] = useState(dream.letter);
  const t = today();
  const days = diffDays(dream.letterOpenDate, t);
  const ready = days <= 0;

  if (editing) {
    return (
      <div className="space-y-3">
        <Field label="A letter to yourself"><textarea className="field min-h-[180px] font-serif text-base leading-relaxed" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Dear me, by the time you read this…" /></Field>
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Open it on" className="w-48"><input type="date" className="field" min={t} value={dream.letterOpenDate} onChange={(e) => update({ letterOpenDate: e.target.value })} /></Field>
          <button className="btn-primary" disabled={!draft.trim()} onClick={() => { update({ letter: draft.trim(), letterOpened: false }); setEditing(false); toast('Letter sealed until ' + fmtDate(dream.letterOpenDate, { day: 'numeric', month: 'long', year: 'numeric' }) + ' 💌'); }}>
            <Mail className="h-4 w-4" />Seal the letter
          </button>
        </div>
      </div>
    );
  }
  if (dream.letterOpened || (ready && dream.letterOpened)) {
    return (
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-3xl bg-cream p-6 shadow-inner">
        <p className="whitespace-pre-wrap font-serif text-lg leading-relaxed text-ink">{dream.letter}</p>
        <p className="mt-4 text-right text-xs text-ink-faint">— written by you, opened {fmtDate(dream.letterOpenDate, { day: 'numeric', month: 'long', year: 'numeric' })}</p>
        <button className="btn-ghost mt-2 text-xs" onClick={() => { setDraft(''); setEditing(true); }}>Write a new letter</button>
      </motion.div>
    );
  }
  return (
    <div className="flex flex-col items-center py-6 text-center">
      <motion.div className={cn('mb-4 flex h-24 w-32 items-center justify-center rounded-2xl bg-gradient-to-br from-bloom-100 to-lavender-100 shadow-soft', ready && 'anim-glow')} animate={ready ? { rotate: [0, -3, 3, 0] } : {}} transition={{ repeat: Infinity, duration: 2.5 }}>
        <Mail className="h-10 w-10 text-bloom-500" />
      </motion.div>
      {ready ? (
        <>
          <p className="font-serif text-xl">Your letter is ready to open</p>
          <button className="btn-primary mt-4" onClick={() => { update({ letterOpened: true }); petalBurst(); }}><MailOpen className="h-4 w-4" />Open my letter</button>
        </>
      ) : (
        <>
          <p className="font-serif text-xl">Sealed with love</p>
          <p className="mt-1 text-sm text-ink-soft">Opens on {fmtDate(dream.letterOpenDate, { day: 'numeric', month: 'long', year: 'numeric' })} · {days} day{days > 1 ? 's' : ''} to go</p>
          <button className="btn-ghost mt-3 text-xs" onClick={() => { setDraft(dream.letter); setEditing(true); }}>Rewrite or change the date</button>
        </>
      )}
    </div>
  );
}

export default function Dream() {
  const dream = useStore((s) => s.dream);
  const profile = useStore((s) => s.profile);
  const update = useStore((s) => s.updateDream);
  const favorites = useStore((s) => s.favorites);
  const toggleFav = useStore((s) => s.toggleFavorite);
  const custom = useStore((s) => s.customQuotes);
  const addCustom = useStore((s) => s.addCustomQuote);
  const delCustom = useStore((s) => s.deleteCustomQuote);
  const all = useAllQuotes();
  const [newQuote, setNewQuote] = useState('');
  const [cat, setCat] = useState<string>('Favourites');
  const iit = dream.iit || profile.targetIIT;
  const spec = dream.specialization || profile.specialization;

  const shown = useMemo(() => (cat === 'Favourites' ? all.filter((q) => favorites.includes(q.id)) : cat === 'Mine' ? custom : all.filter((q) => q.category === cat)), [cat, all, favorites, custom]);

  return (
    <div>
      <PageHeader eyebrow="Why you started" title="My Dream" subtitle="Write it down. Bloom will gently remind you of it whenever focus slips away." />

      <div className="relative mb-6 overflow-hidden rounded-4xl shadow-glass">
        <div className="absolute inset-0"><Scene dream /></div>
        <div className="relative flex min-h-[320px] items-end p-5 sm:p-8">
          <div className="glass-strong max-w-xl p-6">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-bloom-500">My dream card</p>
            <p className="mt-2 font-serif text-2xl leading-snug text-ink">
              {profile.name ? `${profile.name}, ` : ''}future student of <span className="text-bloom-600">{iit || 'your dream IIT'}</span>{spec ? <> · <span className="italic">{spec}</span></> : null}
            </p>
            <p className="mt-3 font-serif text-base font-semibold italic text-bloom-500">
              “The IIT I dream of is not just a destination. It is the result of the effort I put in today.”
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Glass className="space-y-4 p-6">
          <h2 className="section-title flex items-center gap-2"><Heart className="h-5 w-5 text-bloom-400" />Your dream</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Dream IIT"><input className="field" value={dream.iit} onChange={(e) => update({ iit: e.target.value })} placeholder={profile.targetIIT || 'IIT Bombay'} /></Field>
            <Field label="Dream specialisation"><input className="field" value={dream.specialization} onChange={(e) => update({ specialization: e.target.value })} placeholder={profile.specialization || 'e.g. Artificial Intelligence'} /></Field>
          </div>
          <Field label="Why I want to crack GATE"><textarea className="field min-h-[100px]" value={dream.why} onChange={(e) => update({ why: e.target.value })} placeholder={genderize('For my family, for the research I want to do, for the girl who dreamed of this…', profile.gender)} /></Field>
          <Field label="A message to my future self"><textarea className="field min-h-[90px] font-serif" value={dream.futureMessage} onChange={(e) => update({ futureMessage: e.target.value })} placeholder="Short and true. It appears on your “I’m getting distracted” screen." /></Field>
          <p className="text-xs text-ink-faint">Saved automatically.</p>
        </Glass>

        <Glass className="p-6">
          <h2 className="section-title mb-4 flex items-center gap-2"><Mail className="h-5 w-5 text-bloom-400" />Letter to future me</h2>
          <Letter />
        </Glass>

        <Glass className="p-6 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <h2 className="section-title mr-auto flex items-center gap-2"><Sparkles className="h-5 w-5 text-bloom-400" />Words that keep you going</h2>
          </div>
          <div className="no-scrollbar mb-4 overflow-x-auto">
            <Segmented size="sm" value={cat} onChange={setCat} options={['Favourites', 'Mine', ...QUOTE_CATEGORIES].map((c) => ({ value: c, label: c === 'Favourites' ? `♥ Favourites (${favorites.length})` : c === 'Mine' ? `My words (${custom.length})` : c }))} />
          </div>
          {cat === 'Mine' && (
            <form className="mb-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (newQuote.trim()) { addCustom(newQuote.trim()); setNewQuote(''); } }}>
              <input className="field" value={newQuote} onChange={(e) => setNewQuote(e.target.value)} placeholder="Write a message only you would say to yourself…" />
              <button className="btn-primary shrink-0" disabled={!newQuote.trim()}><Plus className="h-4 w-4" />Add</button>
            </form>
          )}
          {shown.length === 0 ? (
            <p className="py-6 text-center text-sm text-ink-faint">{cat === 'Favourites' ? 'Tap the heart on any quote to keep it here.' : 'Your own messages join the rotation on Home and the distraction screen.'}</p>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              <AnimatePresence>
                {shown.map((q) => {
                  const fav = favorites.includes(q.id);
                  return (
                    <motion.li key={q.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex items-start gap-3 rounded-2xl bg-white/60 p-4">
                      <p className="flex-1 font-serif text-[15px] leading-snug text-ink">“{genderize(q.text, profile.gender)}”</p>
                      <div className="flex flex-col">
                        <button className={cn('btn-icon h-8 w-8', fav && 'text-bloom-500')} onClick={() => toggleFav(q.id)} aria-pressed={fav} aria-label={fav ? 'Unfavourite' : 'Favourite'}><Heart className="h-4 w-4" fill={fav ? 'currentColor' : 'none'} /></button>
                        {q.category === 'Mine' && <button className="btn-icon h-8 w-8 hover:!text-red-400" onClick={() => delCustom(q.id)} aria-label="Delete"><Trash2 className="h-4 w-4" /></button>}
                      </div>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          )}
        </Glass>
      </div>
    </div>
  );
}
