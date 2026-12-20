/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: { 950: '#0a0e1f', 900: '#0f1530' },
        surface: { DEFAULT: '#1a1442', light: '#241b5a' },
        brand: { DEFAULT: '#3b82f6', violet: '#8b5cf6' },
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
};
