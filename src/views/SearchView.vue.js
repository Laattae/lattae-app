import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import { discoverFeedWithContext, getFeedContext, recordRecommendation } from '@/api/feed';
import { feedAccountEpoch } from '@/api/feed-events';
import BrewMark from '@/components/BrewMark.vue';
import Icon from '@/components/Icon.vue';
import FeedThumbnail from '@/components/FeedThumbnail.vue';
import PullIndicator from '@/components/PullIndicator.vue';
import { usePullToRefresh } from '@/lib/use-pull-refresh';
import { selectPreview } from '@/feed/preview';
import { gridCache } from '@/feed/search-grid-cache';
const PAGE_SIZE = 12;
const query = ref(''), ready = ref(false), failed = ref(false), count = ref(PAGE_SIZE);
const warnings = ref([]);
const all = shallowRef([]);
const scroller = ref(null), sentinel = ref(null);
let observer;
let generation = 0;
let frame = 0;
let motion;
let recorder;
const impressions = new Set();
const slates = new Map();
let gridContext;
// 처음 순위를 계산할 때 쓴 입력. 이후 노출 기록이 이력 캐시를 바꿔도 모든 페이지 실행에 이 값을 기록한다.
let gridRanking;
let observationGeneration = 0;
const previewId = ref(null);
const normalized = (text) => text.normalize('NFKC').toLowerCase().replace(/\s/g, '');
const matches = computed(() => all.value.filter((item) => item.search.includes(normalized(query.value))));
const sheets = computed(() => {
    const shown = matches.value.slice(0, count.value);
    return Array.from({ length: Math.ceil(shown.length / PAGE_SIZE) }, (_, index) => ({
        key: String(index), label: String(index + 1) + '페이지', first: index === 0,
        items: shown.slice(index * PAGE_SIZE, (index + 1) * PAGE_SIZE),
    }));
});
async function observe() {
    const epoch = ++observationGeneration;
    const context = gridContext, ranking = gridRanking;
    if (!context || !ranking)
        return;
    const missing = sheets.value.flatMap(sheet => sheet.items).filter(item => !slates.has(item.key));
    for (let index = 0; index < missing.length; index += PAGE_SIZE) {
        const batch = await recordRecommendation(context, missing.slice(index, index + PAGE_SIZE).map(item => item.row), 'grid', query.value ? 'search' : slates.size ? 'append' : 'initial', query.value || undefined, ranking);
        if (epoch !== observationGeneration || context !== gridContext)
            return;
        batch.forEach(row => slates.set(row.video.id, row));
    }
    schedulePreview();
    observer?.disconnect();
    if (!sentinel.value || !scroller.value || count.value >= matches.value.length)
        return;
    observer = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting))
            return;
        count.value += PAGE_SIZE;
        void nextTick(observe);
    }, { root: scroller.value, rootMargin: '160px 0px' });
    observer.observe(sentinel.value);
}
function schedulePreview() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(updatePreview);
}
function updatePreview() {
    const root = scroller.value;
    if (!root || document.hidden) {
        previewId.value = null;
        return;
    }
    const bounds = root.getBoundingClientRect();
    const header = root.querySelector('.bar')?.getBoundingClientRect();
    const tabs = root.closest('.shell')?.querySelector('.tabs')?.getBoundingClientRect();
    const viewport = { left: bounds.left, right: bounds.right, top: Math.max(bounds.top, header?.bottom ?? bounds.top), bottom: Math.min(bounds.bottom, tabs?.top ?? bounds.bottom) };
    const tiles = [...root.querySelectorAll('[data-preview-id]')].map((element) => ({ id: element.dataset.previewId, ...rect(element) }));
    for (const tile of tiles) {
        const visible = Math.max(0, Math.min(tile.bottom, viewport.bottom) - Math.max(tile.top, viewport.top)) * Math.max(0, Math.min(tile.right, viewport.right) - Math.max(tile.left, viewport.left));
        if (visible / Math.max(1, (tile.bottom - tile.top) * (tile.right - tile.left)) < 0.6 || impressions.has(tile.id))
            continue;
        const item = all.value.find(item => item.key === tile.id);
        if (item && recorder && slates.has(tile.id)) {
            impressions.add(tile.id);
            recordGrid(item.video, { type: 'impression' });
        }
    }
    previewId.value = motion?.matches ? null : selectPreview(tiles, viewport);
}
function rect(element) {
    const { top, bottom, left, right } = element.getBoundingClientRect();
    return { top, bottom, left, right };
}
function recordGrid(video, action) {
    recorder?.record(video, action, 'grid', slates.get(video.id));
}
function visibility() {
    if (document.hidden) {
        cancelAnimationFrame(frame);
        previewId.value = null;
    }
    else
        schedulePreview();
}
// 당겨서 새로고침: 피드 목록을 다시 받는다
const { distance, refreshing } = usePullToRefresh(scroller, () => load(true));
/** 캐시된 결과를 화면에 놓는다(다시 받지 않는다). */
function apply(state) {
    recorder = state.context.history;
    gridContext = state.context;
    gridRanking = state.ranking;
    warnings.value = state.warnings;
    all.value = state.items;
    slates.clear();
    state.slates.forEach((row, id) => slates.set(id, row));
}
/** quiet: 당겨서 새로고침 · 캐시가 오래됐을 때. 지금 목록을 둔 채로 다시 받는다(로딩 화면으로 바꾸지 않는다). */
async function load(quiet = false) {
    const current = ++generation, epoch = feedAccountEpoch.value;
    recorder = undefined;
    gridContext = undefined;
    gridRanking = undefined;
    previewId.value = null;
    observationGeneration++;
    if (!quiet)
        ready.value = false;
    failed.value = false;
    warnings.value = [];
    try {
        const context = await getFeedContext();
        const { rows: ranked, ranking } = await discoverFeedWithContext('', context);
        if (current !== generation)
            return;
        const catalog = context.catalog;
        warnings.value = catalog.warnings ?? [];
        recorder = context.history;
        gridContext = context;
        gridRanking = ranking;
        impressions.clear();
        slates.clear();
        all.value = ranked.map((row) => {
            const { video } = row;
            const companies = catalog.stocks.filter((stock) => video.stockCodes.includes(stock.code));
            return { key: video.id, name: video.title, video, row,
                to: '/reels/' + video.id,
                search: normalized([video.title, video.summary, ...video.newsTags.map((tag) => tag.label),
                    ...video.stockTags.map((tag) => tag.label), ...companies.flatMap((stock) => [stock.code, stock.name, ...stock.aliases])].join(' ')),
            };
        });
        gridCache.save(epoch, { context, ranking, items: all.value, warnings: warnings.value, slates }, count.value);
    }
    catch {
        if (current === generation)
            failed.value = true;
    }
    finally {
        if (current === generation) {
            ready.value = true;
            await nextTick();
            observe();
        }
    }
}
/** 들어올 때: 같은 계정으로 받아 둔 결과가 있으면 바로 보이고, 오래됐으면 보인 채로 다시 받는다. */
async function enter() {
    const cached = gridCache.read(feedAccountEpoch.value);
    if (!cached)
        return load();
    apply(cached.snapshot.value);
    count.value = cached.snapshot.count;
    ready.value = true;
    await nextTick();
    if (scroller.value)
        scroller.value.scrollTop = cached.snapshot.scrollTop;
    void observe();
    if (cached.stale)
        void load(true);
}
watch(query, async () => { previewId.value = null; count.value = PAGE_SIZE; slates.clear(); impressions.clear(); observationGeneration++; await nextTick(); scroller.value?.scrollTo({ top: 0 }); void observe(); });
watch(feedAccountEpoch, () => { void load(); });
onMounted(() => {
    motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    motion.addEventListener('change', schedulePreview);
    void enter();
    window.addEventListener('resize', schedulePreview);
    document.addEventListener('visibilitychange', visibility);
});
onBeforeUnmount(() => {
    gridCache.remember(feedAccountEpoch.value, count.value, scroller.value?.scrollTop ?? 0);
    generation++;
    observationGeneration++;
    observer?.disconnect();
    cancelAnimationFrame(frame);
    motion?.removeEventListener('change', schedulePreview);
    window.removeEventListener('resize', schedulePreview);
    document.removeEventListener('visibilitychange', visibility);
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
void {};
void {};
void {};
void {};
void {};
void {};
void {};
void {};
void {};
void {};
const __VLS_dotValueBindings = () => ({
    ready: {},
    failed: {},
    sheets: {},
    query: {},
    previewId: {},
    matches: {},
});
const __VLS_template = () => {
    const { ready, failed, sheets, query, previewId, matches } = __VLS_dotValueBindings();
    void {};
    /** @type {__VLS_StyleScopedClasses['finder']} */ ;
    /** @type {__VLS_StyleScopedClasses['finder']} */ ;
    /** @type {__VLS_StyleScopedClasses['finder']} */ ;
    /** @type {__VLS_StyleScopedClasses['skeleton']} */ ;
    /** @type {__VLS_StyleScopedClasses['bone']} */ ;
    /** @type {__VLS_StyleScopedClasses['cell']} */ ;
    /** @type {__VLS_StyleScopedClasses['cell']} */ ;
    /** @type {__VLS_StyleScopedClasses['cell']} */ ;
    /** @type {__VLS_StyleScopedClasses['view']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ onScroll: (schedulePreview) },
        ref: "scroller",
        ...{ class: "view" },
    });
    /** @type {__VLS_StyleScopedClasses['view']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.header, __VLS_intrinsics.header)({
        ...{ class: "bar" },
    });
    /** @type {__VLS_StyleScopedClasses['bar']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "finder" },
    });
    /** @type {__VLS_StyleScopedClasses['finder']} */ ;
    const __VLS_0 = Icon;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new {}({
        // @ts-ignore
        name: "search",
    }));
    const __VLS_2 = __VLS_1({
        name: "search",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "sr-only" },
    });
    /** @type {__VLS_StyleScopedClasses['sr-only']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        type: "search",
        placeholder: "뉴스, 종목, 관심 주제",
        autocomplete: "off",
    });
    (query.value);
    const __VLS_5 = PullIndicator;
    // @ts-ignore
    const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new {}({
        // @ts-ignore
        distance: (__VLS_unwrap(distance, {})[0]),
        // @ts-ignore
        refreshing: (__VLS_unwrap(refreshing, {})[0]),
    }));
    const __VLS_7 = __VLS_6({
        distance: (__VLS_unwrap(distance, {})[0]),
        refreshing: (__VLS_unwrap(refreshing, {})[0]),
    }, ...__VLS_functionalComponentArgsRest(__VLS_6));
    const __VLS_10 = __VLS_tryAsConstant((__VLS_unwrap(warnings, {})[0]));
    for (const [warning] of __VLS_vFor(__VLS_nonNull(__VLS_10))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            key: (warning),
            ...{ class: "note" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['note']} */ ;
        (warning);
        // @ts-ignore
        [query, distance, refreshing, warnings,];
    }
    if (!ready.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "grid skeleton" },
            role: "status",
            'aria-busy': "true",
            'aria-label': "뉴스를 불러오는 중",
        });
        /** @type {__VLS_StyleScopedClasses['grid']} */ ;
        /** @type {__VLS_StyleScopedClasses['skeleton']} */ ;
        const __VLS_11 = __VLS_tryAsConstant((12));
        for (const [n] of __VLS_vFor(__VLS_nonNull(__VLS_11))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                key: (n),
                ...{ class: "bone" },
                ...{ style: ({ '--i': n }) },
            });
            /** @type {__VLS_StyleScopedClasses['bone']} */ ;
            // @ts-ignore
            [ready,];
        }
    }
    else if (failed.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "empty" },
            role: "alert",
        });
        /** @type {__VLS_StyleScopedClasses['empty']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "note" },
        });
        /** @type {__VLS_StyleScopedClasses['note']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (...[$event]) => {
                    void $event;
                    if (!!(!ready.value))
                        throw 0;
                    if (!(failed.value))
                        throw 0;
                    return (load());
                    // @ts-ignore
                    [failed,];
                } },
            type: "button",
            ...{ class: "text-btn" },
        });
        /** @type {__VLS_StyleScopedClasses['text-btn']} */ ;
    }
    else if (!sheets.value.length) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "empty" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['empty']} */ ;
        const __VLS_12 = BrewMark;
        // @ts-ignore
        const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new {}({
            // @ts-ignore
            kind: "roast",
            // @ts-ignore
            size: (96),
        }));
        const __VLS_14 = __VLS_13({
            kind: "roast",
            size: (96),
        }, ...__VLS_functionalComponentArgsRest(__VLS_13));
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "note" },
        });
        /** @type {__VLS_StyleScopedClasses['note']} */ ;
        (query.value.trim() ? '검색한 뉴스가 없습니다.' : '표시할 뉴스가 없습니다.');
    }
    else {
        const __VLS_17 = __VLS_tryAsConstant((sheets.value));
        for (const [sheet] of __VLS_vFor(__VLS_nonNull(__VLS_17))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
                key: (sheet.key),
                ...{ class: "sheet" },
                'aria-label': (sheet.label),
            });
            /** @type {__VLS_StyleScopedClasses['sheet']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "grid" },
            });
            /** @type {__VLS_StyleScopedClasses['grid']} */ ;
            const __VLS_18 = __VLS_tryAsConstant((sheet.items));
            for (const [item, index] of __VLS_vFor(__VLS_nonNull(__VLS_18))) {
                let __VLS_19;
                /** @ts-ignore @type { | typeof __VLS_components.RouterLink | typeof __VLS_components.RouterLink} */
                RouterLink;
                // @ts-ignore
                const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new {}({
                    // @ts-ignore
                    ...{ 'onClick': {} },
                    // @ts-ignore
                    key: (item.key),
                    // @ts-ignore
                    ...{ class: "cell" },
                    // @ts-ignore
                    ...{ class: ({ in: sheet.first }) },
                    // @ts-ignore
                    ...{ style: (sheet.first ? { '--i': index } : undefined) },
                    // @ts-ignore
                    dataKind: "reel",
                    // @ts-ignore
                    dataPreviewId: (item.key),
                    // @ts-ignore
                    to: (item.to),
                    // @ts-ignore
                    'aria-label': (`${item.name}, 영상 보기`),
                }));
                const __VLS_21 = __VLS_20({
                    ...{ 'onClick': {} },
                    key: (item.key),
                    ...{ class: "cell" },
                    ...{ class: ({ in: sheet.first }) },
                    ...{ style: (sheet.first ? { '--i': index } : undefined) },
                    dataKind: "reel",
                    dataPreviewId: (item.key),
                    to: (item.to),
                    'aria-label': (`${item.name}, 영상 보기`),
                }, ...__VLS_functionalComponentArgsRest(__VLS_20));
                let __VLS_24;
                const __VLS_25 = {
                    /** @type {typeof __VLS_24.click} */
                    onClick: (...[$event]) => {
                        void $event;
                        if (!!(!ready.value))
                            throw 0;
                        if (!!(failed.value))
                            throw 0;
                        if (!!(!sheets.value.length))
                            throw 0;
                        return (recordGrid(item.video, { type: 'click' }));
                        // @ts-ignore
                        [sheets, sheets, query,];
                    },
                };
                void __VLS_25;
                /** @type {__VLS_StyleScopedClasses['cell']} */ ;
                /** @type {__VLS_StyleScopedClasses['in']} */ ;
                var __VLS_22;
                var __VLS_23;
                const { default: __VLS_26 } = __VLS_nonNull(__VLS_22.slots);
                const __VLS_27 = FeedThumbnail;
                // @ts-ignore
                const __VLS_28 = __VLS_asFunctionalComponent1(__VLS_27, new {}({
                    // @ts-ignore
                    video: (item.video),
                    // @ts-ignore
                    active: (previewId.value === item.key),
                }));
                const __VLS_29 = __VLS_28({
                    video: (item.video),
                    active: (previewId.value === item.key),
                }, ...__VLS_functionalComponentArgsRest(__VLS_28));
                const __VLS_32 = Icon;
                // @ts-ignore
                const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new {}({
                    // @ts-ignore
                    ...{ class: "mark" },
                    // @ts-ignore
                    name: "reels",
                }));
                const __VLS_34 = __VLS_33({
                    ...{ class: "mark" },
                    name: "reels",
                }, ...__VLS_functionalComponentArgsRest(__VLS_33));
                /** @type {__VLS_StyleScopedClasses['mark']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "sr-only" },
                });
                /** @type {__VLS_StyleScopedClasses['sr-only']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({});
                (item.name);
                // @ts-ignore
                [previewId,];
            }
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ref: "sentinel",
            ...{ class: "sentinel" },
            'aria-hidden': "true",
        });
        /** @type {__VLS_StyleScopedClasses['sentinel']} */ ;
        if (__VLS_unwrap(count, {})[0] >= matches.value.length) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "note end-note" },
                role: "status",
            });
            /** @type {__VLS_StyleScopedClasses['note']} */ ;
            /** @type {__VLS_StyleScopedClasses['end-note']} */ ;
            (matches.value.length);
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "sr-only" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['sr-only']} */ ;
        (sheets.value.length);
    }
    // @ts-ignore
    [count, matches, matches, sheets,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
