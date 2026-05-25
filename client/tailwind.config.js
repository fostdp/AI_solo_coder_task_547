/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'sky-dark': '#0a1628',
        'sky-blue': '#1a365d',
        'sky-light': '#3182ce',
        'cloud-white': '#e2e8f0',
        'particle-white': '#f7fafc',
        'particle-blue': '#63b3ed'
      },
      fontFamily: {
        'science': ['Segoe UI', 'system-ui', 'sans-serif']
      }
    },
  },
  plugins: [],
}
