import type { FeedCatalog, FeedTag, FeedVideo, StockProfile } from './types.ts'

export function validateCatalog(value: unknown): FeedCatalog {
  const invalid = () => { throw new Error('피드 목록 형식이 올바르지 않습니다.') }
  const object = (item: unknown): item is Record<string, unknown> => !!item && typeof item === 'object' && !Array.isArray(item)
  const strings = (items: unknown): items is string[] => Array.isArray(items) && items.every((item) => typeof item === 'string')
  const tags = (items: unknown): items is FeedTag[] => Array.isArray(items) && items.every((tag) => object(tag) &&
    typeof tag.key === 'string' && typeof tag.label === 'string' && typeof tag.weight === 'number' && Number.isFinite(tag.weight) && tag.weight >= 0 && tag.weight <= 1)
  if (!object(value) || value.schemaVersion !== 1 || !Array.isArray(value.items) || !Array.isArray(value.stocks)) return invalid()
  const ids = new Set<string>(), articles = new Set<string>()
  for (const item of value.items) {
    if (!object(item) || !['id', 'articleId', 'title', 'summary', 'source', 'mediaPath'].every((key) => typeof item[key] === 'string') ||
      !/^feed-\d+-[a-z0-9]+\.mp4$/i.test(String(item.mediaPath)) ||
      !(item.posterPath === undefined || (typeof item.posterPath === 'string' && /^thumbnails\/feed-\d+-[a-z0-9]+\.webp$/i.test(item.posterPath))) ||
      typeof item.durationSeconds !== 'number' || !Number.isFinite(item.durationSeconds) || item.durationSeconds <= 0 ||
      !(item.publishedAt === null || typeof item.publishedAt === 'string') ||
      !(item.sourceUrl === null || (typeof item.sourceUrl === 'string' && /^https?:\/\//.test(item.sourceUrl))) ||
      !strings(item.stockCodes) || !strings(item.narrations) || !tags(item.newsTags) || !tags(item.stockTags) ||
      ids.has(String(item.id)) || articles.has(String(item.articleId))) return invalid()
    ids.add(String(item.id)); articles.add(String(item.articleId))
  }
  for (const stock of value.stocks) {
    if (!object(stock) || typeof stock.code !== 'string' || typeof stock.name !== 'string' || !strings(stock.aliases) || !strings(stock.newsTags) || !tags(stock.tags)) return invalid()
  }
  return { schemaVersion: 1, provenance: object(value.provenance) ? Object.fromEntries(Object.entries(value.provenance).filter((entry): entry is [string, string] => typeof entry[1] === 'string')) : {},
    items: value.items as FeedVideo[], stocks: value.stocks as StockProfile[],
    stats: { videos: value.items.length, newsTagged: (value.items as FeedVideo[]).filter((item) => item.newsTags.length).length, stockTagged: (value.items as FeedVideo[]).filter((item) => item.stockTags.length).length } }
}
