import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#0b0f14",
        sidebar: "#101720",
        panel: "#151d27",
        raised: "#1b2631",
        border: "#293541",
        ink: "#f2f5f8",
        muted: "#9aa7b4",
        dim: "#7f8d9b",
        red: "#e10600",
        redtext: "#ff6b66",
        green: "#24c78b",
        amber: "#f2b84b",
        cyan: "#42b8d5"
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        heading: ["var(--font-grotesk)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"]
      },
      borderRadius: {
        panel: "13px"
      }
    }
  },
  plugins: []
};

export default config;
