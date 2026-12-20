import { validateCatalog } from '../feed/catalog.ts'
import { loadMixedCatalog } from '../feed/youtube-catalog.ts'
import { fetchFeedVisibility } from '../feed/visibility.ts'
import { createQueryCache } from './query-cache.ts'

type Fetcher = (url: string, init?: RequestInit) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>

export function createFeedCatalogClient({ catalogUrl, apiBaseUrl, fetcher, now }: {
  catalogUrl: string; apiBaseUrl: string; fetcher: Fetcher; now?: () => number
}) {
  const cache = createQueryCache({ now, maxEntries: 4 })
  const base = apiBaseUrl.replace(/\/$/, '')
  const native = () => cache.get('native', async () => {
    const response = await fetcher(catalogUrl, { signal: AbortSignal.timeout(10_000) })
    if (!response.ok) throw new Error('뉴스를 불러오지 못했습니다.')
    return validateCatalog(await response.json())
  }, 300_000)
  return {
    getCatalog: () => cache.get('mixed', () => loadMixedCatalog(native, async () => {
      if (!base) return { items: [] }
      const response = await fetcher(`${base}/api/feed/youtube`, { signal: AbortSignal.timeout(10_000) })
      if (!response.ok) throw new Error(`YouTube catalog ${response.status}`)
      return response.json()
    }), 30_000),
    // Moderation must stay current. Only overlapping requests share this read.
    getVisibility: () => cache.get('visibility', () => fetchFeedVisibility(base,
      url => fetcher(url, { signal: AbortSignal.timeout(10_000) })), 0),
  }
}
