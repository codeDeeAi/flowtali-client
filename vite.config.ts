import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import VueI18nPlugin from '@intlify/unplugin-vue-i18n/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
    tailwindcss(),
    VueI18nPlugin({
      include: [fileURLToPath(new URL('./src/i18n/locales/**', import.meta.url))],
      // Some doc/legal strings intentionally contain inline HTML (rendered via
      // v-html). Allow it in messages instead of erroring on detection.
      strictMessage: false,
      escapeHtml: false,
    }),
    VitePWA({
      registerType: 'prompt',
      // Hosts know .json; some serve .webmanifest as plain text.
      manifestFilename: 'manifest.json',
      includeAssets: [
        'favicon.ico',
        'flowtali-icon.svg',
        'apple-touch-icon-180x180.png',
        'robots.txt',
        'llms.txt',
      ],

      // The glob below already caches every icon file.
      includeManifestIcons: false,

      manifest: {
        name: 'Flowtali',
        short_name: 'Flowtali',
        description: 'Professional invoices and letterheads for freelancers and small teams.',
        theme_color: '#0b3b2a',
        background_color: '#ffffff',
        display: 'standalone',
        // Same identity as before, so phones that have it installed keep it.
        id: '/',
        start_url: '/app/dashboard',
        scope: '/',
        orientation: 'portrait-primary',
        categories: ['business', 'productivity', 'finance'],
        // Raise ?v= whenever the artwork changes: installed apps keep an icon until its address does.
        icons: [
          {
            src: 'pwa-64x64.png?v=2',
            sizes: '64x64',
            type: 'image/png',
          },
          {
            src: 'pwa-192x192.png?v=2',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512x512.png?v=2',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'maskable-icon-512x512.png?v=2',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },

      workbox: {
        // Cache the SPA shell + all static assets
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webp}', 'assets/overpass*.woff2'],

        // SPA fallback — all navigations return index.html
        navigateFallback: '/index.html',

        // Never intercept API calls or auth redirects
        navigateFallbackDenylist: [/^\/api\//, /^\/sanctum\//],

        runtimeCaching: [
          // Document typefaces: kept once a design has used them, not downloaded up front
          {
            urlPattern: /\/assets\/.*\.woff2?$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'document-fonts',
              expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [200] },
            },
          },
          // Iconify CDN — cache icons aggressively
          {
            urlPattern: /^https:\/\/api\.iconify\.design\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'iconify-icons',
              expiration: { maxEntries: 500, maxAgeSeconds: 60 * 60 * 24 * 60 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          // Google Fonts — cache font files
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-webfonts',
              expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          // Google Fonts stylesheets — stale-while-revalidate
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'google-fonts-stylesheets',
            },
          },
        ],
      },
    }),
  ],

  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
