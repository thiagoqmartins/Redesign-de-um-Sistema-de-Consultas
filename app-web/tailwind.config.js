/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef7f8",
          100: "#d7edf0",
          200: "#b0dce2",
          300: "#7cc4cf",
          400: "#45a5b6",
          500: "#2a8a9c",
          600: "#237083",
          700: "#1f5a6b",
          800: "#0f2f5c",
          900: "#0a2140",
          950: "#061733",
        },
        tealbrand: "#14b8a6",
      },
    },
  },
  plugins: [],
};
