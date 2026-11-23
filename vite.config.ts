import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// El puerto 5174 evita chocar con otros proyectos que usan 5173.
// En desarrollo, /api se reenvía a la API local para no depender de CORS.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    strictPort: true,
    proxy: { '/api': { target: 'http://localhost:3000', changeOrigin: true } },
  },
});
