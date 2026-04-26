/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#18181b",
          900: "#ffffff",
          850: "#fafafa",
          800: "#e7e5e4",
          700: "#d6d3d1",
          500: "#a8a29e",
          300: "#78716c",
          200: "#44403c",
          100: "#292524"
        },
        signal: {
          danger: "#dc2626",
          warning: "#525252",
          green: "#047857",
          cyan: "#0f766e"
        }
      },
      fontFamily: {
        sans: [
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Helvetica Neue",
          "Arial",
          "sans-serif"
        ],
        mono: [
          "IBM Plex Mono",
          "SFMono-Regular",
          "Consolas",
          "Liberation Mono",
          "Menlo",
          "monospace"
        ]
      },
      boxShadow: {
        card: "0 18px 48px rgba(28, 25, 23, 0.08), 0 0 0 1px rgba(28, 25, 23, 0.05)",
        soft: "0 10px 28px rgba(28, 25, 23, 0.06)"
      }
    }
  },
  plugins: [],
};
