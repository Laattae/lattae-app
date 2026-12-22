/**
 * 홈 '관심 테마 현황'. lattae-alert GET /v1/market/groups(실시간 market-state 계산값)를 검사하고,
 * 내 종목이 든 그룹 또는 내가 고른 테마를 고른다. 숫자는 서버 값만 쓰고 여기서 만들지 않는다.
 */

export interface GroupLeader { code: string; name: string; changePct: number }

export interface InvestorFlow {
  tradingDate: string
  fetchedAt: string | null
  source: 'KIWOOM_KA10059'
  unit: 'KRW_100M'
  personalNetBuy: number | null
  institutionNetBuy: number | null
  foreignNetBuy: number | null
  coveredMembers: number
  totalMembers: number
  status: 'available' | 'unavailable'
  provisional: boolean
}

export interface MarketGroup {
  /** 'sector:반도체' · 'theme:AI·데이터센터' */
  key: string
  kind: 'sector' | 'theme'
  name: string
  /** 구성 종목 수 / 그중 지금 체결이 있는 종목 수 */
  members: number
  live: number
  avgPct: number
  avg5mPct: number
  up: number
  down: number
  /** 시장(유니버스 지수) 대비 %p */
  relPct: number
  leadersUp: GroupLeader[]
  leadersDown: GroupLeader[]
  memberCodes: string[]
  /** 구성 종목 하루 등락률(장중 문서에만 있다) */
  memberMoves: Record<string, number>
  asOf: string
  investorFlow?: InvestorFlow | null
}

export interface MarketGroups { groups: MarketGroup[]; marketPct: number | null; asOf: string | null }

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const str = (v: unknown): v is string => typeof v === 'string' && v.length > 0

const kstDay = (now: number) => new Date(now + 9 * 60 * 60_000).toISOString().slice(0, 10)

export function parseInvestorFlow(value: unknown, now = Date.now()): InvestorFlow | null {
  if (!value || typeof value !== 'object') return null
  const x = value as Record<string, unknown>
  if (x.source !== 'KIWOOM_KA10059' || x.unit !== 'KRW_100M' || x.tradingDate !== kstDay(now)
    || !Number.isSafeInteger(x.coveredMembers) || !Number.isSafeInteger(x.totalMembers)
    || (x.coveredMembers as number) < 0 || (x.totalMembers as number) < 0 || (x.coveredMembers as number) > (x.totalMembers as number)
    || !['available', 'unavailable'].includes(String(x.status)) || typeof x.provisional !== 'boolean') return null
  const age = str(x.fetchedAt) ? now - Date.parse(x.fetchedAt) : Infinity
  if (x.status === 'available' && (!(x.totalMembers as number) || x.coveredMembers !== x.totalMembers
    // 개인은 장중에 집계 전이라 null일 수 있다. 기관 · 외국인은 그대로 보여 준다
    || !(x.personalNetBuy === null || num(x.personalNetBuy)) || ![x.institutionNetBuy, x.foreignNetBuy].every(num) || !Number.isFinite(age) || age < -60_000
    || kstDay(Date.parse(String(x.fetchedAt))) !== x.tradingDate || x.provisional && age > 20 * 60_000)) return null
  return { tradingDate: x.tradingDate as string, fetchedAt: str(x.fetchedAt) ? x.fetchedAt : null,
    source: 'KIWOOM_KA10059', unit: 'KRW_100M', personalNetBuy: x.status === 'available' ? x.personalNetBuy as number | null : null,
    institutionNetBuy: x.status === 'available' ? x.institutionNetBuy as number : null,
    foreignNetBuy: x.status === 'available' ? x.foreignNetBuy as number : null,
    coveredMembers: x.coveredMembers as number, totalMembers: x.totalMembers as number,
    status: x.status as InvestorFlow['status'], provisional: x.provisional }
}

export function investorFlowRows(value: InvestorFlow | null | undefined, now = Date.now()) {
  const flow = parseInvestorFlow(value, now)
  return ([['개인', 'personalNetBuy'], ['기관', 'institutionNetBuy'], ['외국인', 'foreignNetBuy']] as const).map(([label, key]) => {
    const amount = flow?.status === 'available' ? flow[key] : null
    if (flow?.status === 'available' && key === 'personalNetBuy' && amount === null) return { label, value: '마감 후 집계', direction: 'unknown' as const }
    if (amount === null || amount === undefined) return { label, value: '미확인', direction: 'unknown' as const }
    const abs = Math.abs(amount)
    const magnitude = abs > 0 && abs < .01 ? '0.01억 미만' : `${new Intl.NumberFormat('ko-KR', { minimumFractionDigits: abs > 0 && abs < .1 ? 2 : 1, maximumFractionDigits: abs > 0 && abs < .1 ? 2 : 1 }).format(abs)}억`
    return { label, value: `${amount > 0 ? '+' : amount < 0 ? '−' : ''}${magnitude}`, direction: amount > 0 ? 'up' as const : amount < 0 ? 'down' as const : 'flat' as const }
  })
}

function leaders(v: unknown): GroupLeader[] {
  if (!Array.isArray(v)) return []
  return v.filter((x): x is GroupLeader => !!x && str(x.code) && str(x.name) && num(x.changePct))
    .map(({ code, name, changePct }) => ({ code, name, changePct }))
}

