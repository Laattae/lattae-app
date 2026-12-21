import { validVideoMedia } from './media.ts';
export function validateCatalog(value) {
    const invalid = () => { throw new Error('피드 목록 형식이 올바르지 않습니다.'); };
    const object = (item) => !!item && typeof item === 'object' && !Array.isArray(item);
    const strings = (items) => Array.isArray(items) && items.every((item) => typeof item === 'string');
    const tags = (items) => Array.isArray(items) && items.every((tag) => object(tag) &&
        typeof tag.key === 'string' && typeof tag.label === 'string' && typeof tag.weight === 'number' && Number.isFinite(tag.weight) && tag.weight >= 0 && tag.weight <= 1);
    if (!object(value) || value.schemaVersion !== 1 || !Array.isArray(value.items) || !Array.isArray(value.stocks))
        return invalid();
    const ids = new Set(), articles = new Set();
    for (const item of value.items) {
        if (!object(item) || !['id', 'articleId', 'title', 'summary', 'source'].every((key) => typeof item[key] === 'string') ||
            !validVideoMedia(item) ||
            typeof item.durationSeconds !== 'number' || !Number.isFinite(item.durationSeconds) || item.durationSeconds <= 0 || item.durationSeconds > 86400 ||
            !(item.publishedAt === null || typeof item.publishedAt === 'string') ||
            !(item.sourceUrl === null || (typeof item.sourceUrl === 'string' && /^https?:\/\//.test(item.sourceUrl))) ||
            !strings(item.stockCodes) || !strings(item.narrations) || !tags(item.newsTags) || !tags(item.stockTags) ||
            ids.has(String(item.id)) || articles.has(String(item.articleId)))
            return invalid();
        ids.add(String(item.id));
        articles.add(String(item.articleId));
    }
    for (const stock of value.stocks) {
        if (!object(stock) || typeof stock.code !== 'string' || typeof stock.name !== 'string' || !strings(stock.aliases) || !strings(stock.newsTags) || !tags(stock.tags))
            return invalid();
    }
    return { schemaVersion: 1, provenance: object(value.provenance) ? Object.fromEntries(Object.entries(value.provenance).filter((entry) => typeof entry[1] === 'string')) : {},
        items: value.items, stocks: value.stocks,
        stats: { videos: value.items.length, newsTagged: value.items.filter((item) => item.newsTags.length).length, stockTagged: value.items.filter((item) => item.stockTags.length).length } };
}
