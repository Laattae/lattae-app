/** Codes remain identifiers; an unresolved name is an explicit display state. */
export const UNKNOWN_STOCK_NAME = '종목명 미확인'

export function stockDisplayName(code: string, supplied: unknown): string {
  const name = typeof supplied === 'string' ? supplied.trim() : ''
  return name && name !== code && !/^\d+$/.test(name) ? name : UNKNOWN_STOCK_NAME
}
