import forms from '@tailwindcss/forms';

// Every colour is a CSS variable defined in src/index.css (light values on :root, high-contrast on .dark),
// so components never need separate light/dark classes.
const c = (name) => `rgb(var(--${name}) / <alpha-value>)`;
const names = [
  'surface', 'card', 'inset', 'raised', 'hover', 'track', 'ink', 'muted', 'line',
  'primary', 'on-primary', 'tint', 'on-tint', 'tile',
  'bar', 'on-bar', 'bar-chip', 'bar-line', 'bar-active', 'on-bar-active',
  'success', 'success-c', 'on-success-c', 'warning-c', 'on-warning-c', 'error-c', 'on-error-c',
  'inverse', 'on-inverse', 'danger', 'danger-c',
];
// Font sizes are rem (not px), so the A- / A / A+ control really scales the page.
const size = (px, lh, ls, weight) => [`${px / 16}rem`, { lineHeight: `${lh / 16}rem`, letterSpacing: `${ls}px`, fontWeight: weight }];
const button = ['0.875rem', { lineHeight: '1.25rem', letterSpacing: '-0.015em', fontWeight: 500 }];

export default {
  content: ['./index.html', './admin/index.html', './insight/index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: Object.fromEntries(names.map((n) => [n, c(n)])),
      borderRadius: { sm: '4px', DEFAULT: '8px', md: '12px', lg: '16px', xl: '20px' },
      spacing: { xs: '4px', sm: '8px', md: '16px', lg: '24px', xl: '32px' },
      // Tailwind derives max-width from spacing too; keep its normal named widths.
      maxWidth: { md: '28rem', lg: '32rem', xl: '36rem', '2xl': '42rem', '3xl': '48rem', '5xl': '64rem', '6xl': '72rem' },
      fontFamily: {
        headline: ['Alata', 'Alata Fallback', 'Noto Sans Devanagari', 'Nirmala UI', 'sans-serif'],
        body: ['Instrument Sans', 'Instrument Fallback', 'Noto Sans Devanagari', 'Nirmala UI', 'sans-serif'],
        mono: ['Red Hat Mono', 'monospace'],
      },
      fontSize: {
        'display-lg': size(36, 44, -0.5, 400),
        'display-sm': size(28, 34, -0.25, 400),
        'headline-lg': size(24, 32, -0.2, 400),
        'headline-md': size(20, 28, 0, 400),
        'title-md': size(16, 24, 0, 600),
        'body-lg': size(16, 24, 0, 400),
        'body-md': size(14, 20, 0, 400),
        'label-lg': button,
        'label-sm': size(12, 16, 0.2, 500),
        'mono-md': size(14, 20, 0, 500),
        'mono-sm': size(12, 16, 0, 500),
      },
      transitionDuration: { DEFAULT: '120ms' },
      transitionTimingFunction: { DEFAULT: 'ease-out' },
    },
  },
  plugins: [forms],
};
