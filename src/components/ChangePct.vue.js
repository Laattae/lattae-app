import { computed } from 'vue';
import { changeDirection, formatPct, spokenChange } from '@/lib/format';
const { defineProps, } = {};
const props = defineProps();
const direction = computed(() => changeDirection(props.value));
const arrow = computed(() => (direction.value === 'up' ? '↑' : direction.value === 'down' ? '↓' : '→'));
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "chg num" },
        ...{ class: ([__VLS_unwrap(direction, {})[0], __VLS_ctx.size ?? 'md']) },
    });
    /** @type {__VLS_StyleScopedClasses['chg']} */ ;
    /** @type {__VLS_StyleScopedClasses['num']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "sr-only" },
    });
    /** @type {__VLS_StyleScopedClasses['sr-only']} */ ;
    (__VLS_unwrap(spokenChange, {})[0](__VLS_ctx.value));
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        'aria-hidden': "true",
    });
    (__VLS_unwrap(arrow, {})[0]);
    (__VLS_unwrap(formatPct, {})[0](__VLS_ctx.value));
    // @ts-ignore
    [direction, size, spokenChange, value, value, arrow, formatPct,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
