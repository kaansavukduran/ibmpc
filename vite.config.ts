import { defineConfig } from 'vite';

// base './' keeps every asset path relative, so the build works under
// https://<user>.github.io/<repo>/ without knowing the repository name.
export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 1200 },
  test: { include: ['tests/**/*.test.ts'] },
} as any);
