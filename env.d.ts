/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

export {}

declare global {
  /** 빌드 시각과 고유 id(scripts/app-version.mjs). */
  const __APP_BUILD__: { id: string; builtAt: string }
}

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    frame?: boolean
  }
}
