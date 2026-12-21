import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { getMoveDetail } from '@/api/lattae';
import { recordExplanation } from '@/api/explanation-events';
import BrewMark from '@/components/BrewMark.vue';
import BrewStatus from '@/components/BrewStatus.vue';
import CauseBadge from '@/components/CauseBadge.vue';
import ChangePct from '@/components/ChangePct.vue';
import ConnectionMap from '@/components/ConnectionMap.vue';
import Disclaimer from '@/components/Disclaimer.vue';
import Icon from '@/components/Icon.vue';
import { UNKNOWN_LINE, formatPrice, formatWhen, stageOf } from '@/lib/format';
import { byImportance } from '@/lib/sources';
const route = useRoute();
const router = useRouter();
const move = ref(null);
const ready = ref(false);
const failed = ref(false);
const vote = ref(null);
const moveId = computed(() => (typeof route.params.id === 'string' ? route.params.id : ''));
const sources = computed(() => byImportance(move.value?.sources ?? []));
// 원인 단계(ADR 0044). 상세는 '왜 이 추론인가'를 보여 주고, 최근접 추론이 최종이 아닌 이유는 마지막 한 줄로만 가볍게 둔다
const stage = computed(() => (move.value ? stageOf(move.value) : 'nearest'));
const isFinalNote = (line) => !!line && line.includes('최종 추론');
const why = computed(() => {
    const lines = move.value?.details ?? [];
    return stage.value === 'nearest' && isFinalNote(lines.at(-1)) ? lines.slice(0, -1) : lines;
});
const finalNote = computed(() => {
    const last = move.value?.details.at(-1);
    return stage.value === 'nearest' && isFinalNote(last) ? last : null;
});
async function load() {
    ready.value = false;
    failed.value = false;
    try {
        move.value = await getMoveDetail(moveId.value);
        vote.value = null;
        // 실제 설명의 화면 노출을 기록한다.
        if (move.value)
            recordExplanation(move.value, 'impression');
    }
    catch {
        failed.value = true;
    }
    finally {
        ready.value = true;
    }
}
function openEvidence(id) {
    if (move.value)
        recordExplanation(move.value, 'evidence_click', { evidenceId: id });
}
/** 도움 됨/안 됨(같은 버튼을 다시 누르면 취소). 사용자 평가이고 설명이 사실로 맞는지의 정답은 아니다. */
function rate(next) {
    if (!move.value)
        return;
    vote.value = vote.value === next ? null : next;
    recordExplanation(move.value, 'feedback', { value: vote.value ?? 'none' });
}
watch(moveId, load, { immediate: true });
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
    move: {},
    STAGE_LABEL: {},
    why: {},
    finalNote: {},
    sources: {},
    ROLE_LABEL: {},
    vote: {},
});
const __VLS_template = () => {
    const { router, ready, failed, move, STAGE_LABEL, why, finalNote, sources, ROLE_LABEL, vote } = __VLS_dotValueBindings();
    void {};
    /** @type {__VLS_StyleScopedClasses['sources']} */ ;
    /** @type {__VLS_StyleScopedClasses['sources']} */ ;
    /** @type {__VLS_StyleScopedClasses['sources']} */ ;
    /** @type {__VLS_StyleScopedClasses['rate-buttons']} */ ;
    /** @type {__VLS_StyleScopedClasses['rate-buttons']} */ ;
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
    else if (!move.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "note pad" },
        });
        /** @type {__VLS_StyleScopedClasses['note']} */ ;
        /** @type {__VLS_StyleScopedClasses['pad']} */ ;
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.article, __VLS_intrinsics.article)({
            ...{ class: "stack cascade" },
        });
        /** @type {__VLS_StyleScopedClasses['stack']} */ ;
        /** @type {__VLS_StyleScopedClasses['cascade']} */ ;
        const __VLS_10 = BrewMark;
        // @ts-ignore
        const __VLS_11 = __VLS_asFunctionalComponent1(__VLS_10, new {}({
            // @ts-ignore
            ...{ class: "shot" },
            // @ts-ignore
            kind: "espresso",
            // @ts-ignore
            size: (88),
        }));
        const __VLS_12 = __VLS_11({
            ...{ class: "shot" },
            kind: "espresso",
            size: (88),
        }, ...__VLS_functionalComponentArgsRest(__VLS_11));
        /** @type {__VLS_StyleScopedClasses['shot']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "top" },
        });
        /** @type {__VLS_StyleScopedClasses['top']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({});
        (move.value.name);
        const __VLS_15 = CauseBadge;
        // @ts-ignore
        const __VLS_16 = __VLS_asFunctionalComponent1(__VLS_15, new {}({
            // @ts-ignore
            cause: (move.value.causeType),
            // @ts-ignore
            scope: (move.value.scope),
            // @ts-ignore
            stage: (__VLS_unwrap(stageOf, {})[0](move.value)),
        }));
        const __VLS_17 = __VLS_16({
            cause: (move.value.causeType),
            scope: (move.value.scope),
            stage: (__VLS_unwrap(stageOf, {})[0](move.value)),
        }, ...__VLS_functionalComponentArgsRest(__VLS_16));
        const __VLS_20 = ChangePct;
        // @ts-ignore
        const __VLS_21 = __VLS_asFunctionalComponent1(__VLS_20, new {}({
            // @ts-ignore
            value: (move.value.changePct),
            // @ts-ignore
            size: "lg",
        }));
        const __VLS_22 = __VLS_21({
            value: (move.value.changePct),
            size: "lg",
        }, ...__VLS_functionalComponentArgsRest(__VLS_21));
        if (move.value.close !== null) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "price num" },
            });
            /** @type {__VLS_StyleScopedClasses['price']} */ ;
            /** @type {__VLS_StyleScopedClasses['num']} */ ;
            (__VLS_unwrap(formatPrice, {})[0](move.value.close));
        }
        else {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "note" },
            });
            /** @type {__VLS_StyleScopedClasses['note']} */ ;
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "note" },
        });
        /** @type {__VLS_StyleScopedClasses['note']} */ ;
        (move.value.asOfLabel);
        if (move.value.weight !== null) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "note" },
            });
            /** @type {__VLS_StyleScopedClasses['note']} */ ;
            (move.value.weight);
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({});
        (STAGE_LABEL.value[__VLS_unwrap(stage, {})[0]]);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "lead" },
        });
        /** @type {__VLS_StyleScopedClasses['lead']} */ ;
        (move.value.summary ?? __VLS_unwrap(UNKNOWN_LINE, {})[0]);
        if (why.value.length) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.h4, __VLS_intrinsics.h4)({
                ...{ class: "why-title" },
            });
            /** @type {__VLS_StyleScopedClasses['why-title']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.ul, __VLS_intrinsics.ul)({
                ...{ class: "details" },
            });
            /** @type {__VLS_StyleScopedClasses['details']} */ ;
            const __VLS_25 = __VLS_tryAsConstant((why.value));
            for (const [line, i] of __VLS_vFor(__VLS_nonNull(__VLS_25))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                    key: (i),
                });
                (line);
                // @ts-ignore
                [ready, failed, move, move, move, move, move, move, move, move, move, move, move, move, stageOf, formatPrice, STAGE_LABEL, stage, UNKNOWN_LINE, why, why,];
            }
        }
        if (finalNote.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "note final-note" },
            });
            /** @type {__VLS_StyleScopedClasses['note']} */ ;
            /** @type {__VLS_StyleScopedClasses['final-note']} */ ;
            (finalNote.value);
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.small, __VLS_intrinsics.small)({
            ...{ class: "note" },
        });
        /** @type {__VLS_StyleScopedClasses['note']} */ ;
        if (!sources.value.length) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "note" },
            });
            /** @type {__VLS_StyleScopedClasses['note']} */ ;
        }
        else {
            __VLS_asFunctionalElement1(__VLS_intrinsics.ol, __VLS_intrinsics.ol)({
                ...{ class: "sources" },
            });
            /** @type {__VLS_StyleScopedClasses['sources']} */ ;
            const __VLS_26 = __VLS_tryAsConstant((sources.value));
            for (const [source] of __VLS_vFor(__VLS_nonNull(__VLS_26))) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                    key: (source.id),
                    'data-role': (source.role),
                });
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "role" },
                });
                /** @type {__VLS_StyleScopedClasses['role']} */ ;
                (ROLE_LABEL.value[source.role]);
                if (source.url) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.a, __VLS_intrinsics.a)({
                        ...{ onClick: (...[$event]) => {
                                void $event;
                                if (!!(!ready.value))
                                    throw 0;
                                if (!!(failed.value))
                                    throw 0;
                                if (!!(!move.value))
                                    throw 0;
                                if (!!(!sources.value.length))
                                    throw 0;
                                if (!(source.url))
                                    throw 0;
                                return (openEvidence(source.id));
                                // @ts-ignore
                                [finalNote, finalNote, sources, sources, ROLE_LABEL,];
                            } },
                        href: (source.url),
                        target: "_blank",
                        rel: "noopener noreferrer",
                    });
                    (source.title);
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        ...{ class: "sr-only" },
                    });
                    /** @type {__VLS_StyleScopedClasses['sr-only']} */ ;
                }
                else {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                        ...{ class: "title" },
                    });
                    /** @type {__VLS_StyleScopedClasses['title']} */ ;
                    (source.title);
                }
                if (source.reason) {
                    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                        ...{ class: "reason" },
                    });
                    /** @type {__VLS_StyleScopedClasses['reason']} */ ;
                    (source.reason);
                }
                __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                    ...{ class: "note" },
                });
                /** @type {__VLS_StyleScopedClasses['note']} */ ;
                (source.publisher);
                (__VLS_unwrap(formatWhen, {})[0](source.publishedAt));
                // @ts-ignore
                [formatWhen,];
            }
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            ...{ class: "rate" },
            'aria-label': "설명 평가",
        });
        /** @type {__VLS_StyleScopedClasses['rate']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h3, __VLS_intrinsics.h3)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "rate-buttons" },
        });
        /** @type {__VLS_StyleScopedClasses['rate-buttons']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (...[$event]) => {
                    void $event;
                    if (!!(!ready.value))
                        throw 0;
                    if (!!(failed.value))
                        throw 0;
                    if (!!(!move.value))
                        throw 0;
                    return (rate('up'));
                } },
            type: "button",
            'aria-pressed': (vote.value === 'up'),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (...[$event]) => {
                    void $event;
                    if (!!(!ready.value))
                        throw 0;
                    if (!!(failed.value))
                        throw 0;
                    if (!!(!move.value))
                        throw 0;
                    return (rate('down'));
                    // @ts-ignore
                    [vote,];
                } },
            type: "button",
            'aria-pressed': (vote.value === 'down'),
        });
        if (vote.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "note" },
                role: "status",
            });
            /** @type {__VLS_StyleScopedClasses['note']} */ ;
        }
        if (move.value.related.length) {
            const __VLS_27 = ConnectionMap;
            // @ts-ignore
            const __VLS_28 = __VLS_asFunctionalComponent1(__VLS_27, new {}({
                // @ts-ignore
                hub: (move.value.name),
                // @ts-ignore
                note: "방향이 같다는 뜻입니다. 원인이 같다는 뜻은 아닙니다.",
                // @ts-ignore
                items: (move.value.related.map((item) => ({ key: item.code, label: item.name, to: item.moveId ? `/moves/${item.moveId}` : null }))),
            }));
            const __VLS_29 = __VLS_28({
                hub: (move.value.name),
                note: "방향이 같다는 뜻입니다. 원인이 같다는 뜻은 아닙니다.",
                items: (move.value.related.map((item) => ({ key: item.code, label: item.name, to: item.moveId ? `/moves/${item.moveId}` : null }))),
            }, ...__VLS_functionalComponentArgsRest(__VLS_28));
        }
    }
    const __VLS_32 = Disclaimer;
    // @ts-ignore
    const __VLS_33 = __VLS_asFunctionalComponent1(__VLS_32, new {}({}));
    const __VLS_34 = __VLS_33({}, ...__VLS_functionalComponentArgsRest(__VLS_33));
    // @ts-ignore
    [vote, vote, move, move, move,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
