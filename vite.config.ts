import { defineConfig } from 'vite';

export default defineConfig({
  // Relative base so the build works from any folder or static host.
  base: './',
  build: { target: 'es2020', assetsInlineLimit: 0 },
  server: { host: true },
});
