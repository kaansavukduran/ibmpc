import { defineConfig } from "vite";
import { resolve } from "node:path";
// Served from https://<user>.github.io/ibmpc/ on GitHub Pages.
export default defineConfig({
  base: process.env.BASE_PATH || "./",
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      input: {
        index: resolve(import.meta.dirname, "index.html"),
        ibmpc: resolve(import.meta.dirname, "ibm-pc.html"),
        device: resolve(import.meta.dirname, "device.html"),
        lab: resolve(import.meta.dirname, "lab.html"),
        terminal: resolve(import.meta.dirname, "terminal.html"),
        pctopla: resolve(import.meta.dirname, "pc-topla.html"),
        parca: resolve(import.meta.dirname, "parca.html"),
      },
    },
  },
  resolve: {alias:{"@xterm/headless":resolve(import.meta.dirname,"node_modules/@xterm/headless/lib-headless/xterm-headless.mjs")}},
  optimizeDeps: { exclude: ["v86"] },
});
