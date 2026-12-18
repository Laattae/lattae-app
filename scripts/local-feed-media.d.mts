import type { Plugin } from 'vite'

export function localFeedMedia(): Plugin
export function parseRange(header: string | undefined, size: number): { start: number; end: number } | null | false
