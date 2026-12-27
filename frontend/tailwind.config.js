/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: '#070709',
          900: '#0d0d12',
          850: '#13131a',
          800: '#1a1a24',
          700: '#252533',
        },
        gold: {
          200: '#f5e1a4',
          300: '#ebd07e',
          400: '#e2bc52',
          500: '#d4af37',
          600: '#b38e22',
          700: '#8a6b17',
        },
      },
      fontFamily: {
        display: ['Cinzel', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        gold: '0 0 24px rgba(212, 175, 55, 0.18)',
        'gold-strong': '0 0 36px rgba(212, 175, 55, 0.35)',
        glass: '0 8px 32px rgba(0, 0, 0, 0.45)',
      },
    },
  },
  plugins: [],
};
