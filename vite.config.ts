import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  build: {
    // The preload helper uses `document`, which a service worker doesn't have
    modulePreload: false,
    rollupOptions: {
      input: { app: 'index.html', background: 'src/background.ts' },
      // manifest.json needs a background.js without a hash in its name
      output: { entryFileNames: '[name].js' },
    },
  },
});
