import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import { VitePWA } from 'vite-plugin-pwa'
import { localFeedMedia } from './scripts/local-feed-media.mjs'
import { appVersion } from './scripts/app-version.mjs'

const feedMediaProxy = { target: process.env.FEED_MEDIA_ORIGIN || 'https://www.lattae.store', changeOrigin: true }

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    localFeedMedia(),
    appVersion(),
    vue(),
    vueDevTools(),
    VitePWA({
      // FCM 푸시를 같은 서비스 워커에서 받기 위해 직접 작성한 src/sw.ts를 쓴다.
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'lattae-icon-192.png', 'lattae-icon-512.png', 'lattae-icon-1024.png'],
      manifest: {
        name: 'Lattae',
        short_name: 'Lattae',
        description: 'Your portfolio, explained.',
        theme_color: '#F7EBDA',
        background_color: '#F7EBDA',
        display: 'standalone',
        scope: '/',
        start_url: '/',
        id: '/',
        lang: 'ko',
        icons: [
          {
            src: '/lattae-icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/lattae-icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/lattae-icon-1024.png',
            sizes: '1024x1024',
            type: 'image/png',
            purpose: 'any',
          },
        ],
      },
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,webmanifest}'],
        globIgnores: [
          '**/roast-loader-transparent.png',
          '**/roast-loader-transparent-ondark.png',
          '**/roast-loader-transparent-notext.png',
          '**/roast-loader-transparent-ondark-notext.png',
        ],
      },
    }),
  ],
  resolve: {
    // Source TypeScript must win over checked-in JavaScript compilation copies.
    extensions: ['.mjs', '.mts', '.ts', '.tsx', '.js', '.jsx', '.json'],
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  // 피드 목록 · 썸네일 · 영상의 로컬 사본이 없으면 운영 서버에서 받아 온다(local-feed-media가 먼저 로컬 파일을 찾는다)
  server: { proxy: { '/feed-media': feedMediaProxy } },
  preview: { proxy: { '/feed-media': feedMediaProxy } },
})
