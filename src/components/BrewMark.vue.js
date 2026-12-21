import { computed } from 'vue';
const { defineProps, withDefaults, } = {};
const props = withDefaults(defineProps(), { tone: 'light', motion: false, size: 88 });
const src = computed(() => {
    if (props.kind === 'latte') {
        return props.tone === 'dark'
            ? '/transparent/lattae-transparent-ondark.svg'
            : '/transparent/lattae-transparent.svg';
    }
    const tone = props.tone === 'dark' ? '-ondark' : '';
    return `/transparent/lattae-${props.kind}-transparent${tone}.svg`;
});
const __VLS_defaults = { tone: 'light', motion: false, size: 88 };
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
    /** @type {__VLS_StyleScopedClasses['brew']} */ ;
    /** @type {__VLS_StyleScopedClasses['brew']} */ ;
    /** @type {__VLS_StyleScopedClasses['brew']} */ ;
    /** @type {__VLS_StyleScopedClasses['brew']} */ ;
    /** @type {__VLS_StyleScopedClasses['brew']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "brew" },
        'data-kind': (__VLS_ctx.kind),
        'data-motion': (__VLS_ctx.motion ? 'on' : 'off'),
        ...{ style: ({ '--brew': `${__VLS_ctx.size}px` }) },
        'aria-hidden': "true",
    });
    /** @type {__VLS_StyleScopedClasses['brew']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.img)({
        src: (__VLS_unwrap(src, {})[0]),
        alt: "",
    });
    // @ts-ignore
    [kind, motion, size, src,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
    props: {},
});
export default {};
