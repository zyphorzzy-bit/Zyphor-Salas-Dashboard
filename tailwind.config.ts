import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0b0e11",
        panel: "#141a1f",
        line: "#29343c",
        violet: "#a78bfa"
      },
      boxShadow: {
        glow: "0 0 28px rgba(167, 139, 250, 0.12)"
      }
    }
  },
  plugins: []
};

export default config;
