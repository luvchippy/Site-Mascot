import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Admin console build. Output goes straight into `public/app`, which Wrangler
// serves as static assets next to the Worker - no second deploy target.
export default defineConfig({
  root: 'admin',
  base: '/app/',
  publicDir: false,
  plugins: [react()],
  build: {
    outDir: '../public/app',
    emptyOutDir: true,
    sourcemap: false,
    target: 'es2022',
  },
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://127.0.0.1:8787',
      '/v1': 'http://127.0.0.1:8787',
      '/e': 'http://127.0.0.1:8787',
      '/preview': 'http://127.0.0.1:8787',
    },
  },
});