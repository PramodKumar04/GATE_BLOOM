export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
export const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
export const pct = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);
export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
