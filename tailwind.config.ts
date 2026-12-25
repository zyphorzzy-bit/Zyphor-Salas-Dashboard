import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0b0e11",
        panel: "#141a1f",
        line: "#29343c",
        cyan: "#72cbd2"
      },
      boxShadow: {
        glow: "0 0 28px rgba(114, 203, 210, 0.08)"
      }
    }
  },
  plugins: []
};

export default config;
