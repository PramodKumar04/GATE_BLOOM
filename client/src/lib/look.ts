import type { Profile, ThemeName } from '../store/types';

/** The visual "look" of the app: floral (pink riverbank) or night (dark city). */
export type Look = 'floral' | 'night';

export const MALE_THEMES: ThemeName[] = ['noir', 'mono'];
export const FLORAL_THEMES: ThemeName[] = ['blush', 'lavender', 'peach'];

export const lookOf = (p: Pick<Profile, 'gender'>): Look => (p.gender === 'male' ? 'night' : 'floral');

/** Keeps the theme inside the set allowed for the chosen look. */
export function effectiveTheme(p: Pick<Profile, 'gender' | 'theme'>): ThemeName {
  const allowed = lookOf(p) === 'night' ? MALE_THEMES : FLORAL_THEMES;
  return allowed.includes(p.theme) ? p.theme : allowed[0];
}

export const isDarkTheme = (t: ThemeName) => t === 'noir';

/** Small signature emoji used in messages. */
export const markFor = (look: Look) => (look === 'night' ? '✦' : '🌸');

/** Reads the current look from <html data-look>, for places outside React (toasts). */
export const currentLook = (): Look =>
  (typeof document !== 'undefined' && document.documentElement.dataset.look === 'night' ? 'night' : 'floral');

/** Swap the signature emoji in a message for the current look. */
export const withMark = (text: string) => (currentLook() === 'night' ? text.replace(/🌸/g, '✦') : text);

/** Adapt the few gendered phrases in the original messages. */
export function genderize(text: string, gender: Profile['gender']) {
  if (gender !== 'male') return text;
  return text
    .replace(/Give her a reason/g, 'Give him a reason')
    .replace(/Believe in the girl who/g, 'Believe in the guy who')
    .replace(/the girl who/g, 'the guy who');
}

// Remember the last look on this device so the sign-in page matches before data loads.
const LOOK_KEY = 'bloom:look';
export const rememberLook = (look: Look, theme: ThemeName) => {
  try { localStorage.setItem(LOOK_KEY, JSON.stringify({ look, theme })); } catch { /* ignore */ }
};
export const lastLook = (): { look: Look; theme: ThemeName } => {
  try {
    const v = JSON.parse(localStorage.getItem(LOOK_KEY) || 'null');
    if (v && (v.look === 'night' || v.look === 'floral')) return v;
  } catch { /* ignore */ }
  return { look: 'floral', theme: 'blush' };
};
