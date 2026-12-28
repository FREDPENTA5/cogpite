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
        ink: { DEFAULT: "#18181b", soft: "#2c2c31" },
        canvas: "#f5f5f7",
        fill: "#f2f2f4",
        line: "#e4e4e8",
        muted: "#5f606a",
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
      // Product type scale and corner radii. See components/dashboard/DESIGN.md.
      fontSize: {
        meta: ["12px", "16px"],
        small: ["13px", "18px"],
        body: ["14px", "20px"],
        title: ["15px", "20px"],
        lead: ["18px", "24px"],
        page: ["22px", "28px"],
        figure: ["40px", "40px"],
      },
      // Depth instead of outlines: two soft layers, lit from above.
      boxShadow: {
        card: "0 1px 2px rgba(24,24,27,0.05), 0 6px 20px -4px rgba(24,24,27,0.07)",
        control: "0 0 0 1px rgba(24,24,27,0.06), 0 1px 3px rgba(24,24,27,0.10)",
        pop: "0 4px 8px -2px rgba(24,24,27,0.08), 0 16px 40px -8px rgba(24,24,27,0.18)",
      },
      borderRadius: { control: "8px", tile: "10px", panel: "14px" },
      fontFamily: {
        sans: ["var(--font-onest)", "var(--font-manrope)", "system-ui", "-apple-system", "sans-serif"],
        mono: ["JetBrains Mono", "Fira Code", "Consolas", "monospace"],
      },
    },
  },
  plugins: [],
} satisfies Config;
