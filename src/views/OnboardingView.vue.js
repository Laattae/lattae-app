import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { getAlertTargets, getPortfolio, getStocks, savePortfolio, searchStocks } from '@/api/lattae';
import Disclaimer from '@/components/Disclaimer.vue';
import Icon from '@/components/Icon.vue';
import { offerGuide } from '@/lib/install';
import { buildPortfolio, needsHomeScreen, POPULAR_CODES, submitLabel, togglePick } from '@/lib/onboarding';
import { resumePush } from '@/lib/push';
import { stockDisplayName } from '@/lib/stock-name';
// 회원가입 직후 화면: 지켜볼 종목을 고른다. 비중 · 키워드는 묻지 않는다(종목 연결 · 홈 관심 테마에서 고친다)
const router = useRouter();
const query = ref(''), results = ref([]), popular = ref([]);
const picks = ref([]), existing = ref(null);
const notify = ref(true), saving = ref(false), error = ref(''), searchError = ref('');
const editing = computed(() => existing.value !== null);
const homeScreenFirst = needsHomeScreen(navigator.userAgent, window.matchMedia?.('(display-mode: standalone)').matches ?? false);
const label = computed(() => submitLabel(picks.value.length, editing.value));
const picked = (code) => picks.value.some((p) => p.code === code);
const suggestions = computed(() => popular.value.filter((s) => !picked(s.code)));
let searchRequest = 0;
async function search() {
    const request = ++searchRequest;
    searchError.value = '';
    if (!query.value.trim()) {
        results.value = [];
        return;
    }
    try {
        const found = await searchStocks(query.value);
        if (request === searchRequest)
            results.value = found;
    }
    catch {
        if (request === searchRequest) {
            results.value = [];
            searchError.value = '검색하지 못했습니다. 다시 입력해 주세요.';
        }
    }
}
function toggle(stock) {
    picks.value = togglePick(picks.value, { code: stock.code, name: stock.name, alertMonitored: stock.alertMonitored });
    query.value = '';
    results.value = [];
}
async function askPermission() {
    if (!notify.value || homeScreenFirst || !('Notification' in window))
        return false;
    if (Notification.permission === 'granted')
        return true;
    return (await Notification.requestPermission()) === 'granted';
}
async function save() {
    if (!picks.value.length || saving.value)
        return;
    saving.value = true;
    error.value = '';
    try {
        // 알림 권한은 버튼을 누른 이 순간에만 물을 수 있다(브라우저 규칙)
        const allowed = await askPermission();
        const portfolio = buildPortfolio(picks.value, existing.value, allowed || (editing.value && existing.value.notificationsEnabled));
        await savePortfolio(portfolio);
        if (portfolio.notificationsEnabled)
            void resumePush(await getAlertTargets(portfolio));
        await router.push('/home');
        if (!editing.value)
            offerGuide(); // 처음 고른 직후에만 휴대폰 앱 설치를 안내한다
    }
    catch {
        error.value = '저장하지 못했습니다. 다시 눌러 주세요.';
    }
    finally {
        saving.value = false;
    }
}
onMounted(async () => {
    try {
        popular.value = await getStocks(POPULAR_CODES);
    }
    catch { /* 많이 찾는 종목이 없어도 검색으로 고른다 */ }
    try {
        const mine = await getPortfolio();
        if (!mine)
            return;
        existing.value = mine;
        const names = new Map((await getStocks(mine.holdings.map((h) => h.code))).map((s) => [s.code, s]));
        picks.value = mine.holdings.map((h) => ({ code: h.code, name: stockDisplayName(h.code, names.get(h.code)?.name),
            alertMonitored: names.get(h.code)?.alertMonitored }));
    }
    catch {
        error.value = '저장된 종목을 불러오지 못했습니다.';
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
    suggestions: {},
    picks: {},
    homeScreenFirst: {},
    error: {},
    saving: {},
});
const __VLS_template = () => {
    const { editing, results, searchError, query, suggestions, picks, homeScreenFirst, error, saving } = __VLS_dotValueBindings();
    void {};
    /** @type {__VLS_StyleScopedClasses['hero']} */ ;
    /** @type {__VLS_StyleScopedClasses['finder']} */ ;
    /** @type {__VLS_StyleScopedClasses['finder']} */ ;
    /** @type {__VLS_StyleScopedClasses['finder']} */ ;
    /** @type {__VLS_StyleScopedClasses['results']} */ ;
    /** @type {__VLS_StyleScopedClasses['results']} */ ;
    /** @type {__VLS_StyleScopedClasses['picked']} */ ;
    /** @type {__VLS_StyleScopedClasses['name']} */ ;
    /** @type {__VLS_StyleScopedClasses['results']} */ ;
    /** @type {__VLS_StyleScopedClasses['plus']} */ ;
    /** @type {__VLS_StyleScopedClasses['chips']} */ ;
    /** @type {__VLS_StyleScopedClasses['chips']} */ ;
    /** @type {__VLS_StyleScopedClasses['picked']} */ ;
    /** @type {__VLS_StyleScopedClasses['notify']} */ ;
    /** @type {__VLS_StyleScopedClasses['error']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "view onboarding" },
    });
    /** @type {__VLS_StyleScopedClasses['view']} */ ;
    /** @type {__VLS_StyleScopedClasses['onboarding']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.header, __VLS_intrinsics.header)({
        ...{ class: "bar" },
    });
    /** @type {__VLS_StyleScopedClasses['bar']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h1, __VLS_intrinsics.h1)({
        ...{ class: "mark" },
    });
    /** @type {__VLS_StyleScopedClasses['mark']} */ ;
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
        ...{ class: "body" },
    });
    /** @type {__VLS_StyleScopedClasses['body']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "hero" },
    });
    /** @type {__VLS_StyleScopedClasses['hero']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
        ...{ class: "finder" },
    });
    /** @type {__VLS_StyleScopedClasses['finder']} */ ;
    const __VLS_6 = Icon;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new {}({
        // @ts-ignore
        name: "search",
    }));
    const __VLS_8 = __VLS_7({
        name: "search",
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "sr-only" },
    });
    /** @type {__VLS_StyleScopedClasses['sr-only']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
        ...{ onInput: (search) },
        type: "search",
        placeholder: "종목명이나 코드",
        autocomplete: "off",
        enterkeyhint: "search",
    });
    (query.value);
    if (results.value.length) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
            ...{ class: "results" },
            'aria-label': "검색 결과",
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
                        return (toggle(stock));
                        // @ts-ignore
                        [query, results, results,];
                    } },
                type: "button",
                'aria-pressed': (__VLS_unwrap(picked, {})[0](stock.code)),
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "name" },
            });
            /** @type {__VLS_StyleScopedClasses['name']} */ ;
            (stock.name);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "code" },
            });
            /** @type {__VLS_StyleScopedClasses['code']} */ ;
            (stock.code);
            if (stock.alertMonitored === false) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "tag" },
                    title: "실시간 감시 대상이 아니라 급변 알림이 오지 않습니다",
                });
                /** @type {__VLS_StyleScopedClasses['tag']} */ ;
            }
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "plus" },
                'aria-hidden': "true",
            });
            /** @type {__VLS_StyleScopedClasses['plus']} */ ;
            (__VLS_unwrap(picked, {})[0](stock.code) ? '✓' : '+');
            // @ts-ignore
            [picked, picked,];
        }
    }
    else if (searchError.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "note" },
            role: "alert",
        });
        /** @type {__VLS_StyleScopedClasses['note']} */ ;
        (searchError.value);
    }
    else if (query.value.trim()) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "note" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['note']} */ ;
    }
    if (!query.value.trim() && suggestions.value.length) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            ...{ class: "quick" },
            'aria-labelledby': "quick-title",
        });
        /** @type {__VLS_StyleScopedClasses['quick']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({
            id: "quick-title",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "chips" },
        });
        /** @type {__VLS_StyleScopedClasses['chips']} */ ;
        const __VLS_12 = __VLS_tryAsConstant((suggestions.value));
        for (const [stock] of __VLS_vFor(__VLS_nonNull(__VLS_12))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                ...{ onClick: (...[$event]) => {
                        void $event;
                        if (!(!query.value.trim() && suggestions.value.length))
                            throw 0;
                        return (toggle(stock));
                        // @ts-ignore
                        [searchError, searchError, query, query, suggestions, suggestions,];
                    } },
                key: (stock.code),
                type: "button",
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                'aria-hidden': "true",
            });
            (stock.name);
        }
    }
    if (picks.value.length) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            ...{ class: "picked" },
            'aria-labelledby': "picked-title",
        });
        /** @type {__VLS_StyleScopedClasses['picked']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({
            id: "picked-title",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "num" },
        });
        /** @type {__VLS_StyleScopedClasses['num']} */ ;
        (picks.value.length);
        let __VLS_13;
        /** @ts-ignore @type { | typeof __VLS_components.TransitionGroup | typeof __VLS_components.TransitionGroup} */
        TransitionGroup;
        // @ts-ignore
        const __VLS_14 = __VLS_asFunctionalComponent1(__VLS_13, new {}({
            // @ts-ignore
            name: "list",
            // @ts-ignore
            tag: "ul",
        }));
        const __VLS_15 = __VLS_14({
            name: "list",
            tag: "ul",
        }, ...__VLS_functionalComponentArgsRest(__VLS_14));
        var __VLS_16;
        const { default: __VLS_18 } = __VLS_nonNull(__VLS_16.slots);
        const __VLS_19 = __VLS_tryAsConstant((picks.value));
        for (const [p] of __VLS_vFor(__VLS_nonNull(__VLS_19))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (p.code),
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "name" },
            });
            /** @type {__VLS_StyleScopedClasses['name']} */ ;
            (p.name);
            if (p.alertMonitored === false) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "tag" },
                });
                /** @type {__VLS_StyleScopedClasses['tag']} */ ;
            }
            __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                ...{ onClick: (...[$event]) => {
                        void $event;
                        if (!(picks.value.length))
                            throw 0;
                        return (toggle(p));
                        // @ts-ignore
                        [picks, picks, picks,];
                    } },
                type: "button",
                ...{ class: "remove" },
                'aria-label': (`${p.name} 빼기`),
            });
            /** @type {__VLS_StyleScopedClasses['remove']} */ ;
        }
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "dock" },
    });
    /** @type {__VLS_StyleScopedClasses['dock']} */ ;
    if (!homeScreenFirst.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.label, __VLS_intrinsics.label)({
            ...{ class: "notify" },
        });
        /** @type {__VLS_StyleScopedClasses['notify']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.input)({
            type: "checkbox",
        });
        (__VLS_unwrap(notify, {})[0]);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "note" },
        });
        /** @type {__VLS_StyleScopedClasses['note']} */ ;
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
        disabled: (!picks.value.length || saving.value),
    });
    /** @type {__VLS_StyleScopedClasses['primary']} */ ;
    (saving.value ? '저장하는 중' : __VLS_unwrap(label, {})[0]);
    const __VLS_20 = Disclaimer;
    // @ts-ignore
    const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new {}({}));
    const __VLS_22 = __VLS_21({}, ...__VLS_functionalComponentArgsRest(__VLS_21));
    // @ts-ignore
    [homeScreenFirst, notify, error, error, picks, saving, saving, label,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
