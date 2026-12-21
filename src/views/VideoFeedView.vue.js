import { nextTick, onBeforeUnmount, ref, shallowRef, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { getFeedContext, recordRecommendation } from '@/api/feed';
import { feedAccountEpoch } from '@/api/feed-events';
import { createFeedSession } from '@/feed/session';
import FeedVideoCard from '@/components/FeedVideoCard.vue';
import Icon from '@/components/Icon.vue';
const route = useRoute(), router = useRouter();
const deck = ref(null);
const rows = shallowRef([]);
const history = shallowRef({});
const active = ref(0), ready = ref(false), failed = ref(false), exhausted = ref(false);
const warnings = ref([]);
let context;
let session;
let observer;
let generation = 0, appending = false;
async function append() {
    if (appending || !session || exhausted.value)
        return;
    appending = true;
    const current = generation, previous = session;
    const { rows: next, context: ranking } = await session.nextWithContext(8);
    if (current !== generation || session !== previous)
        return;
    const batch = await recordRecommendation(context, next, 'player', rows.value.length ? 'append' : 'initial', undefined, ranking);
    if (current !== generation || session !== previous)
        return;
    rows.value = [...rows.value, ...batch];
    exhausted.value = session.exhausted;
    await nextTick();
    bind();
    appending = false;
}
function bind() {
    observer?.disconnect();
    if (!deck.value)
        return;
    observer = new IntersectionObserver((entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.6).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!visible)
            return;
        active.value = Number(visible.target.getAttribute('data-index'));
        if (active.value >= rows.value.length - 3)
            void append();
    }, { root: deck.value, threshold: [0.6, 0.85] });
    deck.value.querySelectorAll('[data-index]').forEach((element) => observer?.observe(element));
}
async function load() {
    const current = ++generation;
    observer?.disconnect();
    rows.value = [];
    ready.value = false;
    failed.value = false;
    exhausted.value = false;
    warnings.value = [];
    // Old cards must flush their last playback event to the old account context.
    await nextTick();
    if (current !== generation)
        return;
    context = undefined;
    session = undefined;
    active.value = 0;
    appending = false;
    try {
        const next = await getFeedContext();
        if (current !== generation)
            return;
        context = next;
        warnings.value = next.catalog.warnings ?? [];
        history.value = { ...next.history.read() };
        session = createFeedSession(next.catalog, next.preferences, next.history.read, String(route.params.reelId ?? ''), next.rank, next.hiddenFeedIds);
        await append();
    }
    catch {
        if (current === generation)
            failed.value = true;
    }
    finally {
        if (current === generation)
            ready.value = true;
    }
}
function record(row, action) {
    if (!context)
        return;
    context.history.record(row.video, action, 'player', row);
    history.value = { ...context.history.read() };
}
function onKey(event) {
    if (event.target.closest('button, a, video'))
        return;
    if (!['ArrowDown', 'ArrowUp'].includes(event.key))
        return;
    event.preventDefault();
    deck.value?.scrollBy({ top: (event.key === 'ArrowDown' ? 1 : -1) * deck.value.clientHeight,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
watch(() => route.params.reelId, () => { void load(); }, { immediate: true });
watch(feedAccountEpoch, () => { void load(); });
onBeforeUnmount(() => { generation++; observer?.disconnect(); });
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
void {};
const __VLS_dotValueBindings = () => ({
    ready: {},
    rows: {},
    failed: {},
    active: {},
    history: {},
    exhausted: {},
    router: {},
});
const __VLS_template = () => {
    const { ready, rows, failed, active, history, exhausted, router } = __VLS_dotValueBindings();
    void {};
    /** @type {__VLS_StyleScopedClasses['reel-skeleton']} */ ;
    /** @type {__VLS_StyleScopedClasses['reel-skeleton']} */ ;
    /** @type {__VLS_StyleScopedClasses['reel-skeleton']} */ ;
    /** @type {__VLS_StyleScopedClasses['reel-skeleton']} */ ;
    /** @type {__VLS_StyleScopedClasses['lines']} */ ;
    /** @type {__VLS_StyleScopedClasses['bone']} */ ;
    /** @type {__VLS_StyleScopedClasses['reel-skeleton']} */ ;
    /** @type {__VLS_StyleScopedClasses['reel-skeleton']} */ ;
    /** @type {__VLS_StyleScopedClasses['reel-skeleton']} */ ;
    /** @type {__VLS_StyleScopedClasses['line']} */ ;
    /** @type {__VLS_StyleScopedClasses['reel-skeleton']} */ ;
    /** @type {__VLS_StyleScopedClasses['reel-skeleton']} */ ;
    /** @type {__VLS_StyleScopedClasses['reel-skeleton']} */ ;
    /** @type {__VLS_StyleScopedClasses['bone']} */ ;
    /** @type {__VLS_StyleScopedClasses['video-feed']} */ ;
    /** @type {__VLS_StyleScopedClasses['deck']} */ ;
    /** @type {__VLS_StyleScopedClasses['wait']} */ ;
    /** @type {__VLS_StyleScopedClasses['wait']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "video-feed" },
    });
    /** @type {__VLS_StyleScopedClasses['video-feed']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h1, __VLS_intrinsics.h1)({
        ...{ class: "sr-only" },
    });
    /** @type {__VLS_StyleScopedClasses['sr-only']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(warnings, {})[0]));
    for (const [warning] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            key: (warning),
            ...{ class: "catalog-warning" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['catalog-warning']} */ ;
        (warning);
        // @ts-ignore
        [warnings,];
    }
    if (!ready.value && !rows.value.length) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "reel-skeleton" },
            role: "status",
            'aria-busy': "true",
            'aria-label': "뉴스를 불러오는 중",
        });
        /** @type {__VLS_StyleScopedClasses['reel-skeleton']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "bone media" },
        });
        /** @type {__VLS_StyleScopedClasses['bone']} */ ;
        /** @type {__VLS_StyleScopedClasses['media']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "lines" },
        });
        /** @type {__VLS_StyleScopedClasses['lines']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "bone chip" },
        });
        /** @type {__VLS_StyleScopedClasses['bone']} */ ;
        /** @type {__VLS_StyleScopedClasses['chip']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "bone line" },
        });
        /** @type {__VLS_StyleScopedClasses['bone']} */ ;
        /** @type {__VLS_StyleScopedClasses['line']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "bone line short" },
        });
        /** @type {__VLS_StyleScopedClasses['bone']} */ ;
        /** @type {__VLS_StyleScopedClasses['line']} */ ;
        /** @type {__VLS_StyleScopedClasses['short']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "rail" },
        });
        /** @type {__VLS_StyleScopedClasses['rail']} */ ;
        const __VLS_1 = __VLS_tryAsConstant((3));
        for (const [n] of __VLS_vFor(__VLS_nonNull(__VLS_1))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                key: (n),
                ...{ class: "bone dot" },
            });
            /** @type {__VLS_StyleScopedClasses['bone']} */ ;
            /** @type {__VLS_StyleScopedClasses['dot']} */ ;
            // @ts-ignore
            [ready, rows,];
        }
    }
    else if (!rows.value.length) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "wait" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['wait']} */ ;
        if (failed.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
            __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                ...{ onClick: (load) },
                type: "button",
            });
        }
        else {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
        }
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ onKeydown: (onKey) },
            ref: "deck",
            ...{ class: "deck" },
            tabindex: "0",
            'aria-label': "뉴스 피드, 위아래 방향키로 이동",
        });
        /** @type {__VLS_StyleScopedClasses['deck']} */ ;
        const __VLS_2 = __VLS_tryAsConstant((rows.value));
        for (const [row, index] of __VLS_vFor(__VLS_nonNull(__VLS_2))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.article, __VLS_intrinsics.article)({
                key: (row.video.id),
                'data-index': (index),
                ...{ class: "item" },
            });
            /** @type {__VLS_StyleScopedClasses['item']} */ ;
            const __VLS_3 = FeedVideoCard;
            // @ts-ignore
            const __VLS_4 = __VLS_asFunctionalComponent1(__VLS_3, new {}({
                // @ts-ignore
                ...{ 'onAction': {} },
                // @ts-ignore
                video: (row.video),
                // @ts-ignore
                active: (index === active.value),
                // @ts-ignore
                loadMedia: (Math.abs(index - active.value) <= 1),
                // @ts-ignore
                liked: (history.value[row.video.id]?.liked === true),
                // @ts-ignore
                saved: (history.value[row.video.id]?.saved === true),
                // @ts-ignore
                reason: (row.reasons[0] ?? '새로운 뉴스'),
            }));
            const __VLS_5 = __VLS_4({
                ...{ 'onAction': {} },
                video: (row.video),
                active: (index === active.value),
                loadMedia: (Math.abs(index - active.value) <= 1),
                liked: (history.value[row.video.id]?.liked === true),
                saved: (history.value[row.video.id]?.saved === true),
                reason: (row.reasons[0] ?? '새로운 뉴스'),
            }, ...__VLS_functionalComponentArgsRest(__VLS_4));
            let __VLS_8;
            const __VLS_9 = {
                /** @type {typeof __VLS_8.action} */
                onAction: (...[$event]) => {
                    void $event;
                    if (!!(!ready.value && !rows.value.length))
                        throw 0;
                    if (!!(!rows.value.length))
                        throw 0;
                    return (record(row, $event));
                    // @ts-ignore
                    [rows, rows, failed, active, active, history, history,];
                },
            };
            void __VLS_9;
            var __VLS_6;
            var __VLS_7;
        }
        if (exhausted.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "end" },
                role: "status",
            });
            /** @type {__VLS_StyleScopedClasses['end']} */ ;
        }
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        ...{ onClick: (...[$event]) => {
                void $event;
                return (router.value.back());
                // @ts-ignore
                [exhausted, router,];
            } },
        type: "button",
        ...{ class: "back icon-btn" },
        'aria-label': "뒤로",
    });
    /** @type {__VLS_StyleScopedClasses['back']} */ ;
    /** @type {__VLS_StyleScopedClasses['icon-btn']} */ ;
    const __VLS_10 = Icon;
    // @ts-ignore
    const __VLS_11 = __VLS_asFunctionalComponent1(__VLS_10, new {}({
        // @ts-ignore
        name: "back",
    }));
    const __VLS_12 = __VLS_11({
        name: "back",
    }, ...__VLS_functionalComponentArgsRest(__VLS_11));
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
