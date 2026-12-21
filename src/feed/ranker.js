import { recommend } from './ranking.ts';
import { ALGORITHM_VERSION } from './evaluation.ts';
/** 추천 서비스에 닿지 못해 같은 알고리즘을 기기에서 계산한 결과. 평가 데이터에서 서버 결과와 구분한다. */
export const DEVICE_FALLBACK_VERSION = `${ALGORITHM_VERSION}+device-fallback`;
export const MAX_SERVER_LIMIT = 1000;
/** 기기 계산(tag-affinity-v2). 서버 미설정 · 비로그인 · 장애 때 쓴다. */
export const deviceRanker = async (input) => ({
    rows: recommend(input.items, input.stocks, input.preferences, input.history, { exclude: input.exclude, limit: input.limit, offset: input.offset, recent: input.recent }),
    algorithmVersion: DEVICE_FALLBACK_VERSION,
});
/** lattae-api POST /api/me/feed/ranking 본문. 카탈로그는 보내지 않는다(추천 서비스가 같은 catalog.json을 읽는다). */
export function rankingRequest(input) {
    return {
        preferences: input.preferences,
        history: Object.fromEntries(Object.entries(input.history).map(([id, { seenAt, watchRatio, skipped, liked, saved, updatedAt }]) => [id, { seenAt, watchRatio, skipped, liked, saved, updatedAt }])),
        options: {
            limit: Math.min(input.limit, MAX_SERVER_LIMIT), offset: input.offset, exclude: [...input.exclude],
            recent: input.recent.slice(-2).map((video) => video.id), excludeFeedIds: input.hiddenFeedIds,
        },
    };
}
/** 서버 응답을 이 기기 카탈로그 항목으로 되돌린다. 기기에 없는 영상(카탈로그 갱신 시차)은 뺀다. */
export function parseRanking(body, items) {
    if (!body || typeof body !== 'object')
        throw new Error('Invalid ranking response');
    const { algorithmVersion, items: rows } = body;
    if (typeof algorithmVersion !== 'string' || !algorithmVersion || algorithmVersion.length > 100 || !Array.isArray(rows))
        throw new Error('Invalid ranking response');
    const byId = new Map(items.map((video) => [video.id, video]));
    const seen = new Set();
    const ranked = [];
    for (const row of rows) {
        const { feedId, score, reasons, exploration } = (row ?? {});
        if (typeof feedId !== 'string' || typeof score !== 'number' || !Number.isFinite(score) || typeof exploration !== 'boolean'
            || !Array.isArray(reasons) || !reasons.every((reason) => typeof reason === 'string'))
            throw new Error('Invalid ranking item');
        const video = byId.get(feedId);
        if (!video || seen.has(feedId))
            continue;
        seen.add(feedId);
        ranked.push({ video, score, reasons: reasons, exploration });
    }
    return { rows: ranked, algorithmVersion };
}
/** 추천 서비스 순위. 실패하면 같은 입력으로 기기 계산을 돌려준다(피드는 멈추지 않는다). */
export function createServerRanker(post, onFallback = () => { }) {
    return async (input) => {
        try {
            return parseRanking(await post(rankingRequest(input)), input.items);
        }
        catch (error) {
            onFallback(error);
            return deviceRanker(input);
        }
    };
}
