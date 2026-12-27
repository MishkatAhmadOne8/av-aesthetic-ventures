/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./public/**/*.html",
    "./public/**/*.js",
    "./src/**/*.js"
  ],
  theme: {
    extend: {
      colors: {
        midnight: "#111111",
        "midnight-light": "#1E1E1E",
        "electric-orange": "#FF6B35",
        "electric-orange-hover": "#E85A24",
        "soft-gray": "#F7F7F8",
        "border-gray": "#E5E7EB"
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
        display: ["Poppins", "Inter", "system-ui", "sans-serif"]
      }
    }
  },
  plugins: []
};
