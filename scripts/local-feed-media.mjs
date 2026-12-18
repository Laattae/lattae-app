import { createReadStream, statSync } from 'node:fs'
import { extname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export function parseRange(header, size) {
  if (!header) return null
  const match = /^bytes=(\d*)-(\d*)$/.exec(header)
  if (!match || (!match[1] && !match[2])) return false
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]))
  const end = match[1] ? (match[2] ? Math.min(size - 1, Number(match[2])) : size - 1) : size - 1
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || start >= size || end < start || (!match[1] && Number(match[2]) === 0)) return false
  return { start, end }
}

const TYPES = { '.mp4': 'video/mp4', '.webp': 'image/webp', '.json': 'application/json' }

/**
 * 개발 · 미리보기 서버의 /feed-media/*. 운영과 같은 주소 구조를 로컬 파일로 흉내 낸다.
 *   /feed-media/feed-*.mp4             → ../feed_outputs/output/videos/
 *   /feed-media/thumbnails/feed-*.webp → public/feed/thumbnails/ (npm run feed:thumbnails)
 *   /feed-media/catalog.json           → public/feed/catalog.json (npm run feed:catalog)
 * 로컬에 없으면 다음 미들웨어(vite.config.ts의 프록시 → 운영 www.lattae.store)로 넘긴다.
 */
export function localFeedMedia() {
  const videos = fileURLToPath(new URL('../../feed_outputs/output/videos/', import.meta.url))
  const feed = fileURLToPath(new URL('../public/feed/', import.meta.url))
  const routes = [
    [/^\/feed-media\/(feed-\d+-[a-z0-9]+\.mp4)$/i, (name) => resolve(videos, name)],
    [/^\/feed-media\/thumbnails\/(feed-\d+-[a-z0-9]+\.webp)$/i, (name) => resolve(feed, 'thumbnails', name)],
    [/^\/feed-media\/(catalog\.json)$/, (name) => resolve(feed, name)],
  ]
  function install(server) {
    server.middlewares.use((request, response, next) => {
      const path = request.url?.split('?')[0] ?? ''
      if (!path.startsWith('/feed-media/')) return next()
      const route = routes.map(([pattern, target]) => [pattern.exec(path), target]).find(([match]) => match)
      if (!route) { response.writeHead(404).end(); return }
      if (!['GET', 'HEAD'].includes(request.method ?? '')) { response.writeHead(405, { Allow: 'GET, HEAD' }).end(); return }
      const file = route[1](route[0][1])
      let size
      try { const info = statSync(file); if (!info.isFile()) throw new Error(); size = info.size } catch { return next() }
      const range = parseRange(request.headers.range, size)
      if (range === false) { response.writeHead(416, { 'Content-Range': `bytes */${size}` }).end(); return }
      const start = range?.start ?? 0, end = range?.end ?? size - 1
      response.writeHead(range ? 206 : 200, { 'Content-Type': TYPES[extname(file).toLowerCase()], 'Accept-Ranges': 'bytes',
        'Content-Length': end - start + 1, 'X-Content-Type-Options': 'nosniff', ...(range ? { 'Content-Range': `bytes ${start}-${end}/${size}` } : {}) })
      if (request.method === 'HEAD') { response.end(); return }
      const stream = createReadStream(file, { start, end })
      stream.on('error', () => response.destroy())
      response.on('close', () => stream.destroy())
      stream.pipe(response)
    })
  }
  return { name: 'local-feed-media', configureServer: install, configurePreviewServer: install }
}
