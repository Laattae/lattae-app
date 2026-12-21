import { createQueryCache } from './query-cache.ts';
import { stockDisplayName } from '../lib/stock-name.ts';
export function toStock(stock) {
    return { code: stock.code, name: stockDisplayName(stock.code, stock.name), aliases: stock.aliases, keywords: [], sector: stock.market, alertMonitored: stock.alertMonitored };
}
export function createStockClient(baseUrl, fetcher) {
    const base = (baseUrl ?? '').replace(/\/$/, '');
    const cache = createQueryCache();
    async function get(path) {
        return cache.get(path, async () => {
            const res = await fetcher(`${base}/api/stocks${path}`);
            if (!res.ok)
                throw new Error(`stocks ${res.status}`);
            return (await res.json());
        }, 300_000);
    }
    return {
        enabled: Boolean(base),
        /** 이름 · 종목코드 · 별칭 검색. 빈 검색어는 요청하지 않는다. */
        async search(query, limit = 20) {
            const q = query.trim();
            if (!base || !q)
                return [];
            return (await get(`?q=${encodeURIComponent(q)}&limit=${limit}`)).map(toStock);
        },
        /** 코드로 여러 종목(포트폴리오 표시). 마스터에 없는 코드는 빠진다. */
        async byCodes(codes) {
            const wanted = [...new Set(codes)].filter(Boolean).sort();
            if (!base || !wanted.length)
                return [];
            return (await get(`?codes=${wanted.map(encodeURIComponent).join(',')}`)).map(toStock);
        },
    };
}
export const stockClient = createStockClient(import.meta.env?.VITE_API_BASE_URL, (url) => fetch(url));
