/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './client/index.html',
    './client/src/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        accent: {
          DEFAULT: '#4F46E5',
          hover: '#4338CA',
          soft: '#EEF2FF',
        },
        obsidian: {
          base: '#0B0F19',
          rail: '#111827',
          card: '#182132',
          pop: '#1E293B',
        },
        trust: '#059669',
        warn: '#D97706',
        danger: '#DC2626',
      },
      boxShadow: {
        hairline: '0 1px 2px 0 rgb(15 23 42 / 0.05)',
        card: '0 1px 3px 0 rgb(15 23 42 / 0.06), 0 1px 2px -1px rgb(15 23 42 / 0.04)',
        popover: '0 10px 28px -6px rgb(15 23 42 / 0.16), 0 4px 10px -4px rgb(15 23 42 / 0.08)',
        elevated: '0 20px 48px -12px rgb(15 23 42 / 0.25)',
      },
    },
  },
  plugins: [],
};
