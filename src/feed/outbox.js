/** One database, with the account in every primary key and lookup. No tokens are stored. */
export function createIndexedDbQueue() {
    let pending;
    function open() {
        if (pending)
            return pending;
        if (typeof indexedDB === 'undefined')
            return Promise.reject(new Error('IndexedDB is unavailable'));
        pending = new Promise((resolve, reject) => {
            const request = indexedDB.open('lattae-feed-events-v1', 1);
            let blocked = false;
            request.onupgradeneeded = () => {
                const store = request.result.createObjectStore('events', { keyPath: ['account', 'eventId'] });
                store.createIndex('account', 'account');
            };
            request.onerror = () => reject(request.error ?? new Error('IndexedDB open failed'));
            request.onblocked = () => { blocked = true; reject(new Error('IndexedDB upgrade is blocked')); };
            request.onsuccess = () => {
                const db = request.result;
                if (blocked) {
                    db.close();
                    return;
                }
                db.onversionchange = () => { db.close(); pending = undefined; };
                resolve(db);
            };
        }).catch((error) => { pending = undefined; throw error; });
        return pending;
    }
    async function transact(mode, work) {
        const db = await open();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction('events', mode);
            let result;
            transaction.oncomplete = () => resolve(result);
            transaction.onabort = () => reject(transaction.error ?? new Error('IndexedDB transaction aborted'));
            transaction.onerror = () => reject(transaction.error ?? new Error('IndexedDB transaction failed'));
            try {
                work(transaction.objectStore('events'), (value) => { result = value; });
            }
            catch (error) {
                transaction.abort();
                reject(error);
            }
        });
    }
    return {
        put(account, event) {
            return transact('readwrite', (store, done) => {
                store.put({ account, eventId: event.eventId, event });
                done(undefined);
            });
        },
        list(account, limit = 50) {
            const count = Number.isFinite(limit) ? Math.max(0, Math.floor(limit)) : 50;
            if (!count)
                return Promise.resolve([]);
            return transact('readonly', (store, done) => {
                const events = [];
                const request = store.index('account').openCursor(IDBKeyRange.only(account));
                request.onsuccess = () => {
                    const cursor = request.result;
                    if (!cursor) {
                        done(events);
                        return;
                    }
                    events.push(cursor.value.event);
                    if (events.length < count)
                        cursor.continue();
                    else
                        done(events);
                };
            });
        },
        remove(account, ids) {
            return transact('readwrite', (store, done) => {
                for (const id of ids)
                    store.delete([account, id]);
                done(undefined);
            });
        },
    };
}
/** Call on a timer/online/foreground. A failed request leaves the exact original IDs pending. */
export function createEventSync({ account, store, send, isActive, onError, batchSize = 50 }) {
    if (!Number.isInteger(batchSize) || batchSize < 1 || batchSize > 50)
        throw new Error('Event batch size must be between 1 and 50');
    let running;
    async function drain() {
        try {
            for (let index = 0; index < 10 && isActive(); index++) {
                const batch = await store.list(account, batchSize);
                // Account may change while IndexedDB is reading. The sender also checks token ownership.
                if (!batch.length || !isActive())
                    return;
                const acknowledged = new Set(await send(batch));
                const accepted = batch.map((event) => event.eventId).filter((id) => acknowledged.has(id));
                if (!accepted.length)
                    return;
                // These acknowledgments refer to this account even if the user changed in flight.
                await store.remove(account, accepted);
                if (accepted.length < batch.length)
                    return;
            }
        }
        catch (error) {
            onError?.(error);
        }
    }
    return {
        flush() {
            if (!running)
                running = drain().finally(() => { running = undefined; });
            return running;
        },
    };
}
