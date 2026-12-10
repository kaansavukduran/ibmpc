import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

// base './' keeps every asset path relative, so the build works under
// https://<user>.github.io/<repo>/ without knowing the repository name.
export default defineConfig({
  base: './',
  // the "module" field of @xterm/headless 6.0.0 names a file that the package does not contain
  resolve: { alias: { '@xterm/headless': fileURLToPath(new URL('./node_modules/@xterm/headless/lib-headless/xterm-headless.mjs', import.meta.url)) } },
  build: { target: 'es2022', chunkSizeWarningLimit: 1200 },
  test: { include: ['tests/**/*.test.ts'], setupFiles: ['tests/setup-engines.ts'] },
} as any);
