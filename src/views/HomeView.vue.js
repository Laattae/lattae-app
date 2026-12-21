import { onMounted, ref } from 'vue';
import { getHomeData } from '@/api/lattae';
import BrewMark from '@/components/BrewMark.vue';
import BrewStatus from '@/components/BrewStatus.vue';
import PullIndicator from '@/components/PullIndicator.vue';
import ThemeStatus from '@/components/ThemeStatus.vue';
import { usePullToRefresh } from '@/lib/use-pull-refresh';
const held = ref(0);
const keywords = ref(0);
const sharp = ref(0);
const confirmed = ref(0);
const pending = ref(0);
const refreshed = ref('');
const notices = ref([]);
const ready = ref(false);
const failed = ref(false);
const portfolio = ref(null);
const scroller = ref(null);
const refreshToken = ref(0);
function clock(iso) {
    return new Intl.DateTimeFormat('ko-KR', {
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
        timeZone: 'Asia/Seoul',
    }).format(new Date(iso));
}
function chipOf(move, alert) {
    if (alert.status === 'unknown' || move.causeType === 'unknown') {
        return { chip: '확인 중', tone: 'pending' };
    }
    if (move.causeType === 'theme' || move.causeType === 'market') {
        if (move.changePct > 0)
            return { chip: '상승', tone: 'up' };
        if (move.changePct < 0)
            return { chip: '하락', tone: 'down' };
        return { chip: '보합', tone: 'confirmed' };
    }
    return { chip: '원인 확인', tone: 'confirmed' };
}
function toNotice(alert, move) {
    const summary = move.summary;
    return {
        id: alert.id,
        name: alert.name,
        moveId: alert.moveId,
        ...chipOf(move, alert),
        time: clock(alert.updatedAt ?? alert.receivedAt),
        earlier: alert.earlierStatus === 'unknown' ? clock(alert.receivedAt) : null,
        title: alert.text,
        body: summary && summary !== alert.text ? summary : null,
        sources: move.sources.length,
    };
}
async function load() {
    failed.value = false;
    try {
        const { portfolio: mine, alerts, moves } = await getHomeData();
        portfolio.value = mine;
        if (!mine)
            return;
        const ordered = [...alerts].sort((a, b) => Date.parse(b.updatedAt ?? b.receivedAt) - Date.parse(a.updatedAt ?? a.receivedAt));
        const details = new Map(moves.map(move => [move.id, move]));
        held.value = mine.holdings.length;
        keywords.value = mine.keywords.length;
        sharp.value = moves.length;
        confirmed.value = alerts.filter((alert) => alert.status === 'confirmed').length;
        pending.value = alerts.filter((alert) => alert.status === 'unknown').length;
        const newest = ordered[0];
        refreshed.value = newest ? clock(newest.updatedAt ?? newest.receivedAt) : '';
        notices.value = ordered.flatMap((alert) => {
            const move = details.get(alert.moveId);
            if (!move)
                return [];
            return [toNotice(alert, move)];
        });
    }
    catch {
        failed.value = true;
    }
    finally {
        ready.value = true;
    }
}
function saved(next) {
    portfolio.value = next;
    keywords.value = next.keywords.length;
}
// 당겨서 새로고침: 알림 · 현황과 테마 현황을 함께 다시 읽는다
const { distance, refreshing } = usePullToRefresh(scroller, async () => {
    refreshToken.value++;
    await load();
});
onMounted(load);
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
const __VLS_dotValueBindings = () => ({
    ready: {},
    failed: {},
    refreshed: {},
    portfolio: {},
    notices: {},
});
const __VLS_template = () => {
    const { ready, failed, refreshed, portfolio, notices } = __VLS_dotValueBindings();
    void {};
    /** @type {__VLS_StyleScopedClasses['card-head']} */ ;
    /** @type {__VLS_StyleScopedClasses['card-head']} */ ;
    /** @type {__VLS_StyleScopedClasses['fresh']} */ ;
    /** @type {__VLS_StyleScopedClasses['watch']} */ ;
    /** @type {__VLS_StyleScopedClasses['body']} */ ;
    /** @type {__VLS_StyleScopedClasses['stats']} */ ;
    /** @type {__VLS_StyleScopedClasses['stats']} */ ;
    /** @type {__VLS_StyleScopedClasses['stats']} */ ;
    /** @type {__VLS_StyleScopedClasses['watch']} */ ;
    /** @type {__VLS_StyleScopedClasses['watch']} */ ;
    /** @type {__VLS_StyleScopedClasses['count']} */ ;
    /** @type {__VLS_StyleScopedClasses['notice']} */ ;
    /** @type {__VLS_StyleScopedClasses['notice']} */ ;
    /** @type {__VLS_StyleScopedClasses['who']} */ ;
    /** @type {__VLS_StyleScopedClasses['who']} */ ;
    /** @type {__VLS_StyleScopedClasses['title']} */ ;
    /** @type {__VLS_StyleScopedClasses['meta']} */ ;
    /** @type {__VLS_StyleScopedClasses['time']} */ ;
    /** @type {__VLS_StyleScopedClasses['chip']} */ ;
    /** @type {__VLS_StyleScopedClasses['chip']} */ ;
    /** @type {__VLS_StyleScopedClasses['chip']} */ ;
    /** @type {__VLS_StyleScopedClasses['chip']} */ ;
    /** @type {__VLS_StyleScopedClasses['title']} */ ;
    /** @type {__VLS_StyleScopedClasses['body']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ref: "scroller",
        ...{ class: "view home" },
    });
    /** @type {__VLS_StyleScopedClasses['view']} */ ;
    /** @type {__VLS_StyleScopedClasses['home']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.header, __VLS_intrinsics.header)({
        ...{ class: "bar home-bar" },
    });
    /** @type {__VLS_StyleScopedClasses['bar']} */ ;
    /** @type {__VLS_StyleScopedClasses['home-bar']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.h1, __VLS_intrinsics.h1)({
        ...{ class: "mark" },
    });
    /** @type {__VLS_StyleScopedClasses['mark']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "tagline" },
    });
    /** @type {__VLS_StyleScopedClasses['tagline']} */ ;
    const __VLS_0 = PullIndicator;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new {}({
        // @ts-ignore
        distance: (__VLS_unwrap(distance, {})[0]),
        // @ts-ignore
        refreshing: (__VLS_unwrap(refreshing, {})[0]),
    }));
    const __VLS_2 = __VLS_1({
        distance: (__VLS_unwrap(distance, {})[0]),
        refreshing: (__VLS_unwrap(refreshing, {})[0]),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    if (!ready.value) {
        const __VLS_5 = BrewStatus;
        // @ts-ignore
        const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new {}({
            // @ts-ignore
            kind: "espresso",
        }));
        const __VLS_7 = __VLS_6({
            kind: "espresso",
        }, ...__VLS_functionalComponentArgsRest(__VLS_6));
    }
    else if (failed.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "note pad" },
            role: "alert",
        });
        /** @type {__VLS_StyleScopedClasses['note']} */ ;
        /** @type {__VLS_StyleScopedClasses['pad']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (load) },
            type: "button",
            ...{ class: "text-btn" },
        });
        /** @type {__VLS_StyleScopedClasses['text-btn']} */ ;
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "board" },
        });
        /** @type {__VLS_StyleScopedClasses['board']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            ...{ class: "card" },
            'aria-labelledby': "today-title",
        });
        /** @type {__VLS_StyleScopedClasses['card']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.header, __VLS_intrinsics.header)({
            ...{ class: "card-head" },
        });
        /** @type {__VLS_StyleScopedClasses['card-head']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "today-title",
        });
        if (refreshed.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "fresh" },
            });
            /** @type {__VLS_StyleScopedClasses['fresh']} */ ;
            (refreshed.value);
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.dl, __VLS_intrinsics.dl)({
            ...{ class: "stats" },
        });
        /** @type {__VLS_StyleScopedClasses['stats']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({
            ...{ class: "num" },
        });
        /** @type {__VLS_StyleScopedClasses['num']} */ ;
        (__VLS_unwrap(held, {})[0]);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({
            ...{ class: "num up" },
        });
        /** @type {__VLS_StyleScopedClasses['num']} */ ;
        /** @type {__VLS_StyleScopedClasses['up']} */ ;
        (__VLS_unwrap(sharp, {})[0]);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({
            ...{ class: "num down" },
        });
        /** @type {__VLS_StyleScopedClasses['num']} */ ;
        /** @type {__VLS_StyleScopedClasses['down']} */ ;
        (__VLS_unwrap(confirmed, {})[0]);
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.dt, __VLS_intrinsics.dt)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.dd, __VLS_intrinsics.dd)({
            ...{ class: "num pending" },
        });
        /** @type {__VLS_StyleScopedClasses['num']} */ ;
        /** @type {__VLS_StyleScopedClasses['pending']} */ ;
        (__VLS_unwrap(pending, {})[0]);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "watch" },
        });
        /** @type {__VLS_StyleScopedClasses['watch']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
        (__VLS_unwrap(held, {})[0]);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            'aria-hidden': "true",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
        (__VLS_unwrap(keywords, {})[0]);
        if (portfolio.value) {
            const __VLS_10 = ThemeStatus;
            // @ts-ignore
            const __VLS_11 = __VLS_asFunctionalComponent1(__VLS_10, new {}({
                // @ts-ignore
                ...{ 'onSaved': {} },
                // @ts-ignore
                portfolio: (portfolio.value),
                // @ts-ignore
                refreshToken: (__VLS_unwrap(refreshToken, {})[0]),
            }));
            const __VLS_12 = __VLS_11({
                ...{ 'onSaved': {} },
                portfolio: (portfolio.value),
                refreshToken: (__VLS_unwrap(refreshToken, {})[0]),
            }, ...__VLS_functionalComponentArgsRest(__VLS_11));
            let __VLS_15;
            const __VLS_16 = {
                /** @type {typeof __VLS_15.saved} */
                onSaved: (saved),
            };
            void __VLS_16;
            var __VLS_13;
            var __VLS_14;
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            ...{ class: "card" },
            'aria-labelledby': "notice-title",
        });
        /** @type {__VLS_StyleScopedClasses['card']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.header, __VLS_intrinsics.header)({
            ...{ class: "card-head" },
        });
        /** @type {__VLS_StyleScopedClasses['card-head']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "notice-title",
            ...{ class: "with-mark" },
        });
        /** @type {__VLS_StyleScopedClasses['with-mark']} */ ;
        const __VLS_17 = BrewMark;
        // @ts-ignore
        const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new {}({
            // @ts-ignore
            kind: "espresso",
            // @ts-ignore
            size: (32),
        }));
        const __VLS_19 = __VLS_18({
            kind: "espresso",
            size: (32),
        }, ...__VLS_functionalComponentArgsRest(__VLS_18));
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "count" },
        });
        /** @type {__VLS_StyleScopedClasses['count']} */ ;
        (notices.value.length);
        if (!notices.value.length) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "empty" },
            });
            /** @type {__VLS_StyleScopedClasses['empty']} */ ;
            const __VLS_22 = BrewMark;
            // @ts-ignore
            const __VLS_23 = __VLS_asFunctionalComponent1(__VLS_22, new {}({
                // @ts-ignore
                kind: "espresso",
                // @ts-ignore
                size: (80),
            }));
            const __VLS_24 = __VLS_23({
                kind: "espresso",
                size: (80),
            }, ...__VLS_functionalComponentArgsRest(__VLS_23));
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "note" },
            });
            /** @type {__VLS_StyleScopedClasses['note']} */ ;
        }
        const __VLS_27 = __VLS_tryAsConstant((notices.value));
        for (const [notice, index] of __VLS_vFor(__VLS_nonNull(__VLS_27))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.article, __VLS_intrinsics.article)({
                key: (notice.id),
                ...{ class: "notice in" },
                ...{ style: ({ '--i': index }) },
            });
            /** @type {__VLS_StyleScopedClasses['notice']} */ ;
            /** @type {__VLS_StyleScopedClasses['in']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "who" },
            });
            /** @type {__VLS_StyleScopedClasses['who']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({});
            let __VLS_28;
            /** @ts-ignore @type { | typeof __VLS_components.RouterLink | typeof __VLS_components.RouterLink} */
            RouterLink;
            // @ts-ignore
            const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new {}({
                // @ts-ignore
                to: (`/moves/${notice.moveId}`),
            }));
            const __VLS_30 = __VLS_29({
                to: (`/moves/${notice.moveId}`),
            }, ...__VLS_functionalComponentArgsRest(__VLS_29));
            var __VLS_31;
            const { default: __VLS_33 } = __VLS_nonNull(__VLS_31.slots);
            (notice.name);
            // @ts-ignore
            [distance, refreshing, ready, failed, refreshed, refreshed, held, held, sharp, confirmed, pending, keywords, portfolio, portfolio, refreshToken, notices, notices, notices,];
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "chip" },
                'data-tone': (notice.tone),
            });
            /** @type {__VLS_StyleScopedClasses['chip']} */ ;
            (notice.chip);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "time" },
            });
            /** @type {__VLS_StyleScopedClasses['time']} */ ;
            if (notice.earlier) {
                (notice.earlier);
            }
            __VLS_asFunctionalElement1(__VLS_intrinsics.time, __VLS_intrinsics.time)({});
            (notice.time);
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "title" },
            });
            /** @type {__VLS_StyleScopedClasses['title']} */ ;
            let __VLS_34;
            /** @ts-ignore @type { | typeof __VLS_components.RouterLink | typeof __VLS_components.RouterLink} */
            RouterLink;
            // @ts-ignore
            const __VLS_35 = __VLS_asFunctionalComponent1(__VLS_34, new {}({
                // @ts-ignore
                to: (`/moves/${notice.moveId}`),
            }));
            const __VLS_36 = __VLS_35({
                to: (`/moves/${notice.moveId}`),
            }, ...__VLS_functionalComponentArgsRest(__VLS_35));
            var __VLS_37;
            const { default: __VLS_39 } = __VLS_nonNull(__VLS_37.slots);
            (notice.title);
            if (notice.body) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                    ...{ class: "body" },
                });
                /** @type {__VLS_StyleScopedClasses['body']} */ ;
                (notice.body);
            }
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "foot" },
            });
            /** @type {__VLS_StyleScopedClasses['foot']} */ ;
            let __VLS_40;
            /** @ts-ignore @type { | typeof __VLS_components.RouterLink | typeof __VLS_components.RouterLink} */
            RouterLink;
            // @ts-ignore
            const __VLS_41 = __VLS_asFunctionalComponent1(__VLS_40, new {}({
                // @ts-ignore
                ...{ class: "meta" },
                // @ts-ignore
                to: (`/moves/${notice.moveId}`),
            }));
            const __VLS_42 = __VLS_41({
                ...{ class: "meta" },
                to: (`/moves/${notice.moveId}`),
            }, ...__VLS_functionalComponentArgsRest(__VLS_41));
            /** @type {__VLS_StyleScopedClasses['meta']} */ ;
            var __VLS_43;
            const { default: __VLS_45 } = __VLS_nonNull(__VLS_43.slots);
            (notice.sources ? `근거 ${notice.sources}건` : '근거 없음');
        }
    }
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
