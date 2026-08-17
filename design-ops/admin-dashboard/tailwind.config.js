/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg:      '#0c0c10',
        surface: '#131318',
        card:    '#18181f',
        border: {
          DEFAULT: 'rgba(255,255,255,0.07)',
          light:   'rgba(255,255,255,0.13)',
        },
        ink:    '#eeeef5',
        muted:  '#6e6e85',
        accent: {
          DEFAULT: '#7C5CFC',
          light:   '#a78bfa',
        },
      },
      fontFamily: {
        display: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
