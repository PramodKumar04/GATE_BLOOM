/** @type {import('tailwindcss').Config} */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bloom: {
          50: v('b50'), 100: v('b100'), 200: v('b200'), 300: v('b300'),
          400: v('b400'), 500: v('b500'), 600: v('b600'), 700: v('b700'),
        },
        ink: { DEFAULT: '#3d3540', soft: '#6b6070', faint: '#9a8f9e' },
        cream: '#fdf8f3',
        lavender: { 100: '#efeafb', 200: '#ded4f5', 400: '#b3a0e6', 600: '#8a72c9' },
        peach: { 100: '#fdeee4', 200: '#fbd9c4', 400: '#f4ad86' },
        sage: { 100: '#e9f2ea', 200: '#d0e4d3', 400: '#8fbf97', 600: '#5e9468' },
      },
      fontFamily: {
        serif: ['Fraunces', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        glass: '0 8px 32px -8px rgba(160, 90, 120, 0.18), inset 0 1px 0 rgba(255,255,255,0.6)',
        soft: '0 4px 20px -6px rgba(160, 90, 120, 0.22)',
        glow: '0 0 0 4px rgb(var(--b300) / 0.35), 0 0 24px rgb(var(--b400) / 0.45)',
      },
      borderRadius: { '4xl': '2rem' },
    },
  },
  plugins: [],
};
