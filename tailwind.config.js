/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        parchment: '#FAF0DC',
        'parchment-edge': '#E3CDA4',
        cream: '#FFF9F0',
        bark: '#4B2E1E',
        'bark-soft': '#6E4B35',
        golden: '#F5A623',
        'golden-deep': '#D4830D',
        coral: '#F26A4B',
        'coral-deep': '#D44B2E',
        'hot-pink': '#E83E8C',
        meadow: '#7BA65C',
        'meadow-soft': '#9BC177',
        cobble: '#C9B89D',
      },
      fontFamily: {
        sans: ['ui-rounded', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        serif: ['Georgia', 'Cambria', 'Times New Roman', 'serif'],
      },
      boxShadow: {
        note: '0 14px 36px rgba(45, 28, 16, 0.28), 0 3px 8px rgba(45, 28, 16, 0.14)',
        pill: '0 3px 0 #C7770B, 0 8px 18px rgba(212, 131, 13, 0.28)',
        'pill-coral': '0 4px 0 #C14328, 0 10px 20px rgba(242, 106, 75, 0.28)',
        card: '0 2px 8px rgba(75, 46, 30, 0.08)',
      },
    },
  },
  plugins: [],
};
