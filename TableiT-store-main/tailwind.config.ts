import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        wood: {
          950: "#170f0a",
          900: "#241609",
          800: "#33200f",
          700: "#4a3220",
        },
        brass: {
          300: "#e7c988",
          500: "#c9974a",
          700: "#8f6a34",
        },
        paper: {
          100: "#f5eddc",
          200: "#ece0c7",
          300: "#ddccaa",
        },
        ink: {
          900: "#221708",
          700: "#4a3b26",
        },
        rust: "#a85a3a",
        olive: "#7c9169",
      },
      fontFamily: {
        display: ["var(--font-fraunces)", "serif"],
        body: ["var(--font-inter)", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
    },
  },
  plugins: [],
};
export default config;
