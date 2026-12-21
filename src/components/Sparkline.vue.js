import { computed } from 'vue';
const { defineProps, } = {};
const props = defineProps();
const points = computed(() => {
    const values = props.values;
    if (values.length < 2)
        return '';
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    return values
        .map((value, index) => {
        const x = (index / (values.length - 1)) * 78 + 1;
        const y = 30 - ((value - min) / span) * 26;
        return `${x},${y}`;
    })
        .join(' ');
});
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
        ...{ class: "spark" },
        viewBox: "0 0 80 32",
        role: "img",
        'aria-label': "최근 5영업일 종가",
    });
    /** @type {__VLS_StyleScopedClasses['spark']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.polyline)({
        points: (__VLS_unwrap(points, {})[0]),
        fill: "none",
        stroke: "currentColor",
        'stroke-width': "1.6",
        'stroke-linejoin': "round",
        'stroke-linecap': "round",
    });
    // @ts-ignore
    [points,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
