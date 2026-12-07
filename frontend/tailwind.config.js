/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#17233b",
        muted: "#77839a",
        line: "#e7ebf2",
        brand: "#5366e8",
        "brand-dark": "#4354ce",
        canvas: "#f7f8fc"
      },
      boxShadow: {
        card: "0 8px 30px rgba(27, 44, 86, .06)"
      }
    }
  },
  plugins: []
};
