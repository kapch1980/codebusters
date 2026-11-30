import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' + HashRouter means the built site works on GitHub Pages
// (https://<user>.github.io/<repo>/) or any custom domain with no changes.
export default defineConfig({
  plugins: [react()],
  base: './',
});
