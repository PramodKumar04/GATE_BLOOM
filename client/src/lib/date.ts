const pad = (n: number) => String(n).padStart(2, '0');

/** Local calendar date as YYYY-MM-DD. */
export const toDateStr = (d: Date = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => toDateStr();
export const fromDateStr = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (s: string, n: number) => {
  const d = fromDateStr(s);
  d.setDate(d.getDate() + n);
  return toDateStr(d);
};
export const diffDays = (a: string, b: string) =>
  Math.round((fromDateStr(a).getTime() - fromDateStr(b).getTime()) / 86400000);

export const nowHM = () => {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const fmtDate = (s: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) =>
  fromDateStr(s).toLocaleDateString(undefined, opts);

export const fmtLong = (s: string) =>
  fromDateStr(s).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

export const relDay = (s: string) => {
  const d = diffDays(s, today());
  if (d === 0) return 'Today';
  if (d === 1) return 'Tomorrow';
  if (d === -1) return 'Yesterday';
  if (d < 0) return `${-d} days ago`;
  if (d < 7) return fromDateStr(s).toLocaleDateString(undefined, { weekday: 'long' });
  return fmtDate(s);
};

export const fmtMinutes = (min: number) => {
  const m = Math.round(min);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h}h ${r}m` : `${h}h`;
};

export const fmtClock = (sec: number) => {
  const s = Math.max(0, Math.ceil(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h ? `${h}:${pad(m)}:${pad(r)}` : `${pad(m)}:${pad(r)}`;
};

export const greeting = (d = new Date()) => {
  const h = d.getHours();
  if (h < 5) return 'Still up';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
};

/** Monday of the week containing s. */
export const weekStart = (s: string) => {
  const d = fromDateStr(s);
  const dow = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - dow);
  return toDateStr(d);
};

export const hmToMin = (hm?: string) => {
  if (!hm) return null;
  const [h, m] = hm.split(':').map(Number);
  return h * 60 + m;
};

/** Whole days left until the exam (exam assumed to start at 09:30 local time). */
export const daysUntil = (examDate: string) => {
  const t = fromDateStr(examDate);
  t.setHours(9, 30, 0, 0);
  return Math.max(0, Math.floor((t.getTime() - Date.now()) / 86400000));
};
