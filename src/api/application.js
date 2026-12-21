import { DEFAULT_ALERT_PCT } from '../types.ts';
import { isLiveMoveId } from '../explain/live.ts';
import { createQueryCache } from './query-cache.ts';
import { stockDisplayName, UNKNOWN_STOCK_NAME } from '../lib/stock-name.ts';
/** 알림함 한 건 → 홈 화면 알림. 제목은 푸시와 같은 모양이다(모의 급변은 [모의]). */
export function toAlertItem(a) {
    const sign = a.changePct > 0 ? '+' : '';
    const verb = a.direction === 'up' ? '급등' : '급락';
    const name = stockDisplayName(a.code, a.name);
    return {
        id: a.moveId, moveId: a.moveId, code: a.code, name, receivedAt: a.alertedAt, updatedAt: null,
        status: a.causeStatus === 'CONFIRMED' ? 'confirmed' : 'unknown', earlierStatus: null,
        text: `${a.simulated ? '[모의] ' : ''}${name} ${verb} (${sign}${a.changePct.toFixed(1)}%)`,
    };
}
/** Missing integrations return empty collections, never invented records. */
export function createApplicationApi(deps) {
    const queries = createQueryCache({ now: deps.now });
    let account, revision = 0;
    function clearQueries() { queries.clear(); revision++; }
    function selectAccount(user) {
        const uid = user?.uid ?? null;
        if (account !== uid) {
            clearQueries();
            account = uid;
        }
    }
    async function assertOwner(user, started) {
        if ((await deps.currentUser())?.uid !== user?.uid || started !== revision) {
            if (started === revision)
                clearQueries();
            throw new Error('계정 또는 조회 데이터가 변경되었습니다. 다시 시도해 주세요.');
        }
    }
    async function read(user, key, load, ttlMs) {
        const uid = user?.uid ?? null;
        selectAccount(user);
        const started = revision;
        const value = await queries.get(JSON.stringify([uid, key]), async () => { await assertOwner(user, started); return load(); }, ttlMs);
        await assertOwner(user, started);
        return value;
    }
    const draftKey = (uid) => uid ? `lattae-portfolio:${encodeURIComponent(uid)}` : 'lattae-portfolio';
    function readDraft(key) {
        const raw = deps.storage.getItem(key);
        if (!raw)
            return null;
        try {
            const p = JSON.parse(raw);
            if (!Array.isArray(p.holdings) || !Array.isArray(p.keywords))
                return null;
            if (p.holdings.some(h => !h || typeof h.code !== 'string' || !Number.isFinite(h.weight)))
                return null;
            return { holdings: p.holdings.map(h => ({ ...h, alertPct: h.alertPct ?? DEFAULT_ALERT_PCT })),
                keywords: p.keywords.filter(k => typeof k === 'string'), notificationsEnabled: p.notificationsEnabled === true };
        }
        catch {
            return null;
        }
    }
    async function portfolioFor(user) {
        selectAccount(user);
        if (user && deps.serverEnabled)
            return read(user, 'portfolio', () => deps.fetchPortfolio(user.uid), 30_000);
        return readDraft(draftKey(user?.uid));
    }
    async function getPortfolio() { return portfolioFor(await deps.currentUser()); }
    async function inbox(owner) {
        const user = owner === undefined ? await deps.currentUser() : owner;
        selectAccount(user);
        return user && deps.serverEnabled ? read(user, 'inbox', () => deps.fetchAlerts(user.uid), 10_000) : [];
    }
    async function moveDetail(id, portfolio, user) {
        const weights = portfolio?.holdings.map(({ code, weight }) => [code, weight]) ?? [];
        return read(user, JSON.stringify(['move', id, weights]), () => deps.fetchLiveMove(id, code => portfolio?.holdings.find(h => h.code === code)?.weight ?? null), 10_000);
    }
    async function resolveNames(items, user) {
        const names = new Map();
        for (const item of items) {
            const name = stockDisplayName(item.code, item.name);
            if (!names.has(item.code) || name !== UNKNOWN_STOCK_NAME)
                names.set(item.code, name);
        }
        const codes = [...names].filter(([code, name]) => code && name === UNKNOWN_STOCK_NAME).map(([code]) => code).sort();
        if (deps.stocks.enabled && codes.length) {
            const started = revision;
            try {
                // Resolve a screen's missing names together and share the existing cache.
                const found = await read(user, JSON.stringify(['stock-names', codes]), () => deps.stocks.byCodes(codes), 300_000);
                for (const stock of found)
                    names.set(stock.code, stockDisplayName(stock.code, stock.name));
            }
            catch { /* A name service failure must not hide an otherwise available alert. */ }
            await assertOwner(user, started);
        }
        return names;
    }
    function withName(item, names) {
        return { ...item, name: names.get(item.code) ?? stockDisplayName(item.code, item.name) };
    }
    return {
        async getSession() {
            const user = await deps.currentUser();
            selectAccount(user);
            return deps.googleAuthEnabled && user ? 'google' : null;
        },
        async getAccount() {
            const user = await deps.currentUser();
            selectAccount(user);
            return user ? { name: user.displayName ?? null, email: user.email ?? null, photoUrl: user.photoURL ?? null } : null;
        },
        async getLastProvider() { return deps.storage.getItem('lattae-last-login') === 'google' ? 'google' : null; },
        async signIn(provider) {
            if (provider !== 'google' || !deps.googleAuthEnabled)
                throw new Error('지원하는 구글 로그인 설정이 필요합니다.');
            clearQueries();
            try {
                await deps.signInGoogle();
            }
            finally {
                clearQueries();
            }
            if (!(await deps.currentUser()))
                throw new Error('로그인 상태를 확인하지 못했습니다.');
            deps.storage.setItem('lattae-last-login', 'google');
        },
        async signOut() {
            clearQueries();
            deps.storage.removeItem('lattae-session');
            try {
                await deps.signOutGoogle();
            }
            finally {
                clearQueries();
            }
        },
        getPortfolio,
        async savePortfolio(portfolio) {
            const user = await deps.currentUser();
            selectAccount(user);
            clearQueries();
            try {
                if (user && deps.serverEnabled)
                    await deps.putPortfolio(portfolio, user.uid);
                else
                    deps.storage.setItem(draftKey(user?.uid), JSON.stringify(portfolio));
                if ((await deps.currentUser())?.uid !== user?.uid)
                    throw new Error('계정이 변경되었습니다.');
            }
            finally {
                clearQueries();
            }
        },
        listKeywords: () => ['반도체', '2차전지', '바이오', '플랫폼', '방산', '자동차'],
        async searchStocks(query) { return deps.stocks.enabled ? deps.stocks.search(query) : []; },
        async getStocks(codes) { return deps.stocks.enabled ? deps.stocks.byCodes(codes) : []; },
        async getAlertTargets(portfolio) {
            return { codes: [...new Set(portfolio.holdings.map(h => h.code))].sort(),
                thresholds: Object.fromEntries(portfolio.holdings.map(h => [h.code, h.alertPct ?? DEFAULT_ALERT_PCT])) };
        },
        async getMoveDetail(id) {
            if (!isLiveMoveId(id))
                return null;
            const user = await deps.currentUser();
            const move = await moveDetail(id, await portfolioFor(user), user);
            return move ? withName(move, await resolveNames([move], user)) : null;
        },
        async getHomeData() {
            const user = await deps.currentUser(), portfolio = await portfolioFor(user);
            if (!portfolio)
                return { portfolio, alerts: [], moves: [] };
            const alerts = await inbox(user);
            const details = await Promise.all([...new Set(alerts.map(a => a.moveId))].map(id => moveDetail(id, portfolio, user)));
            const moves = details.filter((m) => m !== null);
            const names = await resolveNames([...alerts, ...moves], user);
            return { portfolio, alerts: alerts.map(a => toAlertItem(withName(a, names))), moves: moves.map(m => withName(m, names)) };
        },
        // List/quote/legacy-card services do not exist yet. Real video feeds use feed.ts.
        // 급변 = 알림함에 있는 급변의 상세. 알림함은 서버가 계정별로 거른다(내 종목 · 내 기준 · 넣은 뒤).
        async getMoves(portfolio) {
            const user = await deps.currentUser(), alerts = await inbox(user);
            const ids = [...new Set(alerts.map(a => a.moveId))];
            const moves = await Promise.all(ids.map(id => moveDetail(id, portfolio, user)));
            const found = moves.filter((m) => m !== null);
            const names = await resolveNames(found, user);
            return found.map(m => withName(m, names));
        },
        async getAlerts(_portfolio) {
            const user = await deps.currentUser(), alerts = await inbox(user);
            const names = await resolveNames(alerts, user);
            return alerts.map(a => toAlertItem(withName(a, names)));
        },
        async getWatchGrid(_portfolio) { return []; },
        async searchCatalog(_query) { return []; },
        async getReels(_reelId) { return []; },
        async listExplore(_query) { return []; },
        async listExplorePage(_query, page, pageSize = 12) {
            return { items: [], page: Math.max(1, Math.floor(page)), pageSize: Math.max(1, Math.floor(pageSize)), total: 0 };
        },
        async postFeedback(_moveId, _vote) { throw new Error('설명 화면의 평가 기능을 사용해 주세요.'); },
        async postReelEvent(_event) { throw new Error('이전 카드 피드의 이벤트 저장은 지원하지 않습니다.'); },
    };
}
