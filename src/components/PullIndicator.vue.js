import { computed } from 'vue';
import { phaseOf, PULL_TRIGGER } from '@/lib/pull-refresh';
const { defineProps, } = {};
const props = defineProps();
const phase = computed(() => phaseOf(props.distance, props.refreshing));
const label = computed(() => ({ idle: '', pulling: '당겨서 새로고침', armed: '놓으면 새로고침', refreshing: '새로고침 중' })[phase.value]);
const turn = computed(() => Math.min(1, props.distance / PULL_TRIGGER) * 180);
const __VLS_ctx = {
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
const __VLS_dotValueBindings = () => ({
    phase: {},
});
const __VLS_template = () => {
    const { phase } = __VLS_dotValueBindings();
    void {};
    /** @type {__VLS_StyleScopedClasses['pull']} */ ;
    /** @type {__VLS_StyleScopedClasses['pull']} */ ;
    /** @type {__VLS_StyleScopedClasses['refreshing']} */ ;
    /** @type {__VLS_StyleScopedClasses['spin']} */ ;
    /** @type {__VLS_StyleScopedClasses['refreshing']} */ ;
    /** @type {__VLS_StyleScopedClasses['spin']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "pull" },
        ...{ class: (phase.value) },
        ...{ style: ({ height: `${__VLS_ctx.distance}px` }) },
        'aria-hidden': "true",
    });
    /** @type {__VLS_StyleScopedClasses['pull']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "spin" },
        ...{ style: (phase.value === 'refreshing' ? undefined : { transform: `rotate(${__VLS_unwrap(turn, {})[0]}deg)` }) },
    });
    /** @type {__VLS_StyleScopedClasses['spin']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "txt" },
    });
    /** @type {__VLS_StyleScopedClasses['txt']} */ ;
    (__VLS_unwrap(label, {})[0]);
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "sr-only" },
        role: "status",
    });
    /** @type {__VLS_StyleScopedClasses['sr-only']} */ ;
    (phase.value === 'refreshing' ? '새로고침 중' : '');
    // @ts-ignore
    [phase, phase, phase, distance, turn, label,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
