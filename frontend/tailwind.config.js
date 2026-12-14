/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cinema: {
          bg: '#09090b',
          surface: '#111115',
          elevated: '#18181f',
          border: '#272730',
          accent: '#dc2626',
          'accent-hover': '#b91c1c',
          'accent-soft': 'rgba(220, 38, 38, 0.14)',
          gold: '#f59e0b',
          text: '#f4f4f5',
          muted: '#a1a1aa',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: '0 10px 30px -12px rgba(0, 0, 0, 0.7)',
        glow: '0 0 24px -4px rgba(220, 38, 38, 0.35)',
      },
    },
  },
  plugins: [],
};
