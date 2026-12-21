import { computed, onMounted, ref, watch } from 'vue';
import { getStocks, savePortfolio } from '@/api/lattae';
import { marketClient } from '@/api/market';
import ChangePct from '@/components/ChangePct.vue';
import { formatPct } from '@/lib/format';
import { stockDisplayName } from '@/lib/stock-name';
import { asOfLabel, breadth, groupsForKeyword, pickHeldGroups, pickSelectedGroups, toggleGroupKeyword, trendLabel, } from '@/lib/theme-status';
const { defineProps, defineEmits, } = {};
const MODE_KEY = 'lattae-theme-mode';
const LIMIT = 4;
const props = defineProps();
const emit = defineEmits();
const data = ref(null);
const failed = ref(false);
const names = ref({});
const stored = localStorage.getItem(MODE_KEY);
const mode = ref(stored === 'held' || stored === 'picked' ? stored : props.portfolio.holdings.length ? 'held' : 'picked');
const expanded = ref(false);
const editing = ref(false);
const saving = ref(false);
const saveError = ref('');
const codes = computed(() => props.portfolio.holdings.map((h) => h.code));
const groups = computed(() => data.value?.groups ?? []);
const held = computed(() => pickHeldGroups(groups.value, codes.value));
const picked = computed(() => pickSelectedGroups(groups.value, props.portfolio.keywords));
const rows = computed(() => mode.value === 'held'
    ? held.value.map((x) => ({ group: x.group, mine: x.held }))
    : picked.value.map((group) => ({ group, mine: [] })));
