import type { Config } from 'tailwindcss'

const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    // Only design-system colours exist. Tailwind's default palette is removed on purpose.
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      navy: {
        950: v('navy-950'),
        900: v('navy-900'),
        800: v('navy-800'),
        700: v('navy-700'),
        600: v('navy-600'),
        500: v('navy-500'),
        300: v('navy-300'),
        100: v('navy-100'),
        50: v('navy-50'),
      },
      gold: {
        700: v('gold-700'),
        600: v('gold-600'),
        500: v('gold-500'),
        300: v('gold-300'),
        100: v('gold-100'),
        50: v('gold-50'),
      },
      paper: v('paper'),
      white: v('white'),
      stone: {
        100: v('stone-100'),
        200: v('stone-200'),
        300: v('stone-300'),
        400: v('stone-400'),
        500: v('stone-500'),
        600: v('stone-600'),
        700: v('stone-700'),
        800: v('stone-800'),
      },
      ink: v('ink'),
      success: { DEFAULT: v('success-text'), bg: v('success-bg'), border: v('success-border') },
      warning: { DEFAULT: v('warning-text'), bg: v('warning-bg'), border: v('warning-border') },
      danger: { DEFAULT: v('danger-text'), bg: v('danger-bg'), border: v('danger-border') },
      info: { DEFAULT: v('info-text'), bg: v('info-bg'), border: v('info-border') },
    },
    fontFamily: {
      serif: ['var(--font-serif)', 'serif'],
      sans: ['var(--font-sans)', 'serif'],
      mono: ['var(--font-mono)', 'monospace'],
    },
    borderRadius: {
      none: '0',
      sm: '4px',
      md: '8px',
      lg: '12px',
      xl: '20px',
      full: '9999px',
    },
    boxShadow: {
      none: 'none',
      1: '0 1px 2px rgb(var(--navy-900) / 0.06)',
      2: '0 4px 12px rgb(var(--navy-900) / 0.08)',
      3: '0 12px 32px rgb(var(--navy-900) / 0.14)',
    },
    extend: {
      fontSize: {
        'display-xl': ['56px', { lineHeight: '60px', letterSpacing: '-0.02em', fontWeight: '700' }],
        'display-xl-m': ['40px', { lineHeight: '44px', letterSpacing: '-0.02em', fontWeight: '700' }],
        'display-lg': ['40px', { lineHeight: '46px', letterSpacing: '-0.015em', fontWeight: '700' }],
        'display-lg-m': ['32px', { lineHeight: '38px', letterSpacing: '-0.015em', fontWeight: '700' }],
        h1: ['32px', { lineHeight: '38px', letterSpacing: '-0.01em', fontWeight: '600' }],
        'h1-m': ['26px', { lineHeight: '32px', letterSpacing: '-0.01em', fontWeight: '600' }],
        h2: ['24px', { lineHeight: '30px', letterSpacing: '-0.005em', fontWeight: '600' }],
        h3: ['18px', { lineHeight: '26px', fontWeight: '600' }],
        'body-lg': ['18px', { lineHeight: '28px' }],
        body: ['16px', { lineHeight: '24px' }],
        'body-sm': ['14px', { lineHeight: '20px' }],
        label: ['13px', { lineHeight: '16px', letterSpacing: '0.02em', fontWeight: '500' }],
        overline: ['12px', { lineHeight: '16px', letterSpacing: '0.08em', fontWeight: '600' }],
        'mono-lg': ['32px', { lineHeight: '36px', letterSpacing: '-0.01em', fontWeight: '500' }],
        mono: ['14px', { lineHeight: '20px', fontWeight: '500' }],
        wm: ['11px', { lineHeight: '14px' }],
      },
      transitionTimingFunction: {
        standard: 'cubic-bezier(0.2, 0, 0, 1)',
        slow: 'cubic-bezier(0.3, 0, 0, 1)',
      },
      transitionDuration: { fast: '120ms', base: '200ms', slow: '320ms' },
      maxWidth: { candidate: '480px', content: '1200px', prose: '68ch' },
    },
  },
  plugins: [],
}

export default config
