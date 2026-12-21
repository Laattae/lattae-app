import BrewMark from './BrewMark.vue';
const { defineProps, withDefaults, } = {};
const __VLS_props = withDefaults(defineProps(), { tone: 'light', label: '불러오는 중' });
const __VLS_defaults = { tone: 'light', label: '불러오는 중' };
void __VLS_defaults;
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
    /** @type {__VLS_StyleScopedClasses['status']} */ ;
    /** @type {__VLS_StyleScopedClasses['status']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "status" },
        role: "status",
        'data-tone': (__VLS_ctx.tone),
    });
    /** @type {__VLS_StyleScopedClasses['status']} */ ;
    const __VLS_0 = BrewMark;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new {}({
        // @ts-ignore
        kind: (__VLS_ctx.kind),
        // @ts-ignore
        tone: (__VLS_ctx.tone),
        // @ts-ignore
        motion: true,
        // @ts-ignore
        size: (112),
    }));
    const __VLS_2 = __VLS_1({
        kind: (__VLS_ctx.kind),
        tone: (__VLS_ctx.tone),
        motion: true,
        size: (112),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
    (__VLS_ctx.label);
    // @ts-ignore
    [tone, tone, kind, label,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
    props: {},
});
export default {};
