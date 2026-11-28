/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Instrument Sans', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
        mono: ['JetBrains Mono', 'Menlo', 'Monaco', 'Courier New', 'monospace'],
      },
      colors: {
        canvas: 'var(--bg-canvas)',
        surface: 'var(--bg-surface)',
        subtle: 'var(--bg-subtle)',
        hairline: 'var(--border-hairline)',
        'border-strong': 'var(--border-strong)',
        ink: {
          primary: 'var(--ink-primary)',
          secondary: 'var(--ink-secondary)',
          muted: 'var(--ink-muted)',
        },
        signal: {
          DEFAULT: 'var(--accent-signal)',
          hover: 'var(--accent-signal-hover)',
          tint: 'var(--accent-signal-tint)',
        },
        status: {
          progress: 'var(--status-progress)',
          done: 'var(--status-done)',
          warn: 'var(--status-warn)',
        },
      },
      boxShadow: {
        hairline: '0 1px 0 0 var(--border-hairline)',
        sheet: '0 1px 2px 0 rgba(20, 20, 19, 0.04)',
        popover: '0 8px 24px -4px rgba(20, 20, 19, 0.12), 0 2px 6px -1px rgba(20, 20, 19, 0.05)',
      },
    },
  },
  plugins: [],
};
