import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

// base './' keeps every asset path relative, so the build works under
// https://<user>.github.io/<repo>/ without knowing the repository name.
/** The entry shows the onboarding and imports the app at once. A modulepreload link for the
 *  app chunk and its imports starts that download together with the entry: one round trip less. */
const preloadApp = {
  name: 'preload-app',
  enforce: 'post' as const,
  transformIndexHtml: {
    order: 'post' as const,
    handler(html: string, ctx: any) {
      const bundle = ctx.bundle;
      if (!bundle) return html;
      const app = Object.values(bundle).find((c: any) => c.type === 'chunk' && (c.moduleIds ?? Object.keys(c.modules ?? {})).some((id: string) => id.endsWith('/src/ui/app.ts'))) as any;
      if (!app) return html;
      const files = [app.fileName, ...app.imports.filter((f: string) => !html.includes(f))];
      const links = files.map((f) => `<link rel="modulepreload" crossorigin href="./${f}">`).join('\n    ');
      return html.replace('</head>', `    ${links}\n  </head>`);
    },
  },
};

export default defineConfig({
  base: './',
  plugins: [preloadApp],
  // the "module" field of @xterm/headless 6.0.0 names a file that the package does not contain
  resolve: { alias: { '@xterm/headless': fileURLToPath(new URL('./node_modules/@xterm/headless/lib-headless/xterm-headless.mjs', import.meta.url)) } },
  build: { target: 'es2022', chunkSizeWarningLimit: 1200 },
  test: { include: ['tests/**/*.test.ts'], setupFiles: ['tests/setup-engines.ts'] },
} as any);
