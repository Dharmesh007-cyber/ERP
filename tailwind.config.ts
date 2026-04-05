import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        surface: "#f8fafc",
      },
      boxShadow: {
        panel: "0 8px 24px -16px rgba(15, 23, 42, 0.25)",
      },
    },
  },
  plugins: [],
};

export default config;
