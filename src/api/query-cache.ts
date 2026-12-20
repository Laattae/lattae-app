interface Entry { value?: unknown; expiresAt: number; pending?: Promise<unknown> }

/** Memory only: coalesce reads, bound their lifetime and never retain failed responses. */
export function createQueryCache({ now = Date.now, maxEntries = 128 }: { now?: () => number; maxEntries?: number } = {}) {
  const entries = new Map<string, Entry>()
  return {
    clear() { entries.clear() },
    async get<T>(key: string, load: () => Promise<T>, ttlMs: number): Promise<T> {
      const existing = entries.get(key)
      if (existing?.pending) return structuredClone(await existing.pending) as T
      if (existing && 'value' in existing && existing.expiresAt > now()) return structuredClone(existing.value) as T
      const entry: Entry = { expiresAt: 0 }
      entries.delete(key)
      entries.set(key, entry)
      while (entries.size > maxEntries) entries.delete(entries.keys().next().value!)
      entry.pending = Promise.resolve().then(load).then(value => {
        // An invalidated in-flight read must never overwrite a newer response.
        if (entries.get(key) === entry) {
          if (ttlMs <= 0) entries.delete(key)
          else { entry.value = structuredClone(value); entry.expiresAt = now() + ttlMs; entry.pending = undefined }
        }
        return value
      }).catch(error => {
        if (entries.get(key) === entry) entries.delete(key)
        throw error
      })
      return structuredClone(await entry.pending) as T
    },
  }
}
