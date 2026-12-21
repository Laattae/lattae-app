/**
 * 급변 원인 설명 평가 이벤트 전송(계정별 IndexedDB 큐 → lattae-api, 서버 ACK를 받은 것만 지운다).
 * 추천 실행 큐(recommendation-events.ts)와 같은 방식이다. 로그인하지 않았으면 기기에만 쌓고 보내지 않는다.
 */
import { ref } from 'vue';
import { getAuth, onAuthStateChanged } from 'firebase/auth';
import { currentGoogleUser } from '@/lib/auth';
import { firebaseApp, firebaseConfigured } from '@/lib/firebase';
import { createEventSync, createIndexedDbQueue } from '@/feed/outbox';
import { createExplanationEvent } from '@/explain/events';
const baseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');
const disk = createIndexedDbQueue();
const channels = new Map();
const sessionId = crypto.randomUUID();
let sequence = 0, started = false;
export const explanationSyncNotice = ref('');
function activeUid() { return firebaseConfigured ? getAuth(firebaseApp()).currentUser?.uid : undefined; }
function createChannel(account, uid) {
    const scope = `explanations:${account}`;
    const memory = new Map();
    let nextAttemptAt = 0, failures = 0, storageUnavailable = false;
    const storageFailed = () => {
        storageUnavailable = true;
        explanationSyncNotice.value = '설명 평가 기록을 기기에 저장하지 못했습니다. 이 창을 닫기 전에 저장 공간을 확인해 주세요.';
    };
    const store = {
        put: (key, event) => disk.put(key, event),
        async list(key, limit = 50) {
            let persisted = [];
            try {
                persisted = await disk.list(key, limit);
                if (!memory.size)
                    storageUnavailable = false;
            }
            catch {
                storageFailed();
            }
            return [...new Map([...persisted, ...memory.values()].map(e => [e.eventId, e])).values()].slice(0, limit);
        },
        async remove(key, ids) {
            await disk.remove(key, ids);
            ids.forEach(id => memory.delete(id));
        },
    };
    async function send(events) {
        const user = await currentGoogleUser();
        if (!uid || !user || user.uid !== uid)
            throw new Error('Explanation account changed');
        const token = await user.getIdToken();
        if ((await currentGoogleUser())?.uid !== uid || activeUid() !== uid)
            throw new Error('Explanation account changed');
        const response = await fetch(`${baseUrl}/api/me/explanations/events`, {
            method: 'POST', signal: AbortSignal.timeout(10000),
            headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ events }),
        });
        if (!response.ok)
            throw new Error(`Explanation API ${response.status}`);
        const body = await response.json();
        const ids = body && typeof body === 'object' && 'acceptedEventIds' in body ? body.acceptedEventIds : undefined;
        if (!Array.isArray(ids) || !ids.every(id => typeof id === 'string'))
            throw new Error('Invalid explanation acknowledgment');
        failures = 0;
        nextAttemptAt = 0;
        if (!storageUnavailable)
            explanationSyncNotice.value = '';
        return ids;
    }
    const sync = createEventSync({ account: scope, store, batchSize: 50,
        isActive: () => !!baseUrl && !!uid && activeUid() === uid, send,
        onError: () => {
            nextAttemptAt = Date.now() + Math.min(60000, 2000 * 2 ** Math.min(failures++, 5));
            if (storageUnavailable)
                storageFailed();
            else
                explanationSyncNotice.value = '설명 평가 기록을 기기에 보관 중입니다. 연결되면 다시 전송합니다.';
        },
    });
    async function persist(event) {
        try {
            await store.put(scope, event);
            memory.delete(event.eventId);
        }
        catch {
            storageFailed();
        }
    }
    return {
        queue(event) {
            memory.set(event.eventId, event);
            void persist(event);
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
/** 지금 계정의 큐에 설명 평가 이벤트 한 건을 넣는다(로그인 전이면 이 기기에만 보관). */
export function recordExplanation(move, type, extra = {}) {
    const uid = activeUid();
    const account = uid ? `firebase:${uid}` : 'local:guest';
    channel(account, uid).queue(createExplanationEvent(move, type, sessionId, sequence++, extra));
    if (uid)
        void channel(account, uid).flush(true);
}
export function startExplanationSync() {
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
                explanationSyncNotice.value = '';
            }
            flush(true);
        });
    }
}
