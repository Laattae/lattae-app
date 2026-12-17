import { createReadStream, statSync } from 'node:fs'
import { resolve } from 'node:path'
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

export function localFeedMedia() {
  const root = fileURLToPath(new URL('../../feed_outputs/output/videos/', import.meta.url))
  function install(server) {
    server.middlewares.use((request, response, next) => {
      const path = request.url?.split('?')[0] ?? ''
      if (!path.startsWith('/feed-media/')) return next()
      const name = path.slice('/feed-media/'.length)
      if (!/^feed-\d+-[a-z0-9]+\.mp4$/i.test(name)) { response.writeHead(404).end(); return }
      if (!['GET', 'HEAD'].includes(request.method ?? '')) { response.writeHead(405, { Allow: 'GET, HEAD' }).end(); return }
      const file = resolve(root, name)
      let size
      try { const info = statSync(file); if (!info.isFile()) throw new Error(); size = info.size } catch { response.writeHead(404).end(); return }
      const range = parseRange(request.headers.range, size)
      if (range === false) { response.writeHead(416, { 'Content-Range': `bytes */${size}` }).end(); return }
      const start = range?.start ?? 0, end = range?.end ?? size - 1
      response.writeHead(range ? 206 : 200, { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1,
        'X-Content-Type-Options': 'nosniff', ...(range ? { 'Content-Range': `bytes ${start}-${end}/${size}` } : {}) })
      if (request.method === 'HEAD') { response.end(); return }
      const stream = createReadStream(file, { start, end })
      stream.on('error', () => response.destroy())
      response.on('close', () => stream.destroy())
      stream.pipe(response)
    })
  }
  return { name: 'local-feed-media', configureServer: install, configurePreviewServer: install }
}
