import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#f0f7ff",
          100: "#e0efff",
          200: "#b9ddff",
          300: "#7cc4ff",
          400: "#36a9ff",
          500: "#0c8ce9",
          600: "#006fc7",
          700: "#0058a1",
          800: "#074b85",
          900: "#0F2A44",
          950: "#091b2e",
        },
        verdict: {
          greenlight: "#059669",
          go: "#0284c7",
          fix: "#d97706",
          kill: "#dc2626",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
    },
  },
  plugins: [],
};
export default config;
