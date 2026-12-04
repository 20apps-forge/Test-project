import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const ADMIN_DIR = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: ADMIN_DIR,
  base: './',
  plugins: [react(), tailwindcss()],
  server: {
    port: 3001,
  },
  build: {
    outDir: path.resolve(ADMIN_DIR, 'dist'),
    emptyOutDir: true,
  },
});
