import CauseBadge from './CauseBadge.vue';
import ChangePct from './ChangePct.vue';
import { UNKNOWN_LINE, stageOf } from '@/lib/format';
const { defineProps, } = {};
const __VLS_props = defineProps();
const __VLS_ctx = {
    ...{},
    ...{},
    ...{},
};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
const __VLS_template = () => {
    void {};
    /** @type {__VLS_StyleScopedClasses['post']} */ ;
    /** @type {__VLS_StyleScopedClasses['post']} */ ;
    /** @type {__VLS_StyleScopedClasses['post']} */ ;
    /** @type {__VLS_StyleScopedClasses['top']} */ ;
    /** @type {__VLS_StyleScopedClasses['summary']} */ ;
    /** @type {__VLS_StyleScopedClasses['meta']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof __VLS_components.RouterLink | typeof __VLS_components.RouterLink} */
    RouterLink;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new {}({
        // @ts-ignore
        ...{ class: "post" },
        // @ts-ignore
        dataScope: (__VLS_ctx.move.scope ?? 'unknown'),
        // @ts-ignore
        to: (`/moves/${__VLS_ctx.move.id}`),
    }));
    const __VLS_2 = __VLS_1({
        ...{ class: "post" },
        dataScope: (__VLS_ctx.move.scope ?? 'unknown'),
        to: (`/moves/${__VLS_ctx.move.id}`),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    /** @type {__VLS_StyleScopedClasses['post']} */ ;
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "top" },
    });
    /** @type {__VLS_StyleScopedClasses['top']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "avatar" },
        'aria-hidden': "true",
    });
    /** @type {__VLS_StyleScopedClasses['avatar']} */ ;
    (__VLS_ctx.move.name.slice(0, 2));
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "who" },
    });
    /** @type {__VLS_StyleScopedClasses['who']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({});
    (__VLS_ctx.move.name);
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "meta" },
    });
    /** @type {__VLS_StyleScopedClasses['meta']} */ ;
    if (__VLS_ctx.move.weight !== null) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        (__VLS_ctx.move.weight);
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
    (__VLS_ctx.move.sources.length ? `근거 ${__VLS_ctx.move.sources.length}건` : '근거 없음');
    const __VLS_6 = CauseBadge;
    // @ts-ignore
    const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new {}({
        // @ts-ignore
        cause: (__VLS_ctx.move.causeType),
        // @ts-ignore
        scope: (__VLS_ctx.move.scope),
        // @ts-ignore
        stage: (__VLS_unwrap(stageOf, {})[0](__VLS_ctx.move)),
    }));
    const __VLS_8 = __VLS_7({
        cause: (__VLS_ctx.move.causeType),
        scope: (__VLS_ctx.move.scope),
        stage: (__VLS_unwrap(stageOf, {})[0](__VLS_ctx.move)),
    }, ...__VLS_functionalComponentArgsRest(__VLS_7));
    const __VLS_11 = ChangePct;
    // @ts-ignore
    const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new {}({
        // @ts-ignore
        value: (__VLS_ctx.move.changePct),
        // @ts-ignore
        size: "lg",
    }));
    const __VLS_13 = __VLS_12({
        value: (__VLS_ctx.move.changePct),
        size: "lg",
    }, ...__VLS_functionalComponentArgsRest(__VLS_12));
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "summary" },
    });
    /** @type {__VLS_StyleScopedClasses['summary']} */ ;
    (__VLS_ctx.move.summary ?? __VLS_unwrap(UNKNOWN_LINE, {})[0]);
    // @ts-ignore
    [move, move, move, move, move, move, move, move, move, move, move, move, move, stageOf, UNKNOWN_LINE,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
