export function createGridCache({ now = Date.now, staleMs = 5 * 60_000 } = {}) {
    let snapshot = null;
    return {
        save(epoch, value, count) {
            snapshot = { epoch, savedAt: now(), value, count, scrollTop: 0 };
        },
        /** 떠날 때 위치만 갱신한다(받은 시각은 그대로). */
        remember(epoch, count, scrollTop) {
            if (snapshot && snapshot.epoch === epoch)
                snapshot = { ...snapshot, count, scrollTop };
        },
        read(epoch) {
            if (!snapshot || snapshot.epoch !== epoch)
                return null;
            return { snapshot, stale: now() - snapshot.savedAt >= staleMs };
        },
        clear() { snapshot = null; },
    };
}
