/**
 * 업종 · 테마 현황(lattae-alert GET /v1/market/groups). 시장 공통 데이터라 인증과 사용자 정보가 없다.
 * 어떤 그룹을 보일지는 앱이 고르고, 내 종목 목록은 서버로 보내지 않는다.
 */
import { createQueryCache } from './query-cache.ts'
import { parseMarketGroups, type MarketGroups } from '../lib/theme-status.ts'
import { parseTrend, type ThemeTrend } from '../lib/trend.ts'

type Fetch = (input: string) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>

export function createMarketClient(baseUrl: string, fetcher: Fetch) {
  const base = baseUrl.replace(/\/$/, '')
  const cache = createQueryCache()
  return {
    /** fresh면 캐시를 건너뛴다(당겨서 새로고침). */
    async groups(fresh = false): Promise<MarketGroups> {
      if (fresh) cache.clear()
      return cache.get('groups', async () => {
        const res = await fetcher(`${base}/v1/market/groups`)
        if (!res.ok) throw new Error(`market ${res.status}`)
        return parseMarketGroups(await res.json())
      }, 30_000)
    },
    /** 그룹 하나의 오늘 흐름과 일별 등락. */
    async history(key: string): Promise<ThemeTrend> {
      return cache.get(`history:${key}`, async () => {
        const res = await fetcher(`${base}/v1/market/groups/history?group=${encodeURIComponent(key)}`)
        if (!res.ok) throw new Error(`market history ${res.status}`)
        return parseTrend(await res.json())
      }, 60_000)
    },
  }
}

export const marketClient = createMarketClient(
  import.meta.env?.VITE_ALERT_BASE_URL ?? 'http://localhost:8000', (url) => fetch(url))
