/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        ink: "#050505",
        paper: "#ffffff",
        mist: "#f4f4f4",
        line: "#e8e8e8",
        muted: "#777777"
      }
    }
  },
  plugins: []
};
