import { ref } from 'vue';
import { getAuth, onAuthStateChanged } from 'firebase/auth';
import { currentGoogleUser } from '@/lib/auth';
import { firebaseApp, firebaseConfigured } from '@/lib/firebase';
import { createHistory } from '@/feed/history';
import { createIndexedDbQueue, createEventSync } from '@/feed/outbox';
import { makeFeedEvent, restoreFeedHistory } from '@/feed/recording';
import { createFeedTransport } from '@/feed/transport';
const baseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');
const disk = createIndexedDbQueue();
const channels = new Map();
const sessionId = crypto.randomUUID();
let sequence = 0, started = false;
export const feedSyncNotice = ref('');
export const feedAccountEpoch = ref(0);
function activeUid() { return firebaseConfigured ? getAuth(firebaseApp()).currentUser?.uid : undefined; }
function createChannel(account, uid) {
    let storage;
    try {
        storage = localStorage;
    }
    catch {
        storage = { getItem: () => null, setItem: () => { } };
    }
    const cache = createHistory(storage, account);
    const memory = new Map();
    let initialized, hydrating = false;
    let nextAttemptAt = 0, failures = 0, storageUnavailable = false;
    const storageFailed = () => {
        storageUnavailable = true;
        feedSyncNotice.value = '활동 기록을 기기에 저장하지 못했습니다. 이 창을 닫기 전에 저장 공간을 확인해 주세요.';
    };
    const store = {
        put: (scope, event) => disk.put(scope, event),
        async list(scope, limit = 50) {
            let persisted = [];
            try {
                persisted = await disk.list(scope, limit);
                if (!memory.size)
                    storageUnavailable = false;
            }
            catch {
                storageFailed();
            }
            return [...new Map([...persisted, ...memory.values()].map(event => [event.eventId, event])).values()].slice(0, limit);
        },
        async remove(scope, ids) {
            // If a durable delete fails, leave memory intact and retry the same UUIDs.
            await disk.remove(scope, ids);
            ids.forEach(id => memory.delete(id));
        },
    };
    const transport = uid && baseUrl ? createFeedTransport(uid, { baseUrl, getUser: currentGoogleUser, fetch: (...args) => fetch(...args) }) : undefined;
    const sync = createEventSync({ account, store, isActive: () => !hydrating && !!transport && activeUid() === uid,
        send: async (events) => {
            const ids = await transport.send(events);
            failures = 0;
            nextAttemptAt = 0;
            if (!memory.size && !storageUnavailable)
                feedSyncNotice.value = '';
            return ids;
        },
        onError: () => {
            nextAttemptAt = Date.now() + Math.min(60000, 2000 * 2 ** Math.min(failures++, 5));
            // 기기 저장이 실패한 상태라면 그 경고를 '보관 중'으로 덮어쓰지 않는다(실제로는 보관되지 않았다).
            if (storageUnavailable)
                storageFailed();
            else
                feedSyncNotice.value = '활동 기록을 기기에 보관 중입니다. 연결되면 다시 전송합니다.';
        }, });
    async function persist(event) {
        try {
            await store.put(account, event);
            memory.delete(event.eventId);
        }
        catch {
            storageFailed();
        }
    }
    return {
        read: cache.read,
        async initialize(videos) {
            initialized ??= (async () => {
                hydrating = true;
                await sync.flush(); // Wait for any startup upload before taking a snapshot.
                // Fetch before starting this channel's sender so acknowledged pending
                // events cannot disappear between the server snapshot and its overlay.
                const before = await store.list(account, Number.MAX_SAFE_INTEGER);
                let server = cache.read();
                if (transport && activeUid() === uid) {
                    try {
                        server = await transport.history();
                    }
                    catch { /* Offline: use the cache, then overlay the persistent outbox. */ }
                }
                const after = await store.list(account, Number.MAX_SAFE_INTEGER);
                const pending = [...new Map([...before, ...after].map(event => [event.eventId, event])).values()];
                cache.replace(restoreFeedHistory(server, pending, videos));
                hydrating = false;
            })();
            await initialized;
        },
        record(video, action, source = 'player', recommendation = {}) {
            // A mounted card may outlive a cross-tab authentication change.
            if (uid ? activeUid() !== uid : !!activeUid())
                return cache.read()[video.id];
            const event = makeFeedEvent(video, action, { sessionId, sequence: ++sequence, source, ...recommendation });
            memory.set(event.eventId, event);
            // UI changes immediately; the durable write starts before any network send.
            cache.replace(restoreFeedHistory(cache.read(), [event], [video]));
            void persist(event);
            return cache.read()[video.id];
        },
        async flush(force = false) {
            if (!transport || activeUid() !== uid || (!force && Date.now() < nextAttemptAt))
                return;
            if (initialized)
                await initialized;
            await Promise.all([...memory.values()].map(persist));
            await sync.flush();
        },
    };
}
function channel(account, uid) {
    let value = channels.get(account);
    if (!value) {
        value = createChannel(account, uid);
        channels.set(account, value);
    }
    return value;
}
export async function getFeedRecorder(videos, provider) {
    const user = await currentGoogleUser();
    const value = channel(user ? `firebase:${user.uid}` : `local:${provider ?? 'guest'}`, user?.uid);
    await value.initialize(videos);
    if ((await currentGoogleUser())?.uid !== user?.uid)
        throw new Error('Feed account changed during initialization');
    return { ...value, account: user ? `firebase:${user.uid}` : `local:${provider ?? 'guest'}`, uid: user?.uid, sessionId };
}
/** Resume pending authenticated events even when the user opens another screen. */
export function startFeedEventSync() {
    if (started)
        return;
    started = true;
    const flush = (force = false) => {
        const uid = activeUid();
        if (uid)
            void channel(`firebase:${uid}`, uid).flush(force);
    };
    window.setInterval(() => flush(), 5000);
    window.addEventListener('online', () => flush(true));
    window.addEventListener('pagehide', () => flush(true));
    document.addEventListener('visibilitychange', () => flush(true));
    if (firebaseConfigured) {
        let previous = activeUid();
        onAuthStateChanged(getAuth(firebaseApp()), () => {
            const next = activeUid();
            if (next !== previous) {
                previous = next;
                feedSyncNotice.value = '';
                feedAccountEpoch.value++;
            }
            flush(true);
        });
    }
}
