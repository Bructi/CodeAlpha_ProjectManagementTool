/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        canvas: "#f8fafc",         // Luminous crisp slate paper
        surface: {
          DEFAULT: "#ffffff",
          1: "#ffffff",             // Pure crisp white cards
          2: "#f8fafc",             // Elevated soft hover surface
          3: "#f1f5f9",             // Structured column wells / toolbars
          4: "#e2e8f0"              // Active borders / muted badges
        },
        hairline: {
          subtle: "#f1f5f9",
          DEFAULT: "#e2e8f0",      // Primary crisp structural border
          strong: "#cbd5e1",       // Hover / active borders
          focus: "#4f46e5"         // Accent outline
        },
        brand: {
          DEFAULT: "#4f46e5",      // Electric Iris / Royal Indigo
          hover: "#4338ca",
          focus: "#3730a3",
          light: "#eef2ff",
          muted: "#6366f1"
        },
        ink: {
          DEFAULT: "#0f172a",      // High contrast deep slate ink
          muted: "#334155",        // Body text
          subtle: "#64748b",       // Metadata & subtitles
          tertiary: "#94a3b8"      // Inactive & placeholders
        },
        semantic: {
          success: "#0d9488",      // Teal/Emerald for done & positive states
          successLight: "#f0fdfa",
          warning: "#d97706",      // Warm Amber for medium/in-review
          warningLight: "#fffbeb",
          danger: "#e11d48",       // Crisp Crimson for urgent items
          dangerLight: "#fff1f2",
          info: "#0284c7",         // Cyan/Sky
          infoLight: "#f0f9ff"
        }
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'Menlo', 'Monaco', 'Courier New', 'monospace']
      },
      boxShadow: {
        subtle: "0 1px 2px 0 rgba(15, 23, 42, 0.05)",
        card: "0 1px 3px 0 rgba(15, 23, 42, 0.06), 0 1px 2px -1px rgba(15, 23, 42, 0.06)",
        cardHover: "0 8px 20px -4px rgba(15, 23, 42, 0.1), 0 4px 6px -2px rgba(15, 23, 42, 0.05)",
        elevated: "0 20px 25px -5px rgba(15, 23, 42, 0.1), 0 8px 10px -6px rgba(15, 23, 42, 0.06)",
        glow: "0 0 16px rgba(79, 70, 229, 0.2)"
      },
      transitionTimingFunction: {
        smooth: 'cubic-bezier(0.22, 1, 0.36, 1)',
        sharp: 'cubic-bezier(0.4, 0, 0.2, 1)',
      }
    },
  },
  plugins: [],
}
