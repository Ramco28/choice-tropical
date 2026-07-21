/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#B44B22",
        "primary-dark": "#8A3A1A",
        secondary: "#30552B",
        "secondary-dark": "#23401F",
        background: "#F0E9DC",
      },
    },
  },
  plugins: [],
};
