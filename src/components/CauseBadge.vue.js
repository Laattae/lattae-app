import { causeLabel, scopeLabel } from '@/lib/format';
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
    /** @type {__VLS_StyleScopedClasses['scope']} */ ;
    /** @type {__VLS_StyleScopedClasses['scope']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "badges" },
    });
    /** @type {__VLS_StyleScopedClasses['badges']} */ ;
    if (__VLS_ctx.cause === 'unknown') {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "badge quiet" },
        });
        /** @type {__VLS_StyleScopedClasses['badge']} */ ;
        /** @type {__VLS_StyleScopedClasses['quiet']} */ ;
    }
    else {
        if (__VLS_ctx.scope) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "badge scope" },
                'data-scope': (__VLS_ctx.scope),
            });
            /** @type {__VLS_StyleScopedClasses['badge']} */ ;
            /** @type {__VLS_StyleScopedClasses['scope']} */ ;
            (__VLS_unwrap(scopeLabel, {})[0](__VLS_ctx.scope));
        }
        if (__VLS_ctx.scope !== 'market' && __VLS_ctx.scope !== 'theme') {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "badge" },
            });
            /** @type {__VLS_StyleScopedClasses['badge']} */ ;
            (__VLS_unwrap(causeLabel, {})[0](__VLS_ctx.cause));
        }
    }
    // @ts-ignore
    [cause, cause, scope, scope, scope, scope, scope, scopeLabel, causeLabel,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
