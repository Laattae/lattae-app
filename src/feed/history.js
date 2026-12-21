import { updateReaction } from './ranking.ts';
export function createHistory(storage, account) {
    const key = `lattae-feed-v1:${encodeURIComponent(account)}`;
    let state = {};
    try {
        const parsed = JSON.parse(storage.getItem(key) ?? '{}');
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            for (const [id, value] of Object.entries(parsed)) {
                if (!value || typeof value !== 'object')
                    continue;
                const entry = value;
                if (!['seenAt', 'watchRatio', 'updatedAt'].every((field) => typeof entry[field] === 'number' && Number.isFinite(entry[field])))
                    continue;
                if (!['liked', 'saved', 'skipped'].every((field) => typeof entry[field] === 'boolean'))
                    continue;
                state[id] = { seenAt: Math.max(0, Number(entry.seenAt)), watchRatio: Math.max(0, Math.min(1, Number(entry.watchRatio))),
                    updatedAt: Math.max(0, Number(entry.updatedAt)), liked: entry.liked === true, saved: entry.saved === true, skipped: entry.skipped === true };
                if (entry.clocks && typeof entry.clocks === 'object') {
                    const clocks = {};
                    for (const type of ['impression', 'click', 'play', 'view', 'like', 'save']) {
                        const clock = entry.clocks[type];
                        if (clock && typeof clock.occurredAt === 'number' && Number.isFinite(clock.occurredAt) && typeof clock.sequence === 'number' && Number.isSafeInteger(clock.sequence) && typeof clock.eventId === 'string') {
                            clocks[type] = { occurredAt: clock.occurredAt, sequence: clock.sequence, eventId: clock.eventId };
                        }
                    }
                    state[id].clocks = clocks;
                }
            }
        }
    }
    catch { /* Blocked storage or malformed local history starts a fresh in-memory history. */ }
    return {
        read: () => state,
        replace(next) {
            state = next;
            try {
                storage.setItem(key, JSON.stringify(state));
            }
            catch { /* Cache only; outbox persists raw events separately. */ }
        },
        record(video, action, now = Date.now()) {
            state[video.id] = updateReaction(state[video.id], video, action, now);
            state = Object.fromEntries(Object.entries(state).sort((a, b) => b[1].updatedAt - a[1].updatedAt).slice(0, 1000));
            try {
                storage.setItem(key, JSON.stringify(state));
            }
            catch { /* Full/blocked storage: retain this session's state. */ }
            return state[video.id];
        },
    };
}
