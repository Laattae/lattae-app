import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { getAlertTargets, getPortfolio, getStocks, savePortfolio, searchStocks } from '@/api/lattae';
import { resumePush } from '@/lib/push';
import BrewStatus from '@/components/BrewStatus.vue';
import ConnectionMap from '@/components/ConnectionMap.vue';
import Icon from '@/components/Icon.vue';
import { DEFAULT_ALERT_PCT } from '@/types';
import { stockDisplayName } from '@/lib/stock-name';
const router = useRouter();
const query = ref('');
const results = ref([]);
const holdings = ref([]);
const keywords = ref([]);
const notificationsEnabled = ref(false);
const ready = ref(false);
const failed = ref(false);
const error = ref('');
const searchError = ref('');
const saved = ref(false);
const total = computed(() => holdings.value.reduce((sum, item) => sum + (Number(item.weight) || 0), 0));
function validAlertPct(value) {
    return value >= 1 && value <= 30 && Math.round(value * 2) === value * 2;
}
function connected(code) {
    return holdings.value.some((item) => item.code === code);
}
async function load() {
    failed.value = false;
    try {
        const portfolio = await getPortfolio();
        if (!portfolio)
            return;
        notificationsEnabled.value = portfolio.notificationsEnabled;
        keywords.value = [...portfolio.keywords];
        const names = new Map((await getStocks(portfolio.holdings.map((holding) => holding.code))).map((stock) => [stock.code, stock.name]));
        holdings.value = portfolio.holdings.map(holding => ({ ...holding, name: stockDisplayName(holding.code, names.get(holding.code)) }));
    }
    catch {
        failed.value = true;
    }
    finally {
        ready.value = true;
    }
}
let searchRequest = 0;
async function search() {
    saved.value = false;
    const request = ++searchRequest;
    searchError.value = '';
    try {
        const found = await searchStocks(query.value);
        if (request === searchRequest)
            results.value = found;
    }
    catch {
        if (request === searchRequest) {
            results.value = [];
            searchError.value = '종목을 불러오지 못했습니다. 다시 검색해 주세요.';
        }
    }
}
function connect(stock) {
    saved.value = false;
    error.value = '';
    if (connected(stock.code))
        return;
    holdings.value.push({ code: stock.code, name: stock.name, weight: 10, alertPct: DEFAULT_ALERT_PCT });
    query.value = '';
    results.value = [];
}
function disconnect(code) {
    saved.value = false;
    error.value = '';
    holdings.value = holdings.value.filter((item) => item.code !== code);
}
async function save() {
    error.value = '';
    saved.value = false;
    if (!holdings.value.length) {
        error.value = '종목을 하나 이상 연결해 주세요.';
        return;
    }
    if (holdings.value.some((item) => !item.weight || item.weight <= 0)) {
        error.value = '비중은 0보다 큰 숫자로 입력해 주세요.';
        return;
    }
    if (holdings.value.some((item) => !validAlertPct(Number(item.alertPct)))) {
        error.value = '급변 기준은 1~30% 사이, 0.5 단위로 입력해 주세요.';
        return;
    }
    if (total.value > 100) {
        error.value = '비중 합이 100%를 넘습니다. 합을 100 이하로 맞춰 주세요.';
        return;
    }
    const portfolio = {
        holdings: holdings.value.map((item) => ({ code: item.code, weight: Number(item.weight), alertPct: Number(item.alertPct) })),
        keywords: keywords.value,
        notificationsEnabled: notificationsEnabled.value,
    };
    try {
        await savePortfolio(portfolio);
    }
    catch {
        error.value = '포트폴리오를 저장하지 못했습니다. 다시 시도해 주세요.';
        return;
    }
    saved.value = true;
    // 알림 종목 구독을 새 포트폴리오에 맞춘다. 실패해도 저장은 끝난 상태다.
    if (portfolio.notificationsEnabled)
        void resumePush(await getAlertTargets(portfolio));
}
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
void {};
const __VLS_dotValueBindings = () => ({
    router: {},
    ready: {},
    failed: {},
    results: {},
    searchError: {},
    query: {},
    holdings: {},
    saved: {},
    keywords: {},
    error: {},
});
const __VLS_template = () => {
    const { router, ready, failed, results, searchError, query, holdings, saved, keywords, error } = __VLS_dotValueBindings();
    void {};
    /** @type {__VLS_StyleScopedClasses['results']} */ ;
    /** @type {__VLS_StyleScopedClasses['holdings']} */ ;
    /** @type {__VLS_StyleScopedClasses['holdings']} */ ;
    /** @type {__VLS_StyleScopedClasses['holdings']} */ ;
    /** @type {__VLS_StyleScopedClasses['holdings']} */ ;
    /** @type {__VLS_StyleScopedClasses['results']} */ ;
    /** @type {__VLS_StyleScopedClasses['holdings']} */ ;
    /** @type {__VLS_StyleScopedClasses['results']} */ ;
    /** @type {__VLS_StyleScopedClasses['chips']} */ ;
    /** @type {__VLS_StyleScopedClasses['chips']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "view" },
    });
    /** @type {__VLS_StyleScopedClasses['view']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.header, __VLS_intrinsics.header)({
        ...{ class: "bar" },
    });
    /** @type {__VLS_StyleScopedClasses['bar']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        ...{ onClick: (...[$event]) => {
                void $event;
                return (router.value.back());
                // @ts-ignore
                [router,];
            } },
        type: "button",
        ...{ class: "icon-btn" },
        'aria-label': "뒤로",
    });
    /** @type {__VLS_StyleScopedClasses['icon-btn']} */ ;
    const __VLS_0 = Icon;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new {}({
        // @ts-ignore
        name: "back",
    }));
    const __VLS_2 = __VLS_1({
        name: "back",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    __VLS_asFunctionalElement1(__VLS_intrinsics.h1, __VLS_intrinsics.h1)({});
    if (!ready.value) {
        const __VLS_5 = BrewStatus;
        // @ts-ignore
        const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new {}({
            // @ts-ignore
            kind: "roast",
        }));
        const __VLS_7 = __VLS_6({
            kind: "roast",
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
        __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
            ...{ onSubmit: (save) },
            ...{ class: "stack cascade" },
        });
        /** @type {__VLS_StyleScopedClasses['stack']} */ ;
        /** @type {__VLS_StyleScopedClasses['cascade']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "note" },
        });
        /** @type {__VLS_StyleScopedClasses['note']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            ...{ class: "field" },
        });
        /** @type {__VLS_StyleScopedClasses['field']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "sr-only" },
        });
        /** @type {__VLS_StyleScopedClasses['sr-only']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
            ...{ onInput: (search) },
            type: "search",
            placeholder: "이름, 별칭, 종목코드",
            autocomplete: "off",
        });
        (query.value);
        if (results.value.length) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
                ...{ class: "results" },
            });
            /** @type {__VLS_StyleScopedClasses['results']} */ ;
            const __VLS_10 = __VLS_tryAsConstant((results.value));
            for (const [stock] of __VLS_vFor(__VLS_nonNull(__VLS_10))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                    key: (stock.code),
                });
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
                (stock.name);
                __VLS_asFunctionalElement1(__VLS_intrinsics.small, __VLS_intrinsics.small)({});
                (stock.code);
                if (stock.alertMonitored === false) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.small, __VLS_intrinsics.small)({
                        ...{ class: "no-alert" },
                        title: "실시간 감시 대상이 아니라 급변 알림이 오지 않습니다",
                    });
                    /** @type {__VLS_StyleScopedClasses['no-alert']} */ ;
                }
                __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                    ...{ onClick: (...[$event]) => {
                            void $event;
                            if (!!(!ready.value))
                                throw 0;
                            if (!!(failed.value))
                                throw 0;
                            if (!(results.value.length))
                                throw 0;
                            return (connect(stock));
                            // @ts-ignore
                            [ready, failed, query, results, results,];
                        } },
                    type: "button",
                    disabled: (connected(stock.code)),
                });
                (connected(stock.code) ? '연결됨' : '연결');
            }
        }
        if (searchError.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "error" },
                role: "alert",
            });
            /** @type {__VLS_StyleScopedClasses['error']} */ ;
            (searchError.value);
        }
        else if (query.value.trim() && !results.value.length) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "note" },
                role: "status",
            });
            /** @type {__VLS_StyleScopedClasses['note']} */ ;
        }
        if (holdings.value.length) {
            const __VLS_11 = ConnectionMap;
            // @ts-ignore
            const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new {}({
                // @ts-ignore
                heading: "h2",
                // @ts-ignore
                layout: "row",
                // @ts-ignore
                note: "이 기기에 적어 둔 종목입니다.",
                // @ts-ignore
                items: (holdings.value.map((item) => ({ key: item.code, label: item.name }))),
            }));
            const __VLS_13 = __VLS_12({
                heading: "h2",
                layout: "row",
                note: "이 기기에 적어 둔 종목입니다.",
                items: (holdings.value.map((item) => ({ key: item.code, label: item.name }))),
            }, ...__VLS_functionalComponentArgsRest(__VLS_12));
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({});
        if (!holdings.value.length) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "note" },
            });
            /** @type {__VLS_StyleScopedClasses['note']} */ ;
        }
        let __VLS_16;
        /** @ts-ignore @type { | typeof __VLS_components.TransitionGroup | typeof __VLS_components.TransitionGroup} */
        TransitionGroup;
        // @ts-ignore
        const __VLS_17 = __VLS_asFunctionalComponent1(__VLS_16, new {}({
            // @ts-ignore
            name: "list",
            // @ts-ignore
            tag: "ul",
            // @ts-ignore
            ...{ class: "holdings" },
        }));
        const __VLS_18 = __VLS_17({
            name: "list",
            tag: "ul",
            ...{ class: "holdings" },
        }, ...__VLS_functionalComponentArgsRest(__VLS_17));
        /** @type {__VLS_StyleScopedClasses['holdings']} */ ;
        var __VLS_19;
        const { default: __VLS_21 } = __VLS_nonNull(__VLS_19.slots);
        const __VLS_22 = __VLS_tryAsConstant((holdings.value));
        for (const [holding] of __VLS_vFor(__VLS_nonNull(__VLS_22))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (holding.code),
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "who" },
            });
            /** @type {__VLS_StyleScopedClasses['who']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.strong, __VLS_intrinsics.strong)({});
            (holding.name);
            __VLS_asFunctionalElement1(__VLS_intrinsics.small, __VLS_intrinsics.small)({});
            (holding.code);
            __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({});
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "sr-only" },
            });
            /** @type {__VLS_StyleScopedClasses['sr-only']} */ ;
            (holding.name);
            __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
                ...{ onInput: (...[$event]) => {
                        void $event;
                        if (!!(!ready.value))
                            throw 0;
                        if (!!(failed.value))
                            throw 0;
                        return (saved.value = false);
                        // @ts-ignore
                        [searchError, searchError, query, results, holdings, holdings, holdings, holdings, saved,];
                    } },
                ...{ class: "num" },
                type: "number",
                min: "1",
                max: "100",
                inputmode: "numeric",
            });
            (holding.weight);
            /** @type {__VLS_StyleScopedClasses['num']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
            __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
                ...{ class: "alert" },
                title: (`${holding.name}이(가) 전일 대비 이만큼 움직이면 알립니다`),
            });
            /** @type {__VLS_StyleScopedClasses['alert']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "tag" },
                'aria-hidden': "true",
            });
            /** @type {__VLS_StyleScopedClasses['tag']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "sr-only" },
            });
            /** @type {__VLS_StyleScopedClasses['sr-only']} */ ;
            (holding.name);
            __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
                ...{ onInput: (...[$event]) => {
                        void $event;
                        if (!!(!ready.value))
                            throw 0;
                        if (!!(failed.value))
                            throw 0;
                        return (saved.value = false);
                        // @ts-ignore
                        [saved,];
                    } },
                ...{ class: "num" },
                type: "number",
                min: "1",
                max: "30",
                step: "0.5",
                inputmode: "decimal",
            });
            (holding.alertPct);
            /** @type {__VLS_StyleScopedClasses['num']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
            __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                ...{ onClick: (...[$event]) => {
                        void $event;
                        if (!!(!ready.value))
                            throw 0;
                        if (!!(failed.value))
                            throw 0;
                        return (disconnect(holding.code));
                    } },
                type: "button",
            });
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "note" },
        });
        /** @type {__VLS_StyleScopedClasses['note']} */ ;
        (__VLS_unwrap(DEFAULT_ALERT_PCT, {})[0]);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "note num" },
        });
        /** @type {__VLS_StyleScopedClasses['note']} */ ;
        /** @type {__VLS_StyleScopedClasses['num']} */ ;
        (__VLS_unwrap(total, {})[0]);
        if (__VLS_unwrap(total, {})[0] < 100) {
            (100 - __VLS_unwrap(total, {})[0]);
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({});
        if (!keywords.value.length) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "note" },
            });
            /** @type {__VLS_StyleScopedClasses['note']} */ ;
        }
        else {
            __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
                ...{ class: "chips" },
            });
            /** @type {__VLS_StyleScopedClasses['chips']} */ ;
            const __VLS_23 = __VLS_tryAsConstant((keywords.value));
            for (const [keyword] of __VLS_vFor(__VLS_nonNull(__VLS_23))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                    key: (keyword),
                });
                (keyword);
                // @ts-ignore
                [DEFAULT_ALERT_PCT, total, total, total, keywords, keywords,];
            }
        }
        let __VLS_24;
        /** @ts-ignore @type { | typeof __VLS_components.Transition | typeof __VLS_components.Transition} */
        Transition;
        // @ts-ignore
        const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new {}({
            // @ts-ignore
            name: "soft",
        }));
        const __VLS_26 = __VLS_25({
            name: "soft",
        }, ...__VLS_functionalComponentArgsRest(__VLS_25));
        var __VLS_27;
        const { default: __VLS_29 } = __VLS_nonNull(__VLS_27.slots);
        if (error.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "error" },
                role: "alert",
            });
            /** @type {__VLS_StyleScopedClasses['error']} */ ;
            (error.value);
        }
        // @ts-ignore
        [error, error,];
        let __VLS_30;
        /** @ts-ignore @type { | typeof __VLS_components.Transition | typeof __VLS_components.Transition} */
        Transition;
        // @ts-ignore
        const __VLS_31 = __VLS_asFunctionalComponent1(__VLS_30, new {}({
            // @ts-ignore
            name: "soft",
        }));
        const __VLS_32 = __VLS_31({
            name: "soft",
        }, ...__VLS_functionalComponentArgsRest(__VLS_31));
        var __VLS_33;
        const { default: __VLS_35 } = __VLS_nonNull(__VLS_33.slots);
        if (saved.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "note" },
                role: "status",
            });
            /** @type {__VLS_StyleScopedClasses['note']} */ ;
        }
        // @ts-ignore
        [saved,];
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            type: "submit",
            ...{ class: "primary" },
        });
        /** @type {__VLS_StyleScopedClasses['primary']} */ ;
    }
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
