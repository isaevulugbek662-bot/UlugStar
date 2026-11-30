import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  root: 'src/web',
  publicDir: '../../public',
  plugins: [react(), tailwindcss()],
  build: { outDir: '../../dist/client', emptyOutDir: true },
  // Lokal ishlab chiqishda API so'rovlari `wrangler dev` (8787) ga yo'naltiriladi
  server: { port: 5173, proxy: { '/api': 'http://127.0.0.1:8787' } },
});
