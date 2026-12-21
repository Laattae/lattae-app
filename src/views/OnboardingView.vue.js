import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { getPortfolio, listKeywords, savePortfolio, getStocks, searchStocks } from '@/api/lattae';
import BrewMark from '@/components/BrewMark.vue';
import Disclaimer from '@/components/Disclaimer.vue';
import { DEFAULT_ALERT_PCT } from '@/types';
const router = useRouter();
const query = ref(''), error = ref(''), searchError = ref(''), pushNote = ref('');
const results = ref([]), holdings = ref([]), keywords = ref([]);
const notificationsEnabled = ref(false), editing = ref(false);
const options = listKeywords();
const total = computed(() => holdings.value.reduce((sum, item) => sum + (Number(item.weight) || 0), 0));
let searchRequest = 0;
async function search() {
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
function add(stock) {
    if (holdings.value.some(item => item.code === stock.code))
        return;
    holdings.value.push({ code: stock.code, name: stock.name, weight: 10, alertPct: DEFAULT_ALERT_PCT });
    query.value = '';
    results.value = [];
}
function remove(code) { holdings.value = holdings.value.filter(item => item.code !== code); }
function toggleKeyword(keyword) {
    keywords.value = keywords.value.includes(keyword)
        ? keywords.value.filter((item) => item !== keyword)
        : [...keywords.value, keyword];
}
async function askPush() {
    if (!('Notification' in window)) {
        notificationsEnabled.value = false;
        pushNote.value = '이 브라우저는 알림을 지원하지 않습니다. 알림함은 그대로 볼 수 있습니다.';
        return;
    }
    const result = await Notification.requestPermission();
    notificationsEnabled.value = result === 'granted';
    pushNote.value =
        result === 'granted'
            ? '알림을 받습니다. 급변 설명만 보냅니다.'
            : '알림을 받지 않습니다. 알림함은 그대로 볼 수 있습니다.';
}
async function persist(portfolio) {
    try {
        await savePortfolio(portfolio);
        await router.push('/home');
    }
    catch {
        error.value = '포트폴리오를 저장하지 못했습니다. 다시 시도해 주세요.';
    }
}
async function save() {
    error.value = '';
    if (!holdings.value.length) {
        error.value = '종목을 하나 이상 넣어 주세요.';
        return;
    }
    if (holdings.value.some((item) => !item.weight || item.weight <= 0)) {
        error.value = '비중은 0보다 큰 숫자로 입력해 주세요.';
        return;
    }
    if (total.value > 100) {
        error.value = '비중 합이 100%를 넘습니다. 합을 100 이하로 맞춰 주세요.';
        return;
    }
    await persist({
        holdings: holdings.value.map((item) => ({ code: item.code, weight: Number(item.weight), alertPct: Number(item.alertPct) })),
        keywords: keywords.value,
        notificationsEnabled: notificationsEnabled.value,
    });
}
onMounted(async () => {
    try {
        const existing = await getPortfolio();
        if (!existing)
            return;
        editing.value = true;
        keywords.value = [...existing.keywords];
        notificationsEnabled.value = existing.notificationsEnabled;
        const names = new Map((await getStocks(existing.holdings.map((holding) => holding.code))).map((stock) => [stock.code, stock.name]));
        holdings.value = existing.holdings.map(holding => ({ ...holding, name: names.get(holding.code) ?? holding.code }));
    }
    catch {
        error.value = '포트폴리오를 불러오지 못했습니다. 다시 시도해 주세요.';
    }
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
void {};
void {};
void {};
const __VLS_dotValueBindings = () => ({
    editing: {},
    results: {},
    searchError: {},
    query: {},
    keywords: {},
    pushNote: {},
    error: {},
});
const __VLS_template = () => {
    const { editing, results, searchError, query, keywords, pushNote, error } = __VLS_dotValueBindings();
    void {};
    /** @type {__VLS_StyleScopedClasses['results']} */ ;
    /** @type {__VLS_StyleScopedClasses['holdings']} */ ;
    /** @type {__VLS_StyleScopedClasses['holdings']} */ ;
    /** @type {__VLS_StyleScopedClasses['holdings']} */ ;
    /** @type {__VLS_StyleScopedClasses['holdings']} */ ;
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.h1, __VLS_intrinsics.h1)({
        ...{ class: "mark" },
    });
    /** @type {__VLS_StyleScopedClasses['mark']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "tagline" },
    });
    /** @type {__VLS_StyleScopedClasses['tagline']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "grow" },
    });
    /** @type {__VLS_StyleScopedClasses['grow']} */ ;
    if (editing.value) {
        let __VLS_0;
        /** @ts-ignore @type { | typeof __VLS_components.RouterLink | typeof __VLS_components.RouterLink} */
        RouterLink;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new {}({
            // @ts-ignore
            ...{ class: "text-btn" },
            // @ts-ignore
            to: "/home",
        }));
        const __VLS_2 = __VLS_1({
            ...{ class: "text-btn" },
            to: "/home",
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        /** @type {__VLS_StyleScopedClasses['text-btn']} */ ;
        var __VLS_3;
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        // @ts-ignore
        [editing,];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.form, __VLS_intrinsics.form)({
        ...{ onSubmit: (save) },
        ...{ class: "stack cascade" },
    });
    /** @type {__VLS_StyleScopedClasses['stack']} */ ;
    /** @type {__VLS_StyleScopedClasses['cascade']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "intro" },
    });
    /** @type {__VLS_StyleScopedClasses['intro']} */ ;
    const __VLS_6 = BrewMark;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new {}({
        // @ts-ignore
        kind: "roast",
        // @ts-ignore
        size: (88),
    }));
    const __VLS_8 = __VLS_7({
        kind: "roast",
        size: (88),
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "lead" },
    });
    /** @type {__VLS_StyleScopedClasses['lead']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "field" },
    });
    /** @type {__VLS_StyleScopedClasses['field']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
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
        const __VLS_11 = __VLS_tryAsConstant((results.value));
        for (const [stock] of __VLS_vFor(__VLS_nonNull(__VLS_11))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (stock.code),
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                ...{ onClick: (...[$event]) => {
                        void $event;
                        if (!(results.value.length))
                            throw 0;
                        return (add(stock));
                        // @ts-ignore
                        [query, results, results,];
                    } },
                type: "button",
            });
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
    let __VLS_12;
    /** @ts-ignore @type { | typeof __VLS_components.TransitionGroup | typeof __VLS_components.TransitionGroup} */
    TransitionGroup;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new {}({
        // @ts-ignore
        name: "list",
        // @ts-ignore
        tag: "ul",
        // @ts-ignore
        ...{ class: "holdings" },
    }));
    const __VLS_14 = __VLS_13({
        name: "list",
        tag: "ul",
        ...{ class: "holdings" },
    }, ...__VLS_functionalComponentArgsRest(__VLS_13));
    /** @type {__VLS_StyleScopedClasses['holdings']} */ ;
    var __VLS_15;
    const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
    const __VLS_18 = __VLS_tryAsConstant((__VLS_unwrap(holdings, {})[0]));
    for (const [holding] of __VLS_vFor(__VLS_nonNull(__VLS_18))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (holding.code),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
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
            ...{ class: "num" },
            type: "number",
            min: "1",
            max: "100",
            inputmode: "numeric",
        });
        (holding.weight);
        /** @type {__VLS_StyleScopedClasses['num']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (...[$event]) => {
                    void $event;
                    return (remove(holding.code));
                    // @ts-ignore
                    [searchError, searchError, query, results, holdings,];
                } },
            type: "button",
        });
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "note num" },
    });
    /** @type {__VLS_StyleScopedClasses['note']} */ ;
    /** @type {__VLS_StyleScopedClasses['num']} */ ;
    (__VLS_unwrap(total, {})[0]);
    if (__VLS_unwrap(total, {})[0] < 100) {
        (100 - __VLS_unwrap(total, {})[0]);
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.fieldset, __VLS_intrinsics.fieldset)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.legend, __VLS_intrinsics.legend)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "chips" },
    });
    /** @type {__VLS_StyleScopedClasses['chips']} */ ;
    const __VLS_19 = __VLS_tryAsConstant((__VLS_unwrap(options, {})[0]));
    for (const [keyword] of __VLS_vFor(__VLS_nonNull(__VLS_19))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (...[$event]) => {
                    void $event;
                    return (toggleKeyword(keyword));
                    // @ts-ignore
                    [total, total, total, options,];
                } },
            key: (keyword),
            type: "button",
            'aria-pressed': (keywords.value.includes(keyword)),
        });
        (keyword);
        // @ts-ignore
        [keywords,];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "note" },
    });
    /** @type {__VLS_StyleScopedClasses['note']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        ...{ onClick: (askPush) },
        type: "button",
        ...{ class: "ghost" },
    });
    /** @type {__VLS_StyleScopedClasses['ghost']} */ ;
    if (pushNote.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "note" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['note']} */ ;
        (pushNote.value);
    }
    if (error.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "error" },
            role: "alert",
        });
        /** @type {__VLS_StyleScopedClasses['error']} */ ;
        (error.value);
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        type: "submit",
        ...{ class: "primary" },
    });
    /** @type {__VLS_StyleScopedClasses['primary']} */ ;
    const __VLS_20 = Disclaimer;
    // @ts-ignore
    const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new {}({}));
    const __VLS_22 = __VLS_21({}, ...__VLS_functionalComponentArgsRest(__VLS_21));
    // @ts-ignore
    [pushNote, pushNote, error, error,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
