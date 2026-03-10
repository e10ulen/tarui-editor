/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",  // これが重要！ Reactファイル全部をスキャン
  ],
  theme: {
    extend: {
      colors: {
        paper: '#fdfaf0',
        ink: '#1a1a1a',
        accent: '#8b4513',
        border: '#d2b48c',
      },
    },
  },
  plugins: [],
}