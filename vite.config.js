import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  // The site is served from a sub-path on GitHub Pages
  // (e.g. BASE_PATH=/Globomantics/); locally it stays at the root.
  base: process.env.BASE_PATH || "/",
  plugins: [react()],
  server: {
    port: 3000,
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: "./src/setupTests.js",
  },
});
