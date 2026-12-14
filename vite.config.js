import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import staticRoutes from "./scripts/static-routes.js";

export default defineConfig({
  // The site is served from a sub-path on GitHub Pages
  // (e.g. BASE_PATH=/Globomantics/); locally it stays at the root.
  base: process.env.BASE_PATH || "/",
  plugins: [react(), staticRoutes()],
  server: {
    port: 3000,
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: "./src/setupTests.js",
  },
});
