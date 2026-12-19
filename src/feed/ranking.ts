import type { FeedVideo, FeedPreferences, FeedHistory, StockProfile, RankedVideo, FeedAction, Reaction } from './types.ts'

export function updateReaction(previous: Reaction | undefined, video: FeedVideo, action: FeedAction, now = Date.now()): Reaction {
  const next = { ...(previous ?? { seenAt: 0, watchRatio: 0, skipped: false, liked: false, saved: false, updatedAt: now }) }
  next.updatedAt = now
  if (action.type === 'view') {
    const seconds = Number.isFinite(action.watchedSeconds) ? Math.max(0, action.watchedSeconds) : 0
    next.seenAt = now
    next.watchRatio = Math.max(next.watchRatio, Math.min(1, seconds / Math.max(1, video.durationSeconds)))
    next.skipped = seconds < 2 && next.watchRatio < 0.1
  } else {
    next.seenAt = now
    if (action.type === 'like') next.liked = action.on
    else if (action.type === 'save') next.saved = action.on
  }
  return next
}

const DAY = 86400000
const normalize = (value: string) => value.normalize('NFKC').toLowerCase().replace(/\s/g, '')
const INTERESTS: Record<string, string> = { 바이오: '바이오·제약', 플랫폼: '인터넷·게임', 금융: '금융(은행·증권·보험)', 철강: '철강·비철', 원전: '원전·전력기기' }
const themeOf = (value: string) => normalize(INTERESTS[value] ?? value)
const age = (then: number, now: number) => Math.max(0, now - then)
const tagsOf = (video: FeedVideo) => [...video.newsTags, ...video.stockTags]

export function recommend(items: FeedVideo[], stocks: StockProfile[], preferences: FeedPreferences, history: FeedHistory, options: { now?: number; exclude?: Set<string>; limit?: number; offset?: number; recent?: FeedVideo[] } = {}): RankedVideo[] {
  const now = options.now ?? Date.now()
  const selectedThemes = new Set(preferences.keywords.map(themeOf))
  const holdings = new Map(preferences.holdings.map((holding) => [holding.code, Math.max(0.2, Math.min(1, holding.weight / 100))]))
  const business = new Map<string, number>(), heldThemes = new Set<string>(), behavior = new Map<string, number>()
  for (const stock of stocks) {
    const holding = holdings.get(stock.code)
    if (holding === undefined) continue
    for (const tag of stock.tags) business.set(tag.key, Math.max(business.get(tag.key) ?? 0, tag.weight * (0.5 + holding * 0.5)))
    for (const theme of stock.newsTags) heldThemes.add(themeOf(theme))
  }
  for (const video of items) {
    const reaction = history[video.id]
    if (!reaction) continue
    const strength = ((reaction.liked ? 2 : 0) + (reaction.saved ? 3 : 0) +
      (reaction.watchRatio >= 0.8 ? 1 : 0) - (reaction.skipped ? 1.5 : 0)) * Math.exp(-age(reaction.updatedAt, now) / (14 * DAY))
    for (const tag of tagsOf(video)) behavior.set(tag.key, (behavior.get(tag.key) ?? 0) + strength * tag.weight)
  }
  const seen = new Set<string>()
  const pool: Array<RankedVideo & { relevance: number }> = []
  for (const video of items) {
    if (seen.has(video.articleId) || options.exclude?.has(video.id) || options.exclude?.has(video.articleId)) continue
    seen.add(video.articleId)
    const reasons: string[] = []
    const direct = video.stockCodes.some((code) => holdings.has(code)) ? 6 : 0
    if (direct) reasons.push('보유 종목 관련 뉴스')
    const indirectMatches = video.stockTags.map((tag) => ({ tag, score: tag.weight * (business.get(tag.key) ?? 0) })).filter((match) => match.score > 0).sort((a, b) => b.score - a.score)
    const indirect = Math.min(1, indirectMatches.slice(0, 3).reduce((sum, match) => sum + match.score, 0)) * 4
    if (indirectMatches[0]) reasons.push(`보유 종목의 ${indirectMatches[0].tag.label} 관련 뉴스`)
    const interest = Math.min(1, video.newsTags.filter((tag) => selectedThemes.has(themeOf(tag.label))).reduce((sum, tag) => sum + tag.weight, 0)) * 3
    if (interest) reasons.push('관심 주제 관련 뉴스')
    const heldTheme = video.newsTags.some((tag) => heldThemes.has(themeOf(tag.label))) ? 0.8 : 0
    const learned = Math.max(-4, Math.min(4, tagsOf(video).reduce((sum, tag) => sum + (behavior.get(tag.key) ?? 0) * tag.weight, 0)))
    if (learned > 0.1) reasons.push('최근 관심을 보인 주제')
    const published = Date.parse(video.publishedAt ?? '')
    const freshness = Number.isFinite(published) ? Math.exp(-age(published, now) / (7 * DAY)) : 0
    const reaction = history[video.id]
    const exposure = reaction?.seenAt ? 5 * Math.exp(-age(reaction.seenAt, now) / (7 * DAY)) : 0
    const relevance = direct + indirect + interest + heldTheme + learned
    pool.push({ video, score: relevance + freshness - exposure, relevance, reasons, exploration: false })
  }
  const result: RankedVideo[] = []
  const recent = [...(options.recent ?? [])].slice(-2)
  const requestedLimit = options.limit ?? 12
  const limit = Number.isFinite(requestedLimit) ? Math.min(pool.length, Math.max(0, Math.floor(requestedLimit))) : 12
  while (pool.length && result.length < limit) {
    const exploration = ((options.offset ?? 0) + result.length + 1) % 5 === 0
    const penalty = (video: FeedVideo) => recent.reduce((sum, previous) => sum +
      (video.stockCodes.some((code) => previous.stockCodes.includes(code)) ? 1.5 : 0) +
      (video.newsTags.some((tag) => previous.newsTags.some((other) => other.key === tag.key)) ? 1 : 0), 0)
    pool.sort((a, b) => {
      // Prefer genuinely different, unseen topics in the exploration slot.
      const value = (row: typeof a) => row.score - penalty(row.video) - (exploration ? Math.max(0, row.relevance) * 1.2 : 0)
      return value(b) - value(a) || a.video.id.localeCompare(b.video.id)
    })
    const next = pool.shift()!
    result.push({ video: next.video, score: next.score, reasons: exploration ? ['새로운 주제 둘러보기'] : next.reasons.length ? next.reasons : ['새로운 뉴스'], exploration })
    recent.push(next.video)
    if (recent.length > 2) recent.shift()
  }
  return result
}
