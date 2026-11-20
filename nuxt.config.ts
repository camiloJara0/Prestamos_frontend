// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: [
    '@nuxt/eslint',
    '@nuxt/ui',
    '@pinia/nuxt',
    '@vite-pwa/nuxt',
    'motion-v/nuxt'
  ],
  devtools: {
    enabled: true
  },
  css: ['~/assets/css/main.css'],
  runtimeConfig: {
    public: {
      apiBase: process.env.NUXT_PUBLIC_API_BASE || 'https://loansoft-api.onrender.com/',
      // apiBase: process.env.NUXT_PUBLIC_API_BASE || 'http://127.0.0.1:8000/',
      vapidPublicKey: process.env.NUXT_PUBLIC_VAPID_PUBLIC_KEY || 'BMsJRT_-A2jWFaBPobImbiIPy_r7lgmIp0x3LCaiVpkkjgsxYJWgGIh0oy3Y-DITwsF00RRws_PSWcUl2w8GG1c'
    }
  },
  nitro: { preset: 'static' },
  ssr: false,
  app: {
    head: {
      link: [
        {
          rel: 'manifest',
          href: '/manifest.webmanifest'
        }
      ]
    }
  },
  compatibilityDate: '2025-01-15',
  typescript: { strict: true },
  eslint: {
    config: {
      stylistic: {
        commaDangle: 'never',
        braceStyle: '1tbs'
      }
    }
  },

  pwa: {
    registerType: 'autoUpdate',
    manifest: {
      name: 'LoanSoft — Gestión de Préstamos',
      short_name: 'LoanSoft',
      description: 'Sistema profesional de gestión de préstamos: clientes, cartera, pagos, moras y reportes.',
      lang: 'es',
      theme_color: '#7c3aed',
      background_color: '#f5f4f9',
      display: 'standalone',
      start_url: '/',
      scope: '/',
      icons: [
        {
          src: '/icons/pwa-192x192.png',
          sizes: '192x192',
          type: 'image/png'
        },
        {
          src: '/icons/pwa-512x512.png',
          sizes: '512x512',
          type: 'image/png'
        },
        {
          src: '/icons/pwa-maskable-512x512.png',
          sizes: '512x512',
          type: 'image/png',
          purpose: 'maskable'
        }
      ]
    },
    workbox: {
      globPatterns: ['**/*.{js,css,html,png,svg,ico,woff,woff2}'],
      globIgnores: ['**/404*', '**/200*', '**/404.html', '**/200.html'],
      navigateFallbackDenylist: [/^\/api/],
      importScripts: ['push-sw.js'],
      runtimeCaching: [
        {
          urlPattern: /^https?:\/\/loansoft-api.onrender\.com\/.*$/i,
          handler: 'NetworkFirst',
          options: {
            cacheName: 'api-cache',
            networkTimeoutSeconds: 10,
            expiration: {
              maxEntries: 100,
              maxAgeSeconds: 60 * 60 * 24 // 24h
            },
            cacheableResponse: {
              statuses: [0, 200]
            }
          }
        },
        {
          urlPattern: /_nuxt\/.*/i,
          handler: 'CacheFirst',
          options: {
            cacheName: 'nuxt-assets',
            expiration: {
              maxEntries: 200,
              maxAgeSeconds: 60 * 60 * 24 * 30 // 30 days
            }
          }
        },
        {
          urlPattern: /^https?:\/\/.*\.(?:png|jpg|jpeg|svg|gif|webp)$/i,
          handler: 'CacheFirst',
          options: {
            cacheName: 'images',
            expiration: {
              maxEntries: 200,
              maxAgeSeconds: 60 * 60 * 24 * 30
            }
          }
        }
      ]
    },
    devOptions: {
      enabled: false
    }
  }
})
