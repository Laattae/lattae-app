import type { FeedCatalog } from './types.ts'
import { validateCatalog } from './catalog.ts'

export async function loadMixedCatalog(native: () => FeedCatalog | Promise<FeedCatalog>, youtube: () => Promise<unknown>): Promise<FeedCatalog> {
  const [local, external] = await Promise.allSettled([Promise.resolve().then(native), Promise.resolve().then(youtube)])
  if (external.status === 'rejected') throw new Error('유튜브 영상 목록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.')
  const body = external.value
  if (!body || typeof body !== 'object' || !('items' in body) || !Array.isArray(body.items)) throw new Error('유튜브 영상 목록 형식이 올바르지 않습니다.')
  const remote = validateCatalog({ schemaVersion: 1, items: body.items, stocks: [] })
  if (remote.items.some(video => video.provider !== 'youtube')) throw new Error('유튜브 목록에 다른 영상 형식이 포함됐습니다.')
  if (local.status === 'rejected' && !remote.items.length) throw new Error('영상 목록을 불러오지 못했습니다.')
  const original = local.status === 'fulfilled' ? local.value : undefined
  const byId = new Map(original?.items.map(video => [video.id, video]))
  remote.items.forEach(video => byId.set(video.id, video))
  const merged = validateCatalog({ schemaVersion: 1, items: [...byId.values()], stocks: original?.stocks ?? [],
    provenance: { ...original?.provenance, youtube: 'lattae-api' } })
  if (!original) merged.warnings = ['라떼 영상 목록을 불러오지 못해 현재 확인된 유튜브 영상만 표시합니다.']
  return merged
}
