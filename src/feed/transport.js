export function createFeedTransport(uid, deps) {
    async function request(path, init = {}) {
        const user = await deps.getUser();
        if (!user || user.uid !== uid)
            throw new Error('Feed account changed');
        const token = await user.getIdToken();
        if ((await deps.getUser())?.uid !== uid)
            throw new Error('Feed account changed');
        const response = await deps.fetch(`${deps.baseUrl}${path}`, { ...init, signal: AbortSignal.timeout(10000), headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } });
        if (!response.ok)
            throw new Error(`Feed API ${response.status}`);
        return response;
    }
    return {
        async send(events) {
            const response = await request('/api/me/feed/events', { method: 'POST', body: JSON.stringify({ events }) });
            const body = await response.json();
            const ids = body && typeof body === 'object' && 'acceptedEventIds' in body ? body.acceptedEventIds : undefined;
            if (!Array.isArray(ids) || !ids.every(id => typeof id === 'string'))
                throw new Error('Invalid feed acknowledgment');
            return ids;
        },
        async history() {
            const body = await (await request('/api/me/feed/history')).json();
            if (!body || typeof body !== 'object' || Array.isArray(body))
                throw new Error('Invalid feed history');
            for (const value of Object.values(body)) {
                if (!value || typeof value !== 'object')
                    throw new Error('Invalid feed reaction');
                const r = value;
                if (!['seenAt', 'updatedAt', 'watchRatio'].every(k => typeof r[k] === 'number' && Number.isFinite(r[k])) ||
                    !['liked', 'saved', 'skipped'].every(k => typeof r[k] === 'boolean'))
                    throw new Error('Invalid feed reaction');
            }
            return body;
        },
    };
}
