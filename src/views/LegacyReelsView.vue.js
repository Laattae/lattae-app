import { nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { listExplore, postReelEvent } from '@/api/lattae';
import BrewMark from '@/components/BrewMark.vue';
import BrewStatus from '@/components/BrewStatus.vue';
import ChangePct from '@/components/ChangePct.vue';
import Icon from '@/components/Icon.vue';
import Sparkline from '@/components/Sparkline.vue';
import { formatWhen } from '@/lib/format';
const route = useRoute();
const router = useRouter();
const deck = ref(null);
const ready = ref(false);
const feed = ref([]);
const loop = ref([]);
const pageOf = ref({});
const activeKey = ref('');
const activeId = ref('');
const progress = ref(0);
const REEL_MS = 10000;
let startedAt = 0;
let generation = 0;
let appending = false;
let clock = 0;
let observer;
let endObserver;
function stopClock() {
    cancelAnimationFrame(clock);
    clock = 0;
}
function startClock(key) {
    stopClock();
    progress.value = 0;
    const item = feed.value.find((entry) => entry.key === key);
    if (!item || item.kind !== 'reel')
        return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches)
        return;
    const origin = performance.now();
    const tick = (now) => {
        if (activeKey.value !== key)
            return;
        progress.value = ((now - origin) % REEL_MS) / REEL_MS;
        clock = requestAnimationFrame(tick);
    };
    clock = requestAnimationFrame(tick);
}
function pageOfItem(key) {
    return pageOf.value[key] ?? 0;
}
function shown(item) {
    return item.reel.cards[pageOfItem(item.key)] ?? item.reel.cards[0];
}
function stamp(items) {
    const gen = generation;
    generation += 1;
    return items.map((item) => ({ ...item, key: `${item.kind}-${item.reel.id}-${gen}` }));
}
function lead(reel) {
    return reel.cards[0];
}
function leave(cardId) {
    if (!cardId || !startedAt)
        return;
    const ms = Math.round(performance.now() - startedAt);
    startedAt = 0;
    if (ms < 800)
        void postReelEvent({ type: 'skip', cardId });
    else
        void postReelEvent({ type: 'view', cardId, ms });
}
function enter(cardId) {
    if (!cardId || cardId === activeId.value)
        return;
    leave(activeId.value);
    activeId.value = cardId;
    startedAt = performance.now();
}
function enterItem(key) {
    const item = feed.value.find((entry) => entry.key === key);
    if (!item)
        return;
    activeKey.value = key;
    const card = item.kind === 'reel' ? lead(item.reel) : shown(item);
    if (card)
        enter(card.id);
    startClock(key);
}
function bind(initial = false) {
    observer?.disconnect();
    const root = deck.value;
    if (!root)
        return;
    observer = new IntersectionObserver((entries) => {
        const visible = entries
            .filter((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.6)
            .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        const key = visible?.target.getAttribute('data-key');
        if (key)
            enterItem(key);
    }, { root, threshold: [0.6, 0.85] });
    root.querySelectorAll('[data-key]').forEach((node) => observer?.observe(node));
    if (initial) {
        const firstKey = root.querySelector('[data-key]')?.getAttribute('data-key');
        if (firstKey)
            enterItem(firstKey);
    }
    observeEnd();
}
function observeEnd() {
    endObserver?.disconnect();
    const root = deck.value;
    const nodes = root?.querySelectorAll('[data-key]');
    const last = nodes?.item(nodes.length - 1);
    if (!root || !last)
        return;
    endObserver = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting))
            void append();
    }, { root, rootMargin: '100% 0px' });
    endObserver.observe(last);
}
async function append() {
    if (appending || loop.value.length === 0 || feed.value.length >= loop.value.length * 12)
        return;
    appending = true;
    endObserver?.disconnect();
    feed.value = [...feed.value, ...stamp(loop.value)];
    await nextTick();
    bind();
    appending = false;
}
function paceOf(type) {
    return type === 'move' ? 'espresso' : 'roast';
}
async function load() {
    ready.value = false;
    leave(activeId.value);
    activeId.value = '';
    activeKey.value = '';
    pageOf.value = {};
    progress.value = 0;
    generation = 0;
    appending = false;
    stopClock();
    const reelId = typeof route.params.reelId === 'string' ? route.params.reelId : undefined;
    const kind = route.query.kind === 'reel' ? 'reel' : 'post';
    const rows = await listExplore('');
    const items = rows.flatMap((row) => [
        { key: `post-${row.reel.id}`, kind: 'post', reel: row.reel },
        { key: `reel-${row.reel.id}`, kind: 'reel', reel: row.reel },
    ]);
    const start = items.findIndex((item) => item.reel.id === reelId && item.kind === kind);
    loop.value = start > 0 ? [...items.slice(start), ...items.slice(0, start)] : items;
    feed.value = stamp(loop.value);
    ready.value = true;
    await nextTick();
    deck.value?.scrollTo({ top: 0 });
    deck.value?.querySelectorAll('.carousel').forEach((node) => {
        if (node instanceof HTMLElement)
            node.scrollTo({ left: 0 });
    });
    bind(true);
}
function motion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
}
function step(direction) {
    const root = deck.value;
    if (!root)
        return;
    root.scrollBy({ top: direction * root.clientHeight, behavior: motion() });
}
function carouselOf(reelId) {
    const node = deck.value?.querySelector(`[data-carousel="${reelId}"]`);
    return node instanceof HTMLElement ? node : null;
}
function goPage(key, index) {
    const item = feed.value.find((entry) => entry.key === key);
    const carousel = carouselOf(key);
    if (!item || !carousel || item.reel.cards.length === 0)
        return;
    const next = Math.min(item.reel.cards.length - 1, Math.max(0, index));
    pageOf.value = { ...pageOf.value, [key]: next };
    const left = next * carousel.clientWidth;
    carousel.scrollLeft = left;
    void nextTick(() => {
        carousel.scrollLeft = left;
    });
    const card = item.reel.cards[next];
    if (card && activeKey.value === key)
        enter(card.id);
}
function onPageScroll(event, item) {
    const el = event.target;
    if (!(el instanceof HTMLElement) || el.clientWidth === 0)
        return;
    const index = Math.min(item.reel.cards.length - 1, Math.max(0, Math.round(el.scrollLeft / el.clientWidth)));
    if (index === pageOfItem(item.key))
        return;
    pageOf.value = { ...pageOf.value, [item.key]: index };
    const card = item.reel.cards[index];
    if (card && activeKey.value === item.key)
        enter(card.id);
}
function onKey(event) {
    if (event.key === 'ArrowDown') {
        event.preventDefault();
        step(1);
    }
    if (event.key === 'ArrowUp') {
        event.preventDefault();
        step(-1);
    }
    const item = feed.value.find((entry) => entry.key === activeKey.value);
    if (!item || item.kind !== 'post')
        return;
    if (event.key === 'ArrowRight') {
        event.preventDefault();
        goPage(item.key, pageOfItem(item.key) + 1);
    }
    if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goPage(item.key, pageOfItem(item.key) - 1);
    }
}
async function toggle(card, type) {
    if (!card)
        return;
    const on = type === 'like' ? !card.liked : !card.saved;
    if (type === 'like')
        card.liked = on;
    else
        card.saved = on;
    await postReelEvent({ type, cardId: card.id, on });
}
watch(() => `${String(route.params.reelId ?? '')}:${String(route.query.kind ?? '')}`, () => {
    void load();
}, { immediate: true });
onBeforeUnmount(() => {
    leave(activeId.value);
    stopClock();
    observer?.disconnect();
    endObserver?.disconnect();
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
const __VLS_dotValueBindings = () => ({
    feed: {},
    ready: {},
    router: {},
    activeKey: {},
});
const __VLS_template = () => {
    const { feed, ready, router, activeKey } = __VLS_dotValueBindings();
    void {};
    /** @type {__VLS_StyleScopedClasses['wait']} */ ;
    /** @type {__VLS_StyleScopedClasses['wait']} */ ;
    /** @type {__VLS_StyleScopedClasses['reel']} */ ;
    /** @type {__VLS_StyleScopedClasses['deck']} */ ;
    /** @type {__VLS_StyleScopedClasses['deck']} */ ;
    /** @type {__VLS_StyleScopedClasses['scrub']} */ ;
    /** @type {__VLS_StyleScopedClasses['item']} */ ;
    /** @type {__VLS_StyleScopedClasses['carousel']} */ ;
    /** @type {__VLS_StyleScopedClasses['page']} */ ;
    /** @type {__VLS_StyleScopedClasses['page']} */ ;
    /** @type {__VLS_StyleScopedClasses['page']} */ ;
    /** @type {__VLS_StyleScopedClasses['page']} */ ;
    /** @type {__VLS_StyleScopedClasses['kicker']} */ ;
    /** @type {__VLS_StyleScopedClasses['page']} */ ;
    /** @type {__VLS_StyleScopedClasses['page']} */ ;
    /** @type {__VLS_StyleScopedClasses['related']} */ ;
    /** @type {__VLS_StyleScopedClasses['page']} */ ;
    /** @type {__VLS_StyleScopedClasses['related']} */ ;
    /** @type {__VLS_StyleScopedClasses['page']} */ ;
    /** @type {__VLS_StyleScopedClasses['related']} */ ;
    /** @type {__VLS_StyleScopedClasses['related']} */ ;
    /** @type {__VLS_StyleScopedClasses['article']} */ ;
    /** @type {__VLS_StyleScopedClasses['article']} */ ;
    /** @type {__VLS_StyleScopedClasses['caption']} */ ;
    /** @type {__VLS_StyleScopedClasses['dots']} */ ;
    /** @type {__VLS_StyleScopedClasses['dots']} */ ;
    /** @type {__VLS_StyleScopedClasses['rail-btn']} */ ;
    /** @type {__VLS_StyleScopedClasses['rail-btn']} */ ;
    /** @type {__VLS_StyleScopedClasses['item']} */ ;
    /** @type {__VLS_StyleScopedClasses['frame']} */ ;
    /** @type {__VLS_StyleScopedClasses['item']} */ ;
    /** @type {__VLS_StyleScopedClasses['kicker']} */ ;
    /** @type {__VLS_StyleScopedClasses['overlay']} */ ;
    /** @type {__VLS_StyleScopedClasses['reel-foot']} */ ;
    /** @type {__VLS_StyleScopedClasses['deck']} */ ;
    /** @type {__VLS_StyleScopedClasses['carousel']} */ ;
    /** @type {__VLS_StyleScopedClasses['dots']} */ ;
    /** @type {__VLS_StyleScopedClasses['rail-btn']} */ ;
    /** @type {__VLS_StyleScopedClasses['rail-btn']} */ ;
    /** @type {__VLS_StyleScopedClasses['rail-btn']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "reel" },
    });
    /** @type {__VLS_StyleScopedClasses['reel']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h1, __VLS_intrinsics.h1)({
        ...{ class: "sr-only" },
    });
    /** @type {__VLS_StyleScopedClasses['sr-only']} */ ;
    if (!feed.value.length) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "wait" },
        });
        /** @type {__VLS_StyleScopedClasses['wait']} */ ;
        if (!ready.value) {
            const __VLS_0 = BrewStatus;
            // @ts-ignore
            const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new {}({
                // @ts-ignore
                kind: "roast",
                // @ts-ignore
                label: "불러오는 중",
            }));
            const __VLS_2 = __VLS_1({
                kind: "roast",
                label: "불러오는 중",
            }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        }
        else {
            const __VLS_5 = BrewMark;
            // @ts-ignore
            const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new {}({
                // @ts-ignore
                kind: "roast",
                // @ts-ignore
                size: (96),
            }));
            const __VLS_7 = __VLS_6({
                kind: "roast",
                size: (96),
            }, ...__VLS_functionalComponentArgsRest(__VLS_6));
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
        }
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ onKeydown: (onKey) },
            ref: "deck",
            ...{ class: "deck" },
            tabindex: "0",
        });
        /** @type {__VLS_StyleScopedClasses['deck']} */ ;
        const __VLS_10 = __VLS_tryAsConstant((feed.value));
        for (const [item] of __VLS_vFor(__VLS_nonNull(__VLS_10))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.article, __VLS_intrinsics.article)({
                key: (item.key),
                ...{ class: "item" },
                'data-kind': (item.kind),
                'data-key': (item.key),
            });
            /** @type {__VLS_StyleScopedClasses['item']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                ...{ onClick: (...[$event]) => {
                        void $event;
                        if (!!(!feed.value.length))
                            throw 0;
                        return (router.value.back());
                        // @ts-ignore
                        [feed, feed, ready, router,];
                    } },
                type: "button",
                ...{ class: "back icon-btn" },
                'aria-label': "뒤로",
            });
            /** @type {__VLS_StyleScopedClasses['back']} */ ;
            /** @type {__VLS_StyleScopedClasses['icon-btn']} */ ;
            const __VLS_11 = Icon;
            // @ts-ignore
            const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new {}({
                // @ts-ignore
                name: "back",
            }));
            const __VLS_13 = __VLS_12({
                name: "back",
            }, ...__VLS_functionalComponentArgsRest(__VLS_12));
            if (item.kind === 'post') {
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    ...{ class: "carousel-clip" },
                });
                /** @type {__VLS_StyleScopedClasses['carousel-clip']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    ...{ onScroll: (...[$event]) => {
                            void $event;
                            if (!!(!feed.value.length))
                                throw 0;
                            if (!(item.kind === 'post'))
                                throw 0;
                            return (onPageScroll($event, item));
                        } },
                    ...{ class: "carousel" },
                    'data-carousel': (item.key),
                    tabindex: "0",
                    'aria-label': "게시글 내용",
                });
                /** @type {__VLS_StyleScopedClasses['carousel']} */ ;
                const __VLS_16 = __VLS_tryAsConstant((item.reel.cards));
                for (const [card] of __VLS_vFor(__VLS_nonNull(__VLS_16))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
                        key: (card.id),
                        ...{ class: "page" },
                        'data-type': (card.type),
                    });
                    /** @type {__VLS_StyleScopedClasses['page']} */ ;
                    const __VLS_17 = BrewMark;
                    // @ts-ignore
                    const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new {}({
                        // @ts-ignore
                        kind: (paceOf(card.type)),
                        // @ts-ignore
                        size: (72),
                    }));
                    const __VLS_19 = __VLS_18({
                        kind: (paceOf(card.type)),
                        size: (72),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_18));
                    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                        ...{ class: "kicker" },
                    });
                    /** @type {__VLS_StyleScopedClasses['kicker']} */ ;
                    (card.kicker);
                    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({});
                    (card.title);
                    if (card.type === 'filing') {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.ol, __VLS_intrinsics.ol)({});
                        const __VLS_22 = __VLS_tryAsConstant((card.lines));
                        for (const [line] of __VLS_vFor(__VLS_nonNull(__VLS_22))) {
                            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                                key: (line),
                            });
                            (line);
                        }
                    }
                    else {
                        const __VLS_23 = __VLS_tryAsConstant((card.lines));
                        for (const [line] of __VLS_vFor(__VLS_nonNull(__VLS_23))) {
                            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                                key: (line),
                            });
                            (line);
                        }
                    }
                    if (card.related?.length) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
                            ...{ class: "related" },
                        });
                        /** @type {__VLS_StyleScopedClasses['related']} */ ;
                        const __VLS_24 = __VLS_tryAsConstant((card.related));
                        for (const [related] of __VLS_vFor(__VLS_nonNull(__VLS_24))) {
                            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                                key: (related.name),
                            });
                            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
                            (related.name);
                            const __VLS_25 = ChangePct;
                            // @ts-ignore
                            const __VLS_26 = __VLS_asFunctionalComponent1(__VLS_25, new {}({
                                // @ts-ignore
                                value: (related.changePct),
                            }));
                            const __VLS_27 = __VLS_26({
                                value: (related.changePct),
                            }, ...__VLS_functionalComponentArgsRest(__VLS_26));
                            const __VLS_30 = Sparkline;
                            // @ts-ignore
                            const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new {}({
                                // @ts-ignore
                                values: (related.history),
                            }));
                            const __VLS_32 = __VLS_31({
                                values: (related.history),
                            }, ...__VLS_functionalComponentArgsRest(__VLS_31));
                            __VLS_asFunctionalElement1(__VLS_intrinsics.small, __VLS_intrinsics.small)({});
                        }
                    }
                    if (card.article) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                            ...{ class: "article" },
                        });
                        /** @type {__VLS_StyleScopedClasses['article']} */ ;
                        __VLS_asFunctionalElement1(__VLS_intrinsics.a, __VLS_intrinsics.a)({
                            href: (card.article.url),
                            target: "_blank",
                            rel: "noopener noreferrer",
                        });
                        (card.article.title);
                        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                            ...{ class: "sr-only" },
                        });
                        /** @type {__VLS_StyleScopedClasses['sr-only']} */ ;
                        __VLS_asFunctionalElement1(__VLS_intrinsics.small, __VLS_intrinsics.small)({});
                        (card.article.publisher);
                        (__VLS_unwrap(formatWhen, {})[0](card.article.publishedAt));
                    }
                    // @ts-ignore
                    [formatWhen,];
                }
                if (item.reel.cards.length > 1) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                        ...{ class: "counter num" },
                    });
                    /** @type {__VLS_StyleScopedClasses['counter']} */ ;
                    /** @type {__VLS_StyleScopedClasses['num']} */ ;
                    (pageOfItem(item.key) + 1);
                    (item.reel.cards.length);
                }
                __VLS_asFunctionalElement1(__VLS_intrinsics.footer, __VLS_intrinsics.footer)({
                    ...{ class: "caption" },
                });
                /** @type {__VLS_StyleScopedClasses['caption']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
                (item.reel.title);
                __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
                (shown(item)?.title);
                if (item.reel.cards.length > 1) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                        ...{ class: "dots" },
                        role: "tablist",
                        'aria-label': "게시글 장",
                    });
                    /** @type {__VLS_StyleScopedClasses['dots']} */ ;
                    const __VLS_35 = __VLS_tryAsConstant((item.reel.cards));
                    for (const [card, index] of __VLS_vFor(__VLS_nonNull(__VLS_35))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.button)({
                            ...{ onClick: (...[$event]) => {
                                    void $event;
                                    if (!!(!feed.value.length))
                                        throw 0;
                                    if (!(item.kind === 'post'))
                                        throw 0;
                                    if (!(item.reel.cards.length > 1))
                                        throw 0;
                                    return (goPage(item.key, index));
                                } },
                            key: (card.id),
                            type: "button",
                            role: "tab",
                            'aria-selected': (pageOfItem(item.key) === index),
                            'aria-label': (`${index + 1}장`),
                        });
                    }
                }
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    ...{ class: "rail" },
                });
                /** @type {__VLS_StyleScopedClasses['rail']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                    ...{ onClick: (...[$event]) => {
                            void $event;
                            if (!!(!feed.value.length))
                                throw 0;
                            if (!(item.kind === 'post'))
                                throw 0;
                            return (toggle(shown(item), 'like'));
                        } },
                    type: "button",
                    ...{ class: "rail-btn" },
                    'aria-pressed': (shown(item)?.liked === true),
                    'aria-label': (shown(item)?.liked ? '좋아요 취소' : '좋아요'),
                });
                /** @type {__VLS_StyleScopedClasses['rail-btn']} */ ;
                const __VLS_36 = Icon;
                // @ts-ignore
                const __VLS_37 = __VLS_asFunctionalComponent1(__VLS_36, new {}({
                    // @ts-ignore
                    name: "heart",
                    // @ts-ignore
                    filled: (shown(item)?.liked === true),
                }));
                const __VLS_38 = __VLS_37({
                    name: "heart",
                    filled: (shown(item)?.liked === true),
                }, ...__VLS_functionalComponentArgsRest(__VLS_37));
                __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                    ...{ onClick: (...[$event]) => {
                            void $event;
                            if (!!(!feed.value.length))
                                throw 0;
                            if (!(item.kind === 'post'))
                                throw 0;
                            return (toggle(shown(item), 'save'));
                        } },
                    type: "button",
                    ...{ class: "rail-btn" },
                    'aria-pressed': (shown(item)?.saved === true),
                    'aria-label': (shown(item)?.saved ? '저장 취소' : '저장'),
                });
                /** @type {__VLS_StyleScopedClasses['rail-btn']} */ ;
                const __VLS_41 = Icon;
                // @ts-ignore
                const __VLS_42 = __VLS_asFunctionalComponent1(__VLS_41, new {}({
                    // @ts-ignore
                    name: "bookmark",
                    // @ts-ignore
                    filled: (shown(item)?.saved === true),
                }));
                const __VLS_43 = __VLS_42({
                    name: "bookmark",
                    filled: (shown(item)?.saved === true),
                }, ...__VLS_functionalComponentArgsRest(__VLS_42));
            }
            else if (lead(item.reel)) {
                const __VLS_46 = BrewMark;
                // @ts-ignore
                const __VLS_47 = __VLS_asFunctionalComponent1(__VLS_46, new {}({
                    // @ts-ignore
                    ...{ class: "wash" },
                    // @ts-ignore
                    kind: "roast",
                    // @ts-ignore
                    tone: "dark",
                    // @ts-ignore
                    motion: true,
                    // @ts-ignore
                    size: (240),
                }));
                const __VLS_48 = __VLS_47({
                    ...{ class: "wash" },
                    kind: "roast",
                    tone: "dark",
                    motion: true,
                    size: (240),
                }, ...__VLS_functionalComponentArgsRest(__VLS_47));
                /** @type {__VLS_StyleScopedClasses['wash']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    ...{ class: "frame" },
                });
                /** @type {__VLS_StyleScopedClasses['frame']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    ...{ class: "overlay" },
                });
                /** @type {__VLS_StyleScopedClasses['overlay']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                    ...{ class: "kicker" },
                });
                /** @type {__VLS_StyleScopedClasses['kicker']} */ ;
                (lead(item.reel)?.kicker);
                __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({});
                (lead(item.reel)?.title);
                const __VLS_51 = __VLS_tryAsConstant((lead(item.reel)?.lines));
                for (const [line] of __VLS_vFor(__VLS_nonNull(__VLS_51))) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                        key: (line),
                    });
                    (line);
                }
                __VLS_asFunctionalElement1(__VLS_intrinsics.footer, __VLS_intrinsics.footer)({
                    ...{ class: "reel-foot" },
                });
                /** @type {__VLS_StyleScopedClasses['reel-foot']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
                (item.reel.title);
                __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    ...{ class: "rail" },
                });
                /** @type {__VLS_StyleScopedClasses['rail']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                    ...{ onClick: (...[$event]) => {
                            void $event;
                            if (!!(!feed.value.length))
                                throw 0;
                            if (!!(item.kind === 'post'))
                                throw 0;
                            if (!(lead(item.reel)))
                                throw 0;
                            return (toggle(lead(item.reel), 'like'));
                        } },
                    type: "button",
                    ...{ class: "rail-btn" },
                    'aria-pressed': (lead(item.reel)?.liked === true),
                    'aria-label': (lead(item.reel)?.liked ? '좋아요 취소' : '좋아요'),
                });
                /** @type {__VLS_StyleScopedClasses['rail-btn']} */ ;
                const __VLS_52 = Icon;
                // @ts-ignore
                const __VLS_53 = __VLS_asFunctionalComponent1(__VLS_52, new {}({
                    // @ts-ignore
                    name: "heart",
                    // @ts-ignore
                    filled: (lead(item.reel)?.liked === true),
                }));
                const __VLS_54 = __VLS_53({
                    name: "heart",
                    filled: (lead(item.reel)?.liked === true),
                }, ...__VLS_functionalComponentArgsRest(__VLS_53));
                __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                    ...{ onClick: (...[$event]) => {
                            void $event;
                            if (!!(!feed.value.length))
                                throw 0;
                            if (!!(item.kind === 'post'))
                                throw 0;
                            if (!(lead(item.reel)))
                                throw 0;
                            return (toggle(lead(item.reel), 'save'));
                        } },
                    type: "button",
                    ...{ class: "rail-btn" },
                    'aria-pressed': (lead(item.reel)?.saved === true),
                    'aria-label': (lead(item.reel)?.saved ? '저장 취소' : '저장'),
                });
                /** @type {__VLS_StyleScopedClasses['rail-btn']} */ ;
                const __VLS_57 = Icon;
                // @ts-ignore
                const __VLS_58 = __VLS_asFunctionalComponent1(__VLS_57, new {}({
                    // @ts-ignore
                    name: "bookmark",
                    // @ts-ignore
                    filled: (lead(item.reel)?.saved === true),
                }));
                const __VLS_59 = __VLS_58({
                    name: "bookmark",
                    filled: (lead(item.reel)?.saved === true),
                }, ...__VLS_functionalComponentArgsRest(__VLS_58));
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    ...{ class: "scrub" },
                    'aria-hidden': "true",
                });
                /** @type {__VLS_StyleScopedClasses['scrub']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ style: ({ transform: `scaleX(${item.key === activeKey.value ? __VLS_unwrap(progress, {})[0] : 0})` }) },
                });
            }
            // @ts-ignore
            [activeKey, progress,];
        }
    }
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
