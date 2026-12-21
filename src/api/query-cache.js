/** Memory only: coalesce reads, bound their lifetime and never retain failed responses. */
export function createQueryCache({ now = Date.now, maxEntries = 128 } = {}) {
    const entries = new Map();
    return {
        clear() { entries.clear(); },
        async get(key, load, ttlMs) {
            const existing = entries.get(key);
            if (existing?.pending)
                return structuredClone(await existing.pending);
            if (existing && 'value' in existing && existing.expiresAt > now())
                return structuredClone(existing.value);
            const entry = { expiresAt: 0 };
            entries.delete(key);
            entries.set(key, entry);
            while (entries.size > maxEntries)
                entries.delete(entries.keys().next().value);
            entry.pending = Promise.resolve().then(load).then(value => {
                // An invalidated in-flight read must never overwrite a newer response.
                if (entries.get(key) === entry) {
                    if (ttlMs <= 0)
                        entries.delete(key);
                    else {
                        entry.value = structuredClone(value);
                        entry.expiresAt = now() + ttlMs;
                        entry.pending = undefined;
                    }
                }
                return value;
            }).catch(error => {
                if (entries.get(key) === entry)
                    entries.delete(key);
                throw error;
            });
            return structuredClone(await entry.pending);
        },
    };
}
