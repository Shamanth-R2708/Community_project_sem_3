import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath } from 'node:url';

const server = `http://localhost:${process.env.PORT || 4000}`;
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  server: { port: 5173, proxy: { '/api': { target: server, ws: true }, '/sim/': { target: server, ws: true } } },
  build: { target: 'es2022', chunkSizeWarningLimit: 900, outDir: process.env.WEB_DIST || 'dist', emptyOutDir: true },
  plugins: [
    react(),
    tailwind(),
    VitePWA({
      // "prompt": never reload the page under a child who is halfway through a quiz.
      registerType: 'prompt',
      injectRegister: false,
      manifest: {
        id: '/', name: 'ಪುಸ್ತಕ Pustaka', short_name: 'ಪುಸ್ತಕ', lang: 'kn', start_url: '/', display: 'standalone',
        description: 'A school library for Classes 1 to 10 that works without internet',
        background_color: '#f3f6fb', theme_color: '#1b2a5b',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-mask.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,woff2}', 'icon-192.png'],
        // The PDF reader is large, so it is kept only when a PDF is. The guided
        // simulation always needs the server.
        globIgnores: ['**/pdf*', '**/simulation*', 'takeover.js'],
        importScripts: ['/takeover.js'],
        clientsClaim: true,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//, /^\/sim\//],
        runtimeCaching: [{
          urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/assets/'),
          handler: 'CacheFirst', options: { cacheName: 'extra-screens-2', expiration: { maxEntries: 40 } },
        }],
      },
    }),
  ],
});
