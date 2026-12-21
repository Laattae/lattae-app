/**
 * 종목 마스터(lattae-api /api/stocks, 원천은 StocksTag · ADR 0028). 공개 API라 로그인 토큰이 필요 없다.
 * API 주소(VITE_API_BASE_URL)가 없으면 enabled = false이고, 검색 결과는 비어 있다.
 */
import type { Stock } from '@/types'
import { createQueryCache } from './query-cache.ts'
import { stockDisplayName } from '../lib/stock-name.ts'

export interface MasterStock {
  code: string
  name: string
  market: string
  index: string | null
  /** lattae-alert가 실시간으로 감시하는 종목(급변 알림을 받을 수 있다) */
  alertMonitored: boolean
  aliases: string[]
  /** 사업 태그 수. 0이면 태그를 아직 만들지 않은 종목 */
  businessTags: number
}

type Fetch = (input: string) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>

export function toStock(stock: MasterStock): Stock {
  return { code: stock.code, name: stockDisplayName(stock.code, stock.name), aliases: stock.aliases, keywords: [], sector: stock.market, alertMonitored: stock.alertMonitored }
}

export function createStockClient(baseUrl: string | undefined, fetcher: Fetch) {
  const base = (baseUrl ?? '').replace(/\/$/, '')
  const cache = createQueryCache()
  async function get(path: string): Promise<MasterStock[]> {
    return cache.get(path, async () => {
      const res = await fetcher(`${base}/api/stocks${path}`)
      if (!res.ok) throw new Error(`stocks ${res.status}`)
      return (await res.json()) as MasterStock[]
    }, 300_000)
  }
  return {
    enabled: Boolean(base),
    /** 이름 · 종목코드 · 별칭 검색. 빈 검색어는 요청하지 않는다. */
    async search(query: string, limit = 20): Promise<Stock[]> {
      const q = query.trim()
      if (!base || !q) return []
      return (await get(`?q=${encodeURIComponent(q)}&limit=${limit}`)).map(toStock)
    },
    /** 코드로 여러 종목(포트폴리오 표시). 마스터에 없는 코드는 빠진다. */
    async byCodes(codes: string[]): Promise<Stock[]> {
      const wanted = [...new Set(codes)].filter(Boolean).sort()
      if (!base || !wanted.length) return []
      return (await get(`?codes=${wanted.map(encodeURIComponent).join(',')}`)).map(toStock)
    },
  }
}

export const stockClient = createStockClient(import.meta.env?.VITE_API_BASE_URL, (url) => fetch(url))
