import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'museum-data': [
            './src/data/met-items.json',
            './src/data/cma-items.json',
            './src/data/india-items.json',
          ],
        },
      },
    },
  },
});
