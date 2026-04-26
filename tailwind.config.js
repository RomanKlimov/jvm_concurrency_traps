/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#1f2433",
          900: "#ffffff",
          850: "#f8fafc",
          800: "#eef2f7",
          700: "#d8dee9",
          500: "#8b94a7",
          300: "#667085",
          200: "#3f4656",
          100: "#202433"
        },
        signal: {
          danger: "#ef4444",
          warning: "#f97316",
          green: "#059669",
          cyan: "#0891b2"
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
          "sans-serif"
        ],
        mono: [
          "JetBrains Mono",
          "SFMono-Regular",
          "Consolas",
          "Liberation Mono",
          "Menlo",
          "monospace"
        ]
      },
      boxShadow: {
        card: "0 22px 70px rgba(31, 36, 51, 0.10), 0 0 0 1px rgba(31, 36, 51, 0.06)",
        soft: "0 12px 34px rgba(31, 36, 51, 0.08)"
      }
    }
  },
  plugins: [],
};
