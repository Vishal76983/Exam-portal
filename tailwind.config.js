/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/pages/student/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#142B4A',
          50: '#EEF2F8',
          100: '#D4DFEE',
          200: '#A9BFDD',
          600: '#1D3E6B',
          700: '#18345A',
          800: '#142B4A',
          900: '#0E1F36',
        },
        brand: {
          DEFAULT: '#3478C8',
          hover: '#2A64AB',
          light: '#8EC5F5',
          soft: '#EAF3FD',
        },
        ice: {
          DEFAULT: '#8EC5F5',
          soft: '#E6F2FD',
          muted: '#CBE4FA',
        },
        surface: {
          bg: '#F3F6FB',
          card: '#FFFFFF',
        },
        accent: {
          purple: '#6B5CE7',
          purpleSoft: '#F1EFFD',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        heading: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(20, 43, 74, 0.06), 0 4px 16px rgba(20, 43, 74, 0.04)',
        'card-hover': '0 4px 12px rgba(20, 43, 74, 0.08), 0 10px 28px rgba(52, 120, 200, 0.10)',
      },
    },
  },
  plugins: [],
};
