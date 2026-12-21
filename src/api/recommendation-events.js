import { ref } from 'vue';
import { getAuth, onAuthStateChanged } from 'firebase/auth';
import { currentGoogleUser } from '@/lib/auth';
import { firebaseApp, firebaseConfigured } from '@/lib/firebase';
import { createEventSync, createIndexedDbQueue } from '@/feed/outbox';
const baseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');
const disk = createIndexedDbQueue();
const channels = new Map();
let started = false;
export const recommendationSyncNotice = ref('');
function activeUid() { return firebaseConfigured ? getAuth(firebaseApp()).currentUser?.uid : undefined; }
function createChannel(account, uid) {
    const scope = `recommendations:${account}`;
    const memory = new Map();
    let nextAttemptAt = 0, failures = 0, storageUnavailable = false;
    const storageFailed = () => {
        storageUnavailable = true;
        recommendationSyncNotice.value = '추천 기록을 기기에 저장하지 못했습니다. 이 창을 닫기 전에 저장 공간을 확인해 주세요.';
    };
    const store = {
        put: (key, run) => disk.put(key, run),
        async list(key, limit = 10) {
            let persisted = [];
            try {
                persisted = await disk.list(key, limit);
                if (!memory.size)
                    storageUnavailable = false;
            }
            catch {
                storageFailed();
            }
            return [...new Map([...persisted, ...memory.values()].map(run => [run.eventId, run])).values()].slice(0, limit);
        },
        async remove(key, ids) {
            await disk.remove(key, ids);
            ids.forEach(id => memory.delete(id));
        },
    };
    async function send(runs) {
        const user = await currentGoogleUser();
        if (!uid || !user || user.uid !== uid)
            throw new Error('Recommendation account changed');
        const token = await user.getIdToken();
        // Never obtain a replacement account's token for an old account's pending data.
        if ((await currentGoogleUser())?.uid !== uid || activeUid() !== uid)
            throw new Error('Recommendation account changed');
        const response = await fetch(`${baseUrl}/api/me/feed/recommendations`, {
            method: 'POST', signal: AbortSignal.timeout(10000),
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ runs }),
        });
        if (!response.ok)
            throw new Error(`Recommendation API ${response.status}`);
        const body = await response.json();
        const ids = body && typeof body === 'object' && 'acceptedEventIds' in body ? body.acceptedEventIds : undefined;
        if (!Array.isArray(ids) || !ids.every(id => typeof id === 'string'))
            throw new Error('Invalid recommendation acknowledgment');
        failures = 0;
        nextAttemptAt = 0;
        if (!storageUnavailable)
            recommendationSyncNotice.value = '';
        return ids;
    }
    const sync = createEventSync({ account: scope, store, batchSize: 10,
        isActive: () => !!baseUrl && !!uid && activeUid() === uid, send,
        onError: () => {
            nextAttemptAt = Date.now() + Math.min(60000, 2000 * 2 ** Math.min(failures++, 5));
            if (storageUnavailable)
                storageFailed();
            else
                recommendationSyncNotice.value = '추천 기록을 기기에 보관 중입니다. 연결되면 다시 전송합니다.';
        },
    });
    async function persist(run) {
        try {
            await store.put(scope, run);
            memory.delete(run.eventId);
        }
        catch {
            storageFailed();
        }
    }
    return {
        queue(run) {
            memory.set(run.eventId, run);
            void persist(run);
        },
        async flush(force = false) {
            if (!baseUrl || !uid || activeUid() !== uid || (!force && Date.now() < nextAttemptAt))
                return;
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
/** The recommendation ID is stable from capture through durable storage and every retry. */
export function queueRecommendationRun(account, uid, run) {
    // Hashing yields; discard a capture whose account changed before queue insertion.
    if (uid ? activeUid() !== uid : !!activeUid())
        return;
    channel(account, uid).queue(run);
}
export function startRecommendationSync() {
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
                recommendationSyncNotice.value = '';
            }
            flush(true);
        });
    }
}
