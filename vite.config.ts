import { defineConfig } from "vite";

export default defineConfig({
  base: "/pctopla/",
  build: { outDir: "dist", target: "es2020" },
});
