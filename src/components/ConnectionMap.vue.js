import BrewMark from './BrewMark.vue';
const { defineProps, withDefaults, } = {};
const __VLS_props = withDefaults(defineProps(), { heading: 'h3', layout: 'stack' });
const __VLS_defaults = { heading: 'h3', layout: 'stack' };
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
    /** @type {__VLS_StyleScopedClasses['map']} */ ;
    /** @type {__VLS_StyleScopedClasses['map']} */ ;
    /** @type {__VLS_StyleScopedClasses['note']} */ ;
    /** @type {__VLS_StyleScopedClasses['map']} */ ;
    /** @type {__VLS_StyleScopedClasses['map']} */ ;
    /** @type {__VLS_StyleScopedClasses['map']} */ ;
    /** @type {__VLS_StyleScopedClasses['map']} */ ;
    /** @type {__VLS_StyleScopedClasses['map']} */ ;
    /** @type {__VLS_StyleScopedClasses['map']} */ ;
    /** @type {__VLS_StyleScopedClasses['map']} */ ;
    /** @type {__VLS_StyleScopedClasses['hub']} */ ;
    /** @type {__VLS_StyleScopedClasses['map']} */ ;
    /** @type {__VLS_StyleScopedClasses['map']} */ ;
    /** @type {__VLS_StyleScopedClasses['map']} */ ;
    /** @type {__VLS_StyleScopedClasses['map']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ...{ class: "map" },
        'data-layout': (__VLS_ctx.layout),
        'aria-label': "연결 지도",
    });
    /** @type {__VLS_StyleScopedClasses['map']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.header, __VLS_intrinsics.header)({});
    const __VLS_0 = BrewMark;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new {}({
        // @ts-ignore
        kind: "roast",
        // @ts-ignore
        size: (44),
    }));
    const __VLS_2 = __VLS_1({
        kind: "roast",
        size: (44),
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    const __VLS_5 = (__VLS_ctx.heading);
    // @ts-ignore
    const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new {}({}));
    const __VLS_7 = __VLS_6({}, ...__VLS_functionalComponentArgsRest(__VLS_6));
    var __VLS_8;
    const { default: __VLS_10 } = __VLS_nonNull(__VLS_8.slots);
    // @ts-ignore
    [layout, heading,];
    if (__VLS_ctx.note) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "note" },
        });
        /** @type {__VLS_StyleScopedClasses['note']} */ ;
        (__VLS_ctx.note);
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.ol, __VLS_intrinsics.ol)({});
    if (__VLS_ctx.hub) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            ...{ class: "hub" },
        });
        /** @type {__VLS_StyleScopedClasses['hub']} */ ;
        (__VLS_ctx.hub);
    }
    const __VLS_11 = __VLS_tryAsConstant((__VLS_ctx.items));
    for (const [item] of __VLS_vFor(__VLS_nonNull(__VLS_11))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
            key: (item.key),
        });
        if (item.to) {
            let __VLS_12;
            /** @ts-ignore @type { | typeof __VLS_components.RouterLink | typeof __VLS_components.RouterLink} */
            RouterLink;
            // @ts-ignore
            const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new {}({
                // @ts-ignore
                to: (item.to),
            }));
            const __VLS_14 = __VLS_13({
                to: (item.to),
            }, ...__VLS_functionalComponentArgsRest(__VLS_13));
            var __VLS_15;
            const { default: __VLS_17 } = __VLS_nonNull(__VLS_15.slots);
            (item.label);
            // @ts-ignore
            [note, note, hub, hub, items,];
        }
        else {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
            (item.label);
        }
    }
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
    props: {},
});
export default {};
