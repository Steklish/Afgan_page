import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: './', // Относительные пути для корректной работы на GitHub Pages
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('@react-three/drei') || id.includes('@react-three/fiber')) {
            return 'r3f-vendor';
          }
          if (id.includes('three')) {
            return 'three-vendor';
          }
          if (id.includes('lucide-react')) {
            return 'icons-vendor';
          }
          if (id.includes('react-dom') || id.includes('react')) {
            return 'react-vendor';
          }
        }
      }
    }
  }
});
