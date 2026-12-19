import { defineConfig } from 'vite';

// base './' makes the build work from any sub-path, e.g. GitHub Pages
// (https://<user>.github.io/<repo>/).
export default defineConfig({
  base: './',
  build: { chunkSizeWarningLimit: 900 }
});
