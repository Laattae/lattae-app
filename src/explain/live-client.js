import { isLiveMoveId, toMoveView } from './live.ts';
export function createLiveMoveClient(baseUrl, fetcher) {
    return async (id, weightOf) => {
        if (!isLiveMoveId(id))
            return null;
        const response = await fetcher(`${baseUrl.replace(/\/$/, '')}/v1/moves/${encodeURIComponent(id)}`);
        if (response.status === 404)
            return null;
        if (!response.ok)
            throw new Error(`fetchLiveMove ${response.status}`);
        const move = await response.json();
        const source = move.source?.toLowerCase(), provenance = move.provenance?.toLowerCase();
        if (move.simulated === true || source === 'mock' || source === 'sim' || provenance === 'mock' || provenance === 'sim')
            return null;
        return toMoveView(move, weightOf(move.code));
    };
}
