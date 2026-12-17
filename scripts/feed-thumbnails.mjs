import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, renameSync, statSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const app = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const media = resolve(app, '../feed_outputs/output/videos')
const bundled = resolve(app, '../feed_outputs/.local/tools/ffmpeg/ffmpeg.exe')
const ffmpeg = process.env.FFMPEG_PATH || (existsSync(bundled) ? bundled : 'ffmpeg')
const catalog = JSON.parse(readFileSync(resolve(app, 'public/feed/catalog.json'), 'utf8'))
const queue = [...catalog.items]
let created = 0, skipped = 0
mkdirSync(resolve(app, 'public/feed/thumbnails'), { recursive: true })

async function worker() {
  while (queue.length) {
    const item = queue.shift()
    if (!/^feed-\d+-[a-z0-9]+\.mp4$/i.test(item.mediaPath)) throw new Error('Invalid video filename')
    const output = resolve(app, 'public/feed/thumbnails', item.mediaPath.replace(/\.mp4$/i, '.webp'))
    if (existsSync(output) && statSync(output).size > 0) { skipped++; continue }
    const temporary = output.replace(/\.webp$/, '.tmp.webp')
    await new Promise((done, fail) => {
      const process = spawn(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-ss', '1', '-threads', '1', '-i', resolve(media, item.mediaPath),
        '-frames:v', '1', '-vf', 'scale=320:-2', '-c:v', 'libwebp', '-quality', '65', '-threads', '1', '-y', temporary], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] })
      let stderr = ''
      process.stderr.on('data', (chunk) => { stderr = (stderr + chunk).slice(-2000) })
      process.on('error', fail)
      process.on('exit', (code) => code === 0 ? done() : fail(new Error(`Thumbnail ${item.id}: ${stderr}`)))
    })
    renameSync(temporary, output)
    created++
    if (created % 100 === 0) console.log(`Created ${created} thumbnails`)
  }
}

await Promise.all(Array.from({ length: 4 }, worker))
console.log(JSON.stringify({ created, skipped, total: catalog.items.length }))
