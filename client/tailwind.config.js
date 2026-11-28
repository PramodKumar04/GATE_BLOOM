/** @type {import('tailwindcss').Config} */
// Every colour is a CSS variable so themes (pink, lavender, peach, dark, white) can swap the whole app.
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // "white" is the surface colour: true white in light themes, near-black in the dark theme.
        white: v('surface'),
        bloom: {
          50: v('b50'), 100: v('b100'), 200: v('b200'), 300: v('b300'),
          400: v('b400'), 500: v('b500'), 600: v('b600'), 700: v('b700'),
        },
        ink: { DEFAULT: v('ink'), soft: v('ink-soft'), faint: v('ink-faint') },
        cream: v('cream'),
        lavender: { 100: v('lav100'), 200: v('lav200'), 400: v('lav400'), 600: v('lav600') },
        peach: { 100: v('pea100'), 200: v('pea200'), 400: v('pea400'), 600: v('pea600') },
        sage: { 100: v('sag100'), 200: v('sag200'), 400: v('sag400'), 600: v('sag600') },
      },
      fontFamily: {
        serif: ['Fraunces', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        glass: '0 8px 32px -8px rgb(var(--shadow) / var(--shadow-a)), inset 0 1px 0 var(--glass-hl)',
        soft: '0 4px 20px -6px rgb(var(--shadow) / calc(var(--shadow-a) + 0.04))',
        glow: '0 0 0 4px rgb(var(--b300) / 0.35), 0 0 24px rgb(var(--b400) / 0.45)',
      },
      borderRadius: { '4xl': '2rem' },
    },
  },
  plugins: [],
};
