import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs'
import { basename, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export function parseCopyTable(sql, table) {
  if (!/^[a-z_]+$/.test(table)) throw new Error('Invalid table name')
  const block = sql.match(new RegExp(`^COPY public\\.${table} \\(([^\\n]+)\\) FROM stdin;\\r?\\n([\\s\\S]*?)^\\\\\\.$`, 'm'))
  if (!block) throw new Error(`Missing COPY table: ${table}`)
  const columns = block[1].split(', ')
  const escapes = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', v: '\v', '\\': '\\' }
  return block[2].trimEnd().split('\n').map((line) => {
    const fields = line.replace(/\r$/, '').split('\t')
    if (fields.length !== columns.length) throw new Error(`Malformed ${table} row`)
    return Object.fromEntries(columns.map((column, index) => [column, fields[index] === '\\N' ? null :
      fields[index].replace(/\\([0-7]{1,3}|x[0-9a-fA-F]{1,2}|.)/g, (_, char) =>
        escapes[char] ?? (/^[0-7]+$/.test(char) ? String.fromCharCode(parseInt(char, 8)) :
          char.startsWith('x') ? String.fromCharCode(parseInt(char.slice(1), 16)) : char))]))
  })
}

export function parseCsv(text) {
  const rows = [], row = []
  let field = '', quoted = false
  const input = text.replace(/^\uFEFF/, '')
  for (let index = 0; index < input.length; index++) {
    const char = input[index]
    if (char === '"') {
      if (quoted && input[index + 1] === '"') { field += '"'; index++ }
      else quoted = !quoted
    } else if (!quoted && (char === ',' || char === '\n')) {
      row.push(field.replace(/\r$/, '')); field = ''
      if (char === '\n') { rows.push([...row]); row.length = 0 }
    } else field += char
  }
  if (quoted) throw new Error('Unclosed CSV quote')
  if (field || row.length) { row.push(field.replace(/\r$/, '')); rows.push([...row]) }
  const [headers, ...values] = rows
  return values.filter((value) => value.some(Boolean)).map((value) => Object.fromEntries(headers.map((key, index) => [key, value[index] ?? ''])))
}

export function matchTerm(text, term) {
  const pattern = term.trim().split(/\s+/).map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s*')
  if (!pattern) return false
  return new RegExp(`${/^[a-z0-9]/i.test(term) ? '(?<![a-z0-9])' : ''}${pattern}${/[a-z]$/i.test(term) ? '(?![a-z])' : ''}`, 'i').test(text)
}

const GENERIC_SEEDS = new Set(['공정', '장비', '고체', '분리', '광물', '공장', '부품', '램프', '랠리', '건조', '발주', '수주', '인도', '액화', '해양', '설비', '체계', '무인', '물질', '승인', '접합', '허가', '환자', '후보', '공급', '수요', '실적', '상승', '하락'])
function newsTags(text, seeds) {
  return Object.entries(seeds).flatMap(([label, terms]) => {
    const matches = [...new Set(terms)].filter((term) => term.length >= 2 && !GENERIC_SEEDS.has(term) && matchTerm(text, term))
    // A single generic word must not manufacture a theme or a model probability.
    const distinct = matches.filter((term) => !matches.some((other) => other !== term && other.includes(term)))
    return distinct.length >= 2 ? [{ key: `news:${label}`, label, weight: Math.min(0.8, 0.4 + distinct.length * 0.1), matches: distinct }] : []
  }).sort((a, b) => b.weight - a.weight).slice(0, 3)
}

export function buildCatalog({ articles, scenes, files, seeds, stockRows, synonyms, themeRows, aliases }) {
  const available = new Set(files), stocks = new Map(), terms = new Map()
  const axes = new Set(['product', 'application', 'customer', 'raw_material', 'exposure'])
  for (const row of stockRows) {
    let stock = stocks.get(row.stock_code)
    if (!stock) { stock = { code: row.stock_code, name: row.stock_name, aliases: [], newsTags: [], tags: [] }; stocks.set(stock.code, stock) }
    if (Number(row.confidence) !== 1 || row.match_excluded.toLowerCase() === 'true' || !axes.has(row.axis) || row.value.length < 2) continue
    const key = `${row.axis}:${row.value}`
    const weight = Number((Number(row.weight) * Math.min(1, Number(row.idf) / 3)).toFixed(3))
    if (!(weight > 0)) continue
    const tag = { key, label: row.value, weight }
    stock.tags.push(tag)
    const existing = terms.get(key)
    terms.set(key, { ...tag, weight: Math.max(weight, existing?.weight ?? 0), aliases: existing?.aliases ?? [] })
  }
  for (const row of synonyms) terms.get(`${row.axis}:${row.canonical}`)?.aliases.push(row.synonym)
  for (const row of themeRows) {
    const stock = stocks.get(row.code)
    if (!stock) continue
    stock.newsTags.push(row.tag)
    stock.aliases.push(row.name, ...row.aliases.split('|').filter(Boolean))
  }
  for (const row of aliases) {
    const stock = stocks.get(row.name_or_code) ?? [...stocks.values()].find((item) => item.name === row.name_or_code || item.aliases.includes(row.name_or_code))
    stock?.aliases.push(row.alias)
  }
  for (const stock of stocks.values()) {
    stock.aliases = [...new Set(stock.aliases.filter((alias) => alias !== stock.name))]
    stock.newsTags = [...new Set([...stock.newsTags, ...newsTags(stock.tags.map((tag) => tag.label).join(' '), seeds).map((tag) => tag.label)])]
  }
  const narration = new Map()
  for (const scene of [...scenes].sort((a, b) => Number(a.scene_number) - Number(b.scene_number))) {
    if (!narration.has(scene.article_id)) narration.set(scene.article_id, [])
    narration.get(scene.article_id).push(scene.narration_ko)
  }
  const items = [], usedArticles = new Set()
  for (const article of [...articles].sort((a, b) => Number(a.id) - Number(b.id))) {
    const file = basename((article.video_path ?? '').replace(/\\/g, '/'))
    const durationSeconds = Number(article.video_duration_seconds)
    if (article.processing_status !== 'COMPLETED' || !available.has(file) || !new RegExp(`^feed-${article.id}-[a-z0-9]+\\.mp4$`, 'i').test(file) || !(durationSeconds > 0) || usedArticles.has(article.id)) continue
    usedArticles.add(article.id)
    const narrations = narration.get(article.id) ?? []
    const summary = narrations[0] ?? article.body_ko?.slice(0, 180) ?? ''
    const text = `${article.title}\n${article.body_ko?.slice(0, 1600) ?? ''}\n${narrations.join(' ')}`
    const matchedTags = [...terms.values()].filter((tag) => [tag.label, ...tag.aliases].some((term) => matchTerm(text, term))).map(({ aliases: _, ...tag }) => tag)
    const mentioned = [...stocks.values()].filter((stock) => [stock.name, ...stock.aliases].some((alias) => alias.length >= 2 && matchTerm(`${article.title} ${article.body_ko?.slice(0, 400) ?? ''}`, alias)))
    const date = article.published_at ? new Date(article.published_at.replace(' ', 'T').replace(/([+-]\d{2})$/, '$1:00')) : null
    items.push({ id: `article-${article.id}`, articleId: article.id, title: article.title, summary,
      source: article.source, sourceUrl: article.original_url ?? null,
      publishedAt: date && Number.isFinite(date.getTime()) ? date.toISOString() : null,
      mediaPath: file, posterPath: `thumbnails/${file.replace(/\.mp4$/i, '.webp')}`, durationSeconds, narrations, newsTags: newsTags(text, seeds), stockTags: matchedTags,
      stockCodes: mentioned.map((stock) => stock.code),
    })
  }
  return { schemaVersion: 1, provenance: { newsTags: 'NewsTag seed_keywords.json / keyword baseline (not LR inference)', stockTags: 'StocksTag stock_tag.csv confidence=1, match_excluded=false', articles: 'PostgreSQL COPY article/scene snapshot' },
    items, stocks: [...stocks.values()], stats: { videos: items.length, newsTagged: items.filter((item) => item.newsTags.length).length, stockTagged: items.filter((item) => item.stockTags.length).length } }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const workspace = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
  const root = resolve(workspace, 'feed_outputs')
  const sql = readFileSync(resolve(root, 'output/dump-audit-expanded.sql'), 'utf8')
  const csv = (path) => parseCsv(readFileSync(resolve(workspace, path), 'utf8'))
  const catalog = buildCatalog({ articles: parseCopyTable(sql, 'article'), scenes: parseCopyTable(sql, 'scene'),
    files: readdirSync(resolve(root, 'output/videos')), seeds: JSON.parse(readFileSync(resolve(workspace, 'NewsTag/data/processed/seed_keywords.json'), 'utf8')),
    stockRows: csv('StocksTag/data/export/stock_tag.csv'), synonyms: csv('StocksTag/data/tag_synonyms.csv'), themeRows: csv('NewsTag/data/raw/tag_map.csv'), aliases: csv('StocksTag/data/alias_manual.csv') })
  const target = resolve(workspace, 'lattae-app/public/feed/catalog.json')
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, `${JSON.stringify(catalog)}\n`)
  console.log(JSON.stringify(catalog.stats))
}
