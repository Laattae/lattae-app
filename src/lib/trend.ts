/**
 * 테마 추이(lattae-alert GET /v1/market/groups/history). 오늘 5분 간격 값과 일별 등락을 검사하고 그래프 좌표로 바꾼다.
 * 체결이 없던 시각은 선을 끊는다. 0이나 앞뒤 값으로 채우지 않는다.
 */
export interface TrendPoint { at: number; avgPct: number; marketPct: number | null }
export interface TrendDay { day: string; avgPct: number; marketPct: number | null }
export interface ThemeTrend { tradingDate: string | null; intraday: TrendPoint[]; daily: TrendDay[] }

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const list = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.filter((x) => !!x && typeof x === 'object') : [])

export function parseTrend(raw: unknown): ThemeTrend {
  const x = (raw ?? {}) as Record<string, unknown>
  const market = (v: unknown) => (num(v) ? v : null)
  return {
    tradingDate: typeof x.tradingDate === 'string' ? x.tradingDate : null,
    intraday: list(x.intraday).map((p) => ({ at: Date.parse(String(p.at)), avgPct: p.avgPct, marketPct: market(p.marketPct) }))
      .filter((p): p is TrendPoint => Number.isFinite(p.at) && num(p.avgPct)).sort((a, b) => a.at - b.at),
    daily: list(x.daily).map((d) => ({ day: String(d.day), avgPct: d.avgPct, marketPct: market(d.marketPct) }))
      .filter((d): d is TrendDay => /^\d{4}-\d{2}-\d{2}$/.test(d.day) && num(d.avgPct)),
  }
}

/** 장 시간 축(09:00~15:30 KST). 그 밖의 값이 있으면 축을 넓힌다. */
export function sessionRange(day: string, points: TrendPoint[]): [number, number] {
  const open = Date.parse(`${day}T09:00:00+09:00`), close = Date.parse(`${day}T15:30:00+09:00`)
  return [Math.min(open, points[0]?.at ?? open), Math.max(close, points.at(-1)?.at ?? close)]
}

/** 0을 늘 포함하는 세로축 눈금(1 · 2 · 5 간격, 3~6개). */
export function pctTicks(values: number[]): number[] {
  const lo = Math.min(0, ...values), hi = Math.max(0, ...values)
  const span = Math.max(hi - lo, 1)
  const raw = span / 4, base = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 5, 10].map((m) => m * base).find((s) => s >= raw - 1e-9)!
  const first = Math.floor(lo / step + 1e-9), last = Math.max(Math.ceil(hi / step - 1e-9), first + 1)
  return Array.from({ length: last - first + 1 }, (_, i) => Number(((first + i) * step).toFixed(4)) + 0)
}

const GAP_MS = 16 * 60_000   // 5분 기록이 세 번 넘게 비면 이어 그리지 않는다

/** 선 하나의 SVG path. 값이 없거나 시간이 비면 끊는다. */
export function linePath(points: TrendPoint[], value: (p: TrendPoint) => number | null, x: (at: number) => number, y: (v: number) => number): string {
  let out = '', prev: number | null = null
  for (const p of points) {
    const v = value(p)
    if (v === null) { prev = null; continue }
    out += `${prev !== null && p.at - prev <= GAP_MS ? 'L' : 'M'}${x(p.at).toFixed(1)} ${y(v).toFixed(1)}`
    prev = p.at
  }
  return out
}

/** 가장 가까운 점의 번호(십자선용). 비어 있으면 -1. */
export function nearestIndex(points: TrendPoint[], at: number): number {
  let best = -1
  points.forEach((p, i) => { if (best < 0 || Math.abs(p.at - at) < Math.abs(points[best]!.at - at)) best = i })
  return best
}

export function clock(at: number): string {
  return new Intl.DateTimeFormat('ko-KR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Seoul' }).format(new Date(at))
}

/** '2026-12-21' → '12/21' */
export const shortDay = (day: string) => `${Number(day.slice(5, 7))}/${Number(day.slice(8, 10))}`
