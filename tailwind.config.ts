import type { Config } from "tailwindcss";

export default {
  content: {
    relative: true,
    files: [
      "./app/**/*.{ts,tsx}",
      "./components/**/*.{ts,tsx}",
      "./node_modules/streamdown/dist/*.js",
    ],
  },
} satisfies Config;
