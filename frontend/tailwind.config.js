/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        display: ['Fraunces', 'Georgia', 'serif'],
      },
      colors: {
        fresh: {
          50: '#f0fdf4',
          100: '#dcfce7',
          200: '#bbf7d0',
          300: '#86efac',
          400: '#4ade80',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
          950: '#072c18',
        },
        sun: {
          50: '#fefce8',
          100: '#fef9c3',
          200: '#fef08a',
          300: '#fde047',
          400: '#facc15',
          500: '#eab308',
        },
        cream: {
          50: '#fcfdf9',
          100: '#f7f9f2',
          200: '#edf1e4',
        },
      },
      boxShadow: {
        soft: '0 10px 30px -10px rgba(20, 83, 45, 0.12)',
        card: '0 6px 24px -8px rgba(15, 23, 42, 0.08)',
        lift: '0 18px 40px -14px rgba(21, 128, 61, 0.18)',
      },
    },
  },
  plugins: [],
};
