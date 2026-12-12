import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
// One test runner for the museum and the merged apps (PLAN-BIRLESIK B0.2).
export default defineConfig({
  resolve: { alias: { "@xterm/headless": fileURLToPath(new URL("./node_modules/@xterm/headless/lib-headless/xterm-headless.mjs",import.meta.url)) } },
  test: {projects:[
    {extends:true,test:{name:"museum",include:["tests/**/*.test.{js,ts}","src/apps/pctopla/tests/**/*.test.{js,ts}"],exclude:["tests/tk/**"]}},
    {extends:true,test:{name:"terminal",include:["tests/tk/**/*.test.ts","src/apps/terminal/tests/**/*.test.ts"],setupFiles:["src/apps/terminal/tests/setup-engines.ts"]}}
  ]},
});
