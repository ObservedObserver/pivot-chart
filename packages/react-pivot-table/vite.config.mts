import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  root: fileURLToPath(new URL('./example', import.meta.url)),
  base: './',
  plugins: [react()],
  server: {
    port: 1996,
  },
  build: {
    outDir: '../dist',
    emptyOutDir: true,
  },
});
