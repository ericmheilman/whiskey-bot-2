// DESIGN NOTES
// 1. Surface elevation system: 4 levels (base → surface → raised → overlay) for clear depth hierarchy
// 2. Restrained palette: gold accent used sparingly, cool slate neutrals for structure
// 3. Inter (body) + JetBrains Mono (data) font pairing — readable, professional, modern
// 4. Minimal purposeful animation — no glow/shimmer/noise, just clean transitions
// 5. CSS custom properties via theme for future light-mode toggle

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Surface elevation system
        base: '#0c0c14',
        surface: '#141420',
        raised: '#1c1c2e',
        overlay: '#252538',

        // Legacy aliases (keeps existing classes working during migration)
        primary: {
          dark: '#0c0c14',
          DEFAULT: '#141420',
          light: '#1c1c2e',
        },

        // Borders
        border: {
          DEFAULT: '#2a2a3e',
          subtle: '#1e1e30',
          hover: '#3a3a52',
        },

        // Accent — restrained gold
        accent: {
          gold: '#c9a227',
          'gold-light': '#dbb93a',
          'gold-muted': '#a08420',
          // Legacy blue aliases
          blue: '#1e1e30',
          'blue-light': '#2a2a3e',
        },

        // Text hierarchy
        txt: {
          primary: '#ececf0',
          secondary: '#8888a0',
          muted: '#555568',
          inverse: '#0c0c14',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        // Type scale with tracking
        'display': ['2.5rem', { lineHeight: '1.1', letterSpacing: '-0.025em', fontWeight: '300' }],
        'title': ['1.75rem', { lineHeight: '1.2', letterSpacing: '-0.02em', fontWeight: '500' }],
        'heading': ['1.25rem', { lineHeight: '1.3', letterSpacing: '-0.01em', fontWeight: '600' }],
        'body': ['0.875rem', { lineHeight: '1.5', fontWeight: '400' }],
        'caption': ['0.75rem', { lineHeight: '1.5', letterSpacing: '0.02em', fontWeight: '500' }],
        'mono-sm': ['0.8125rem', { lineHeight: '1.5', fontWeight: '400' }],
      },
      borderRadius: {
        'card': '12px',
        'input': '8px',
        'button': '8px',
        'chip': '6px',
      },
      boxShadow: {
        'card': '0 1px 3px rgba(0, 0, 0, 0.3), 0 1px 2px rgba(0, 0, 0, 0.2)',
        'card-hover': '0 4px 12px rgba(0, 0, 0, 0.4), 0 2px 4px rgba(0, 0, 0, 0.3)',
        'elevated': '0 8px 24px rgba(0, 0, 0, 0.5)',
        'inner-glow': 'inset 0 1px 0 rgba(255, 255, 255, 0.03)',
        'gold-subtle': '0 0 0 1px rgba(201, 162, 39, 0.2)',
        'sidebar': '4px 0 28px -6px rgba(0, 0, 0, 0.55)',
        'topbar': '0 1px 0 rgba(255, 255, 255, 0.05), 0 8px 24px -12px rgba(0, 0, 0, 0.35)',
      },
      keyframes: {
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'fade-in-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-down': {
          '0%': { opacity: '0', transform: 'translateY(-4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.97)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 0.2s ease-out',
        'fade-in-up': 'fade-in-up 0.3s ease-out',
        'slide-down': 'slide-down 0.15s ease-out',
        'scale-in': 'scale-in 0.2s ease-out',
      },
      backdropBlur: {
        xs: '2px',
      },
      spacing: {
        '18': '4.5rem',
        '88': '22rem',
      },
    },
  },
  plugins: [],
}