/** 모양이 맞지 않는 그룹은 버린다(값을 채워 넣지 않는다). */
export function parseMarketGroups(raw: unknown, now = Date.now()): MarketGroups {
  const body = (raw ?? {}) as Record<string, unknown>
  const groups: MarketGroup[] = []
  for (const g of Array.isArray(body.groups) ? body.groups : []) {
    if (!g || typeof g !== 'object') continue
    const x = g as Record<string, unknown>
    if (!str(x.group) || (x.kind !== 'sector' && x.kind !== 'theme') || !str(x.name) || !str(x.asOf)) continue
    if (![x.members, x.live, x.avgPct, x.avg5mPct, x.up, x.down, x.relPct].every(num)) continue
    const moves: Record<string, number> = {}
    for (const [code, pct] of Object.entries((x.memberMoves ?? {}) as Record<string, unknown>)) if (num(pct)) moves[code] = pct
    const flow = parseInvestorFlow(x.investorFlow, now)
    groups.push({
      key: x.group, kind: x.kind, name: x.name, members: x.members as number, live: x.live as number,
      avgPct: x.avgPct as number, avg5mPct: x.avg5mPct as number, up: x.up as number, down: x.down as number,
      relPct: x.relPct as number, leadersUp: leaders(x.leadersUp), leadersDown: leaders(x.leadersDown),
      memberCodes: Array.isArray(x.memberCodes) ? x.memberCodes.filter(str) : [], memberMoves: moves, asOf: x.asOf,
      investorFlow: flow?.totalMembers === x.members ? flow : null,
    })
  }
  return { groups, marketPct: num(body.marketPct) ? body.marketPct : null, asOf: str(body.asOf) ? body.asOf : null }
}

/** 온보딩 관심 키워드 → 업종 · 테마 이름(피드 랭킹의 INTERESTS와 같은 대응). */
const KEYWORD_GROUPS: Record<string, string[]> = {
  바이오: ['바이오·제약', 'ADC·비만치료제'],
  플랫폼: ['인터넷·게임'],
  금융: ['금융(은행·증권·보험)'],
  철강: ['철강·비철'],
  원전: ['원전·전력기기', '원전·SMR'],
  '2차전지': ['2차전지', '2차전지 소재'],
}

const norm = (s: string) => s.normalize('NFKC').replace(/\s/g, '').toLowerCase()

/** 키워드 하나가 가리키는 그룹 키들. 그룹 이름과 같으면 그 그룹, 대응표에 있으면 대응 그룹이다. */
export function groupsForKeyword(groups: MarketGroup[], keyword: string): string[] {
  const names = new Set([keyword, ...(KEYWORD_GROUPS[keyword.trim()] ?? [])].map(norm))
  return groups.filter((g) => names.has(norm(g.name))).map((g) => g.key)
}

export interface HeldGroup { group: MarketGroup; held: { code: string; changePct: number | null }[] }

/** 내 종목이 든 그룹. 든 종목이 많은 순, 같으면 테마 먼저, 그다음 움직임이 큰 순. */
export function pickHeldGroups(groups: MarketGroup[], codes: string[]): HeldGroup[] {
  const mine = new Set(codes)
  return groups
    .map((group) => ({ group, held: group.memberCodes.filter((c) => mine.has(c))
      .map((code) => ({ code, changePct: group.memberMoves[code] ?? null })) }))
    .filter((x) => x.held.length > 0)
    .sort((a, b) => b.held.length - a.held.length || Number(b.group.kind === 'theme') - Number(a.group.kind === 'theme')
      || Math.abs(b.group.avgPct) - Math.abs(a.group.avgPct))
}

/** 고른 키워드 순서대로 그룹(중복 없이). */
export function pickSelectedGroups(groups: MarketGroup[], keywords: string[]): MarketGroup[] {
  const byKey = new Map(groups.map((g) => [g.key, g]))
  const keys = [...new Set(keywords.flatMap((k) => groupsForKeyword(groups, k)))]
  return keys.map((k) => byKey.get(k)!).filter(Boolean)
}

/** 그룹 선택을 켜고 끈 새 키워드 목록. 끌 때는 그 그룹을 가리키던 키워드를 모두 뺀다. */
export function toggleGroupKeyword(groups: MarketGroup[], keywords: string[], group: MarketGroup): string[] {
  const on = keywords.some((k) => groupsForKeyword(groups, k).includes(group.key))
  if (!on) return [...keywords, group.name]
  return keywords.filter((k) => !groupsForKeyword(groups, k).includes(group.key))
}

/** 체결 중 종목의 상승 · 보합 · 하락 수(±1% 기준은 서버가 정한다). */
export function breadth(g: MarketGroup) {
  return { up: g.up, down: g.down, flat: Math.max(0, g.live - g.up - g.down) }
}

/** 그룹 흐름 한 마디. 같은 방향 비율이 절반 이상이면 '동반', 아니면 '혼조'. */
export function trendLabel(g: MarketGroup): string {
  if (g.live === 0) return '체결 없음'
  if (g.up / g.live >= 0.5) return '동반 상승'
  if (g.down / g.live >= 0.5) return '동반 하락'
  return '혼조'
}

const TEN_MIN = 10 * 60_000

/** '12:15 기준'(장중, 10분 안) 또는 '12. 19. 15:30 마감 기준'. */
export function asOfLabel(asOf: string | null, now = Date.now()): string {
  if (!asOf) return ''
  const t = Date.parse(asOf)
  if (!Number.isFinite(t)) return ''
  const fmt = (opts: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('ko-KR', { ...opts, hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Seoul' }).format(new Date(t))
  if (now - t <= TEN_MIN) return `${fmt({})} 기준`
  return `${fmt({ month: 'numeric', day: 'numeric' })} 마지막 체결 기준`
}
