import { defineConfig } from "vitest/config";
// One test runner for the museum and the merged apps (PLAN-BIRLESIK B0.2).
export default defineConfig({
  test: { include: ["tests/**/*.test.{js,ts}", "src/apps/*/tests/**/*.test.{js,ts}"] },
});
