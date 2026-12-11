/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        signature: '#FFD23F',
        ink: '#1F2937',
      },
    },
  },
  plugins: [],
}
