import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      strategies: 'generateSW',
      // A development service worker can cache an older app shell and make
      // the first preview load appear stale. PWA behavior is still generated
      // for production builds, where autoUpdate keeps installed apps current.
      devOptions: {
        enabled: false,
      },
      includeAssets: ['rehoboth-logo.jpg'],
      manifest: {
        name: 'Rehoboth Assembly Hymn Book — Ñwed Ikwọ Efik',
        short_name: 'Rehoboth Hymns',
        description: 'Digital Efik hymn book for Rehoboth Assembly, Great-Ilasa District — church worship, personal devotion, and choir rehearsals.',
        theme_color: '#0B3D91',
        background_color: '#F4F6F8',
        display: 'standalone',
        orientation: 'portrait-primary',
        icons: [
          {
            src: '/rehoboth-logo.jpg',
            sizes: '192x192',
            type: 'image/jpeg',
            purpose: 'any',
          },
          {
            src: '/rehoboth-logo.jpg',
            sizes: '512x512',
            type: 'image/jpeg',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2,json}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'google-fonts-stylesheets',
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-webfonts',
              cacheableResponse: {
                statuses: [0, 200],
              },
              expiration: {
                maxEntries: 30,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
            },
          },
        ],
      },
    }),
  ],
});
