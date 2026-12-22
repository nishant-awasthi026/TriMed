import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { compression } from 'vite-plugin-compression2';
import icons from './src/icons.js';

// The landing page ships no JavaScript except src/phones.js (the phone carousel). <i data-icon="check" class="..."></i>
// in index.html becomes an inline SVG at build time.
const inlineIcons = {
  name: 'inline-icons',
  transformIndexHtml(html) {
    return html.replace(/<i data-icon="([a-z0-9_]+)"(?: class="([^"]*)")?><\/i>/g, (tag, name, cls = '') => {
      if (!icons[name]) throw new Error(`Icon "${name}" is not in src/icons.js (add it to scripts/icons.mjs)`);
      return `<svg viewBox="0 -960 960 960" fill="currentColor" aria-hidden="true" class="w-[1em] h-[1em] shrink-0 ${cls}"><path d="${icons[name]}"/></svg>`;
    });
  },
};

// Dev server: every /admin/... address opens the dashboard app, like the backend does
const adminFallback = {
  name: 'admin-fallback',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      const url = req.url.split('?')[0];
      if (/^\/admin(\/[^.]*)?$/.test(url)) req.url = '/admin/index.html';
      if (url === '/insight') req.url = '/insight/index.html';
      next();
    });
  },
};

export default defineConfig({
  base: '/',
  plugins: [
    react(),
    inlineIcons,
    adminFallback,
    // .br and .gz copies made once at build time; the backend sends them (express-static-gzip)
    compression({ algorithms: ['gzip', 'brotliCompress'], threshold: 1024 }),
  ],
  build: {
    // /assets is the shop website's folder on the same server, so this app uses /static
    assetsDir: 'static',
    rolldownOptions: {
      input: {
        landing: resolve(import.meta.dirname, 'index.html'),
        admin: resolve(import.meta.dirname, 'admin/index.html'),
        insight: resolve(import.meta.dirname, 'insight/index.html'),
      },
      output: { minify: { compress: { dropConsole: true, dropDebugger: true } } },
    },
  },
  server: {
    // shared/poster.js lives next to both apps
    fs: { allow: ['.', '../shared'] },
    proxy: { '/api': 'http://localhost:4000', '/cdn': 'http://localhost:4000' },
  },
});
