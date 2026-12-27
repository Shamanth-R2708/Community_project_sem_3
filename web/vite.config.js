import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  server: { port: 5173, proxy: { '/api': 'http://localhost:4000' } },
  build: { target: 'es2020', chunkSizeWarningLimit: 900 },
  plugins: [
    react(),
    tailwind(),
    VitePWA({
      // "prompt": never reload the page under a child who is halfway through a quiz.
      registerType: 'prompt',
      injectRegister: false,
      manifest: {
        id: '/', name: 'ಪುಸ್ತಕ Pustaka', short_name: 'ಪುಸ್ತಕ', lang: 'kn', start_url: '/', display: 'standalone',
        description: 'A free school library that works without internet',
        background_color: '#f4f6fa', theme_color: '#1b2a5b',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-mask.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,woff2}', 'icon-192.png'],
        // Students should not pay to download staff screens or the PDF reader.
        // They are kept the first time they are used instead.
        globIgnores: ['**/staff-*', '**/pdf*', '**/*latin-ext*'],
        clientsClaim: true,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [{
          urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/assets/'),
          handler: 'CacheFirst', options: { cacheName: 'extra-screens', expiration: { maxEntries: 40 } },
        }],
      },
    }),
  ],
});
