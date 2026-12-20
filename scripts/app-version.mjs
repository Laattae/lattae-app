// 빌드마다 고유한 앱 버전. 번들에는 __APP_BUILD__로, 서버에는 /version.json으로 같은 값을 둔다.
// 마이페이지가 둘을 비교해 업데이트 버튼을 켠다. version.json은 프리캐시하지 않는다(globPatterns에 json 없음).
import { randomBytes } from 'node:crypto'

export function appVersion() {
  const build = {
    id: process.env.APP_VERSION || `${Date.now().toString(36)}-${randomBytes(3).toString('hex')}`,
    builtAt: new Date().toISOString(),
  }
  return {
    name: 'lattae-app-version',
    config: () => ({ define: { __APP_BUILD__: JSON.stringify(build) } }),
    // 개발 서버에서도 같은 값을 내준다(번들과 같으므로 항상 '최신')
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith('/version.json')) return next()
        res.setHeader('Content-Type', 'application/json')
        res.setHeader('Cache-Control', 'no-cache')
        res.end(JSON.stringify(build))
      })
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'version.json', source: `${JSON.stringify(build)}\n` })
    },
  }
}
