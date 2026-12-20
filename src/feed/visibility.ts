type Fetcher = (url: string) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>

/** Fail closed when a configured operations service is unavailable. */
export async function fetchFeedVisibility(baseUrl: string, fetcher: Fetcher): Promise<Set<string>> {
  if (!baseUrl) return new Set()
  const response = await fetcher(`${baseUrl.replace(/\/$/, '')}/api/feed/visibility`)
  if (!response.ok) throw new Error(`Feed visibility ${response.status}`)
  const body: unknown = await response.json()
  const ids = body && typeof body === 'object' && 'hiddenFeedIds' in body ? body.hiddenFeedIds : undefined
  if (!Array.isArray(ids) || !ids.every(id => typeof id === 'string' && id.length > 0 && id.length <= 100)) throw new Error('Invalid feed visibility response')
  return new Set(ids)
}
