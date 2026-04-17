/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["Cambria", "Palatino Linotype", "Book Antiqua", "serif"],
        body: ["Candara", "Segoe UI", "Trebuchet MS", "sans-serif"]
      }
    }
  },
  plugins: []
};
