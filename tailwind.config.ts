import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#090b0e",
        panel: "#11151a",
        line: "#252c34",
        cyan: "#42d9e8"
      },
      boxShadow: {
        glow: "0 0 32px rgba(66, 217, 232, 0.10)"
      }
    }
  },
  plugins: []
};

export default config;