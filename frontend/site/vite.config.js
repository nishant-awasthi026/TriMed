import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { compression } from 'vite-plugin-compression2';

// One template for every shop. The server sends this index.html for /<shop id>,
// and the page loads that shop's files from the CDN.
export default defineConfig({
  base: '/',
  plugins: [
    react(),
    // .br and .gz copies made once at build time; the backend sends them (express-static-gzip)
    compression({ algorithms: ['gzip', 'brotliCompress'], threshold: 1024 }),
  ],
  build: {
    rolldownOptions: {
      output: {
        minify: { compress: { dropConsole: true, dropDebugger: true } },
        // tiny shared files (store object, cdn helper, ui) ride in one chunk instead of 4 round trips
        codeSplitting: {
          groups: [{ name: 'shared', test: /src[\\/](components|data[\\/]store|lib[\\/](cdn|hours|motion))/, priority: 10 }],
        },
      },
    },
  },
  server: {
    // shared/poster.js lives next to both apps
    fs: { allow: ['.', '../shared'] },
    // npm run dev, then open http://localhost:5173/<shop id> (backend running on 4000)
    proxy: { '/cdn': 'http://localhost:4000', '/api': 'http://localhost:4000' },
  },
});
