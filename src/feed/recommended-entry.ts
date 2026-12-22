import { MAX_SERVER_LIMIT, type RankInput, type Ranker } from './ranker.ts'

export async function recommendedReelRoute(input: Pick<RankInput, 'items' | 'stocks' | 'preferences' | 'history' | 'hiddenFeedIds'>, rank: Ranker) {
  const hidden = new Set(input.hiddenFeedIds)
  const items = input.items.filter(video => !hidden.has(video.id))
  if (!items.length) return null
  const { rows } = await rank({ ...input, items, exclude: new Set(), recent: [], offset: 0,
    limit: Math.min(items.length, MAX_SERVER_LIMIT) })
  const eligible = new Set(items.map(video => video.id))
  // Display order includes diversity/exploration slots; compare actual scores.
  let best: typeof rows[number] | undefined
  for (const row of rows) {
    if (eligible.has(row.video.id) && Number.isFinite(row.score) && (!best || row.score > best.score)) best = row
  }
  return best ? { name: 'reels' as const, params: { reelId: best.video.id } } : null
}
