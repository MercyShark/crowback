/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        avax: {
          red: '#E84142',
          dark: '#1A1A2E',
          light: '#F5F5F5',
        },
      },
    },
  },
  plugins: [],
};