const shown = computed(() => (expanded.value ? rows.value : rows.value.slice(0, LIMIT)));
const choices = computed(() => [...groups.value].sort((a, b) => Number(b.kind === 'theme') - Number(a.kind === 'theme')));
const asOf = computed(() => asOfLabel(data.value?.asOf ?? null));
function isPicked(g) {
    return props.portfolio.keywords.some((k) => groupsForKeyword(groups.value, k).includes(g.key));
}
function setMode(next) {
    mode.value = next;
    expanded.value = false;
    editing.value = false;
    localStorage.setItem(MODE_KEY, next);
}
async function load(fresh = false) {
    failed.value = false;
    try {
        data.value = await marketClient.groups(fresh);
    }
    catch {
        failed.value = true;
    }
    const missing = codes.value.filter((c) => !names.value[c]);
    if (missing.length) {
        try {
            const found = await getStocks(missing);
            names.value = { ...names.value, ...Object.fromEntries(found.map((s) => [s.code, s.name])) };
        }
        catch { /* 이름을 확인할 수 없으면 미확인 상태를 표시한다. */ }
    }
}
async function toggle(g) {
    if (saving.value)
        return;
    saving.value = true;
    saveError.value = '';
    const next = { ...props.portfolio, keywords: toggleGroupKeyword(groups.value, props.portfolio.keywords, g) };
    try {
        await savePortfolio(next);
        emit('saved', next);
    }
    catch {
        saveError.value = '관심 테마를 저장하지 못했습니다. 다시 시도해 주세요.';
    }
    finally {
        saving.value = false;
    }
}
function leaderOf(g) {
    const list = g.avgPct >= 0 ? g.leadersUp : g.leadersDown;
    return list[0] ?? null;
}
function share(n, g) {
    return g.live ? `${(n / g.live) * 100}%` : '0%';
}
watch(() => props.refreshToken, () => { void load(true); });
onMounted(() => { void load(); });
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
    ...{},
};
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
    asOf: {},
    mode: {},
    data: {},
    failed: {},
    groups: {},
    codes: {},
    rows: {},
    editing: {},
    names: {},
    expanded: {},
    saveError: {},
});
const __VLS_template = () => {
    const { asOf, mode, data, failed, groups, codes, rows, editing, names, expanded, saveError } = __VLS_dotValueBindings();
    void {};
    /** @type {__VLS_StyleScopedClasses['card-head']} */ ;
    /** @type {__VLS_StyleScopedClasses['modes']} */ ;
    /** @type {__VLS_StyleScopedClasses['modes']} */ ;
    /** @type {__VLS_StyleScopedClasses['market']} */ ;
    /** @type {__VLS_StyleScopedClasses['market']} */ ;
    /** @type {__VLS_StyleScopedClasses['row']} */ ;
    /** @type {__VLS_StyleScopedClasses['row']} */ ;
    /** @type {__VLS_StyleScopedClasses['top']} */ ;
    /** @type {__VLS_StyleScopedClasses['kind']} */ ;
    /** @type {__VLS_StyleScopedClasses['seg']} */ ;
    /** @type {__VLS_StyleScopedClasses['seg']} */ ;
    /** @type {__VLS_StyleScopedClasses['seg']} */ ;
    /** @type {__VLS_StyleScopedClasses['seg']} */ ;
    /** @type {__VLS_StyleScopedClasses['seg']} */ ;
    /** @type {__VLS_StyleScopedClasses['seg']} */ ;
    /** @type {__VLS_StyleScopedClasses['facts']} */ ;
    /** @type {__VLS_StyleScopedClasses['live']} */ ;
    /** @type {__VLS_StyleScopedClasses['choice']} */ ;
    /** @type {__VLS_StyleScopedClasses['choice']} */ ;
    /** @type {__VLS_StyleScopedClasses['picker']} */ ;
    /** @type {__VLS_StyleScopedClasses['note']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ...{ class: "card themes" },
        'aria-labelledby': "themes-title",
    });
    /** @type {__VLS_StyleScopedClasses['card']} */ ;
    /** @type {__VLS_StyleScopedClasses['themes']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.header, __VLS_intrinsics.header)({
        ...{ class: "card-head" },
    });
    /** @type {__VLS_StyleScopedClasses['card-head']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
        id: "themes-title",
    });
    if (asOf.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "fresh" },
        });
        /** @type {__VLS_StyleScopedClasses['fresh']} */ ;
        (asOf.value);
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "modes" },
        role: "group",
        'aria-label': "테마 고르는 기준",
    });
    /** @type {__VLS_StyleScopedClasses['modes']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        ...{ onClick: (...[$event]) => {
                void $event;
                return (setMode('held'));
                // @ts-ignore
                [asOf, asOf,];
            } },
        type: "button",
        'aria-pressed': (mode.value === 'held'),
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        ...{ onClick: (...[$event]) => {
                void $event;
                return (setMode('picked'));
                // @ts-ignore
                [mode,];
            } },
        type: "button",
        'aria-pressed': (mode.value === 'picked'),
    });
    if (data.value && data.value.marketPct !== null) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "market" },
        });
        /** @type {__VLS_StyleScopedClasses['market']} */ ;
        const __VLS_0 = ChangePct;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new {}({
            // @ts-ignore
            value: (data.value.marketPct),
        }));
        const __VLS_2 = __VLS_1({
            value: (data.value.marketPct),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    }
    if (failed.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "note" },
            role: "alert",
        });
        /** @type {__VLS_StyleScopedClasses['note']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (...[$event]) => {
                    void $event;
                    if (!(failed.value))
                        throw 0;
                    return (load(true));
                    // @ts-ignore
                    [mode, data, data, data, failed,];
                } },
            type: "button",
            ...{ class: "text-btn" },
        });
        /** @type {__VLS_StyleScopedClasses['text-btn']} */ ;
    }
    else if (!data.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "note" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['note']} */ ;
    }
    else if (!groups.value.length) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "note" },
        });
        /** @type {__VLS_StyleScopedClasses['note']} */ ;
    }
    else {
        if (mode.value === 'held' && !codes.value.length) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "note" },
            });
            /** @type {__VLS_StyleScopedClasses['note']} */ ;
            let __VLS_5;
            /** @ts-ignore @type { | typeof __VLS_components.RouterLink | typeof __VLS_components.RouterLink} */
            RouterLink;
            // @ts-ignore
            const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new {}({
                // @ts-ignore
                to: "/holdings",
            }));
            const __VLS_7 = __VLS_6({
                to: "/holdings",
            }, ...__VLS_functionalComponentArgsRest(__VLS_6));
            var __VLS_8;
            const { default: __VLS_10 } = __VLS_nonNull(__VLS_8.slots);
            // @ts-ignore
            [data, groups, mode, codes,];
        }
        else if (mode.value === 'held' && !rows.value.length) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "note" },
            });
            /** @type {__VLS_StyleScopedClasses['note']} */ ;
        }
        else if (mode.value === 'picked' && !rows.value.length && !editing.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "note" },
            });
            /** @type {__VLS_StyleScopedClasses['note']} */ ;
        }
        if (rows.value.length) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
                ...{ class: "rows" },
            });
            /** @type {__VLS_StyleScopedClasses['rows']} */ ;
            const __VLS_11 = __VLS_tryAsConstant((__VLS_unwrap(shown, {})[0]));
            for (const [{ group, mine }] of __VLS_vFor(__VLS_nonNull(__VLS_11))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                    key: (group.key),
                    ...{ class: "row" },
                });
                /** @type {__VLS_StyleScopedClasses['row']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    ...{ class: "top" },
                });
                /** @type {__VLS_StyleScopedClasses['top']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "kind" },
                    'data-kind': (group.kind),
                });
                /** @type {__VLS_StyleScopedClasses['kind']} */ ;
                (group.kind === 'theme' ? '테마' : '업종');
                __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({});
                (group.name);
                const __VLS_12 = ChangePct;
                // @ts-ignore
                const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new {}({
                    // @ts-ignore
                    ...{ class: "avg" },
                    // @ts-ignore
                    value: (group.avgPct),
                }));
                const __VLS_14 = __VLS_13({
                    ...{ class: "avg" },
                    value: (group.avgPct),
                }, ...__VLS_functionalComponentArgsRest(__VLS_13));
                /** @type {__VLS_StyleScopedClasses['avg']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                    ...{ class: "meter" },
                    role: "img",
                    'aria-label': (`체결 ${group.live}종목 중 상승 ${__VLS_unwrap(breadth, {})[0](group).up}, 보합 ${__VLS_unwrap(breadth, {})[0](group).flat}, 하락 ${__VLS_unwrap(breadth, {})[0](group).down}`),
                });
                /** @type {__VLS_StyleScopedClasses['meter']} */ ;
                if (__VLS_unwrap(breadth, {})[0](group).up) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        ...{ class: "seg up" },
                        ...{ style: ({ flexBasis: share(__VLS_unwrap(breadth, {})[0](group).up, group) }) },
                    });
                    /** @type {__VLS_StyleScopedClasses['seg']} */ ;
                    /** @type {__VLS_StyleScopedClasses['up']} */ ;
                }
                if (__VLS_unwrap(breadth, {})[0](group).flat) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        ...{ class: "seg flat" },
                        ...{ style: ({ flexBasis: share(__VLS_unwrap(breadth, {})[0](group).flat, group) }) },
                    });
                    /** @type {__VLS_StyleScopedClasses['seg']} */ ;
                    /** @type {__VLS_StyleScopedClasses['flat']} */ ;
                }
                if (__VLS_unwrap(breadth, {})[0](group).down) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        ...{ class: "seg down" },
                        ...{ style: ({ flexBasis: share(__VLS_unwrap(breadth, {})[0](group).down, group) }) },
                    });
                    /** @type {__VLS_StyleScopedClasses['seg']} */ ;
                    /** @type {__VLS_StyleScopedClasses['down']} */ ;
                }
                __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                    ...{ class: "facts" },
                });
                /** @type {__VLS_StyleScopedClasses['facts']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "trend" },
                });
                /** @type {__VLS_StyleScopedClasses['trend']} */ ;
                (__VLS_unwrap(trendLabel, {})[0](group));
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
                (__VLS_unwrap(breadth, {})[0](group).up);
                (__VLS_unwrap(breadth, {})[0](group).flat);
                (__VLS_unwrap(breadth, {})[0](group).down);
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
                (__VLS_unwrap(formatPct, {})[0](group.relPct).replace('%', '%p'));
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
                (__VLS_unwrap(formatPct, {})[0](group.avg5mPct).replace('%', '%p'));
                if (mine.length) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                        ...{ class: "mine" },
                    });
                    /** @type {__VLS_StyleScopedClasses['mine']} */ ;
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        ...{ class: "lead" },
                    });
                    /** @type {__VLS_StyleScopedClasses['lead']} */ ;
                    const __VLS_17 = __VLS_tryAsConstant((mine));
                    for (const [m] of __VLS_vFor(__VLS_nonNull(__VLS_17))) {
                        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                            key: (m.code),
                            ...{ class: "stock" },
                        });
                        /** @type {__VLS_StyleScopedClasses['stock']} */ ;
                        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                            title: (m.code),
                        });
                        (__VLS_unwrap(stockDisplayName, {})[0](m.code, names.value[m.code]));
                        if (m.changePct !== null) {
                            const __VLS_18 = ChangePct;
                            // @ts-ignore
                            const __VLS_19 = __VLS_asFunctionalComponent1(__VLS_18, new {}({
                                // @ts-ignore
                                value: (m.changePct),
                            }));
                            const __VLS_20 = __VLS_19({
                                value: (m.changePct),
                            }, ...__VLS_functionalComponentArgsRest(__VLS_19));
                        }
                        // @ts-ignore
                        [mode, mode, rows, rows, rows, editing, shown, breadth, breadth, breadth, breadth, breadth, breadth, breadth, breadth, breadth, breadth, breadth, breadth, trendLabel, formatPct, formatPct, stockDisplayName, names,];
                    }
                }
                else if (leaderOf(group)) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                        ...{ class: "mine" },
                    });
                    /** @type {__VLS_StyleScopedClasses['mine']} */ ;
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        ...{ class: "lead" },
                    });
                    /** @type {__VLS_StyleScopedClasses['lead']} */ ;
                    (group.avgPct >= 0 ? '상승 1위' : '하락 1위');
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        ...{ class: "stock" },
                    });
                    /** @type {__VLS_StyleScopedClasses['stock']} */ ;
                    (__VLS_unwrap(stockDisplayName, {})[0](leaderOf(group).code, leaderOf(group).name));
                    const __VLS_23 = ChangePct;
                    // @ts-ignore
                    const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new {}({
                        // @ts-ignore
                        value: (leaderOf(group).changePct),
                    }));
                    const __VLS_25 = __VLS_24({
                        value: (leaderOf(group).changePct),
                    }, ...__VLS_functionalComponentArgsRest(__VLS_24));
                }
                if (group.live < group.members) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                        ...{ class: "live" },
                    });
                    /** @type {__VLS_StyleScopedClasses['live']} */ ;
                    (group.members);
                    (group.live);
                }
                // @ts-ignore
                [stockDisplayName,];
            }
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "actions" },
        });
        /** @type {__VLS_StyleScopedClasses['actions']} */ ;
        if (rows.value.length > __VLS_unwrap(LIMIT, {})[0]) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                ...{ onClick: (...[$event]) => {
                        void $event;
                        if (!!(failed.value))
                            throw 0;
                        if (!!(!data.value))
                            throw 0;
                        if (!!(!groups.value.length))
                            throw 0;
                        if (!(rows.value.length > __VLS_unwrap(LIMIT, {})[0]))
                            throw 0;
                        return (expanded.value = !expanded.value);
                        // @ts-ignore
                        [rows, LIMIT, expanded, expanded,];
                    } },
                type: "button",
                ...{ class: "text-btn" },
            });
            /** @type {__VLS_StyleScopedClasses['text-btn']} */ ;
            (expanded.value ? '접기' : `${rows.value.length - __VLS_unwrap(LIMIT, {})[0]}개 더 보기`);
        }
        if (mode.value === 'picked') {
            __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                ...{ onClick: (...[$event]) => {
                        void $event;
                        if (!!(failed.value))
                            throw 0;
                        if (!!(!data.value))
                            throw 0;
                        if (!!(!groups.value.length))
                            throw 0;
                        if (!(mode.value === 'picked'))
                            throw 0;
                        return (editing.value = !editing.value);
                        // @ts-ignore
                        [expanded, rows, LIMIT, mode, editing, editing,];
                    } },
                type: "button",
                ...{ class: "text-btn" },
                'aria-expanded': (editing.value),
            });
            /** @type {__VLS_StyleScopedClasses['text-btn']} */ ;
            (editing.value ? '고르기 닫기' : '테마 고르기');
        }
        if (mode.value === 'picked' && editing.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "picker" },
                role: "group",
                'aria-label': "관심 테마 고르기",
            });
            /** @type {__VLS_StyleScopedClasses['picker']} */ ;
            const __VLS_28 = __VLS_tryAsConstant((__VLS_unwrap(choices, {})[0]));
            for (const [g] of __VLS_vFor(__VLS_nonNull(__VLS_28))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                    ...{ onClick: (...[$event]) => {
                            void $event;
                            if (!!(failed.value))
                                throw 0;
                            if (!!(!data.value))
                                throw 0;
                            if (!!(!groups.value.length))
                                throw 0;
                            if (!(mode.value === 'picked' && editing.value))
                                throw 0;
                            return (toggle(g));
                            // @ts-ignore
                            [editing, editing, editing, mode, choices,];
                        } },
                    key: (g.key),
                    type: "button",
                    ...{ class: "choice" },
                    'aria-pressed': (isPicked(g)),
                    disabled: (__VLS_unwrap(saving, {})[0]),
                });
                /** @type {__VLS_StyleScopedClasses['choice']} */ ;
                (g.name);
                // @ts-ignore
                [saving,];
            }
            if (saveError.value) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                    ...{ class: "note" },
                    role: "alert",
                });
                /** @type {__VLS_StyleScopedClasses['note']} */ ;
                (saveError.value);
            }
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "note" },
            });
            /** @type {__VLS_StyleScopedClasses['note']} */ ;
        }
    }
    // @ts-ignore
    [saveError, saveError,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeEmits: {},
    __typeProps: {},
});
export default {};
