import type { Config } from "tailwindcss";

export default {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        slate: {
          925: "#0d1424",
          950: "#0a0f1a",
        },
        // Product (dashboard) palette. Solid colours only: no tints.
        ink: { DEFAULT: "#0b0c10", soft: "#24262f" },
        canvas: "#ededea",
        fill: "#e4e4df",
        muted: "#53555c",
        onink: "#c6c8d0",
        brand: "#146c3c",
        urgent: "#c20f2f",
        kind: {
          cybersecurity: "#0b0c10",
          networking: "#1f45d6",
          digitisation: "#08697a",
          software: "#5b27c4",
          hardware: "#146c3c",
          consultancy: "#8c1a5b",
          other: "#53555c",
        },
      },
      fontFamily: {
        sans: ["var(--font-onest)", "var(--font-manrope)", "system-ui", "-apple-system", "sans-serif"],
        mono: ["JetBrains Mono", "Fira Code", "Consolas", "monospace"],
      },
    },
  },
  plugins: [],
} satisfies Config;
