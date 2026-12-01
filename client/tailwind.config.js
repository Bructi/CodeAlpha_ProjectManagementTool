/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "Instrument Sans",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "sans-serif",
        ],
        mono: ["JetBrains Mono", "Menlo", "Monaco", "Courier New", "monospace"],
      },
      colors: {
        canvas: "#F7F6F2",
        surface: "#FFFFFF",
        subtle: "#EFECE6",
        hairline: "#E2DFD7",
        "border-strong": "#C8C3B8",
        ink: {
          primary: "#141413",
          secondary: "#57554E",
          muted: "#8C8980",
        },
        signal: {
          DEFAULT: "#E04E2A",
          hover: "#C83F1D",
          tint: "#FDF1EE",
        },
        status: {
          progress: "#1D4ED8",
          done: "#15803D",
          warn: "#B45309",
        },
      },
      boxShadow: {
        hairline: "0 1px 0 0 var(--border-hairline)",
        sheet: "0 1px 2px 0 rgba(20, 20, 19, 0.04)",
        popover:
          "0 8px 24px -4px rgba(20, 20, 19, 0.12), 0 2px 6px -1px rgba(20, 20, 19, 0.05)",
      },
    },
  },
  plugins: [],
};
