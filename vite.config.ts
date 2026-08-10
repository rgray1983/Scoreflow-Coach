import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  server: {
    host: true,
    // Allow phone demos via localtunnel / Cloudflare Tunnel hostnames.
    allowedHosts: ['.loca.lt', '.trycloudflare.com']
  },
  preview: {
    host: true,
    allowedHosts: ['.loca.lt', '.trycloudflare.com']
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: [
        'icons/favicon.svg',
        'icons/apple-touch-icon.png',
        'icons/icon-192.png',
        'icons/icon-512.png',
        'icons/icon-maskable-192.png',
        'icons/icon-maskable-512.png'
      ],
      manifest: {
        name: 'ScoreFlow Coach',
        short_name: 'SF Coach',
        description:
          'Court-side volleyball coaching OS — Live Match, Rotation Studio, practice, reports, and team tools.',
        theme_color: '#101827',
        background_color: '#08090d',
        display: 'standalone',
        orientation: 'any',
        start_url: './',
        scope: './',
        categories: ['sports', 'productivity'],
        icons: [
          {
            src: 'icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: 'icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: 'icons/icon-maskable-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable'
          },
          {
            src: 'icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ]
      },
      workbox: {
        navigateFallback: 'index.html',
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webmanifest}']
      }
    })
  ]
});
