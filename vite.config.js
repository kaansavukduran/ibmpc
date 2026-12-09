import { defineConfig } from "vite";
// Served from https://<user>.github.io/ibmpc/ on GitHub Pages.
export default defineConfig({
  base: process.env.BASE_PATH || "./",
  build: { target: "es2022", chunkSizeWarningLimit: 1500 },
  optimizeDeps: { exclude: ["v86"] },
});
