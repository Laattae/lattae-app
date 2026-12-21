import { computed } from 'vue';
import { useRoute } from 'vue-router';
import Icon from './Icon.vue';
const route = useRoute();
const tabs = [
    { to: '/home', name: 'home', label: '홈', icon: 'home' },
    { to: '/search', name: 'search', label: '검색', icon: 'search' },
    { to: '/me', name: 'profile', label: '내 정보', icon: 'user' },
];
const compact = computed(() => route.name === 'reels');
const current = computed(() => tabs.findIndex((tab) => tab.name === route.name));
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
void {};
const __VLS_dotValueBindings = () => ({
    route: {},
});
const __VLS_template = () => {
    const { route } = __VLS_dotValueBindings();
    void {};
    /** @type {__VLS_StyleScopedClasses['tabs']} */ ;
    /** @type {__VLS_StyleScopedClasses['pill']} */ ;
    /** @type {__VLS_StyleScopedClasses['tabs']} */ ;
    /** @type {__VLS_StyleScopedClasses['compact']} */ ;
    /** @type {__VLS_StyleScopedClasses['compact']} */ ;
    /** @type {__VLS_StyleScopedClasses['tabs']} */ ;
    /** @type {__VLS_StyleScopedClasses['pill']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.nav, __VLS_intrinsics.nav)({
        ...{ class: "tabs" },
        ...{ class: ({ compact: __VLS_unwrap(compact, {})[0] }) },
        'aria-label': "주요",
    });
    /** @type {__VLS_StyleScopedClasses['tabs']} */ ;
    /** @type {__VLS_StyleScopedClasses['compact']} */ ;
    if (__VLS_unwrap(current, {})[0] >= 0) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "pill" },
            ...{ style: ({ transform: `translateX(${__VLS_unwrap(current, {})[0] * 100}%)` }) },
            'aria-hidden': "true",
        });
        /** @type {__VLS_StyleScopedClasses['pill']} */ ;
    }
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(tabs, {})[0]));
    for (const [tab] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        let __VLS_1;
        /** @ts-ignore @type { | typeof __VLS_components.RouterLink | typeof __VLS_components.RouterLink} */
        RouterLink;
        // @ts-ignore
        const __VLS_2 = __VLS_asFunctionalComponent1(__VLS_1, new {}({
            // @ts-ignore
            key: (tab.to),
            // @ts-ignore
            to: (tab.to),
            // @ts-ignore
            'aria-label': (tab.label),
            // @ts-ignore
            'aria-current': (route.value.name === tab.name ? 'page' : undefined),
        }));
        const __VLS_3 = __VLS_2({
            key: (tab.to),
            to: (tab.to),
            'aria-label': (tab.label),
            'aria-current': (route.value.name === tab.name ? 'page' : undefined),
        }, ...__VLS_functionalComponentArgsRest(__VLS_2));
        var __VLS_4;
        const { default: __VLS_6 } = __VLS_nonNull(__VLS_4.slots);
        const __VLS_7 = Icon;
        // @ts-ignore
        const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new {}({
            // @ts-ignore
            name: (tab.icon),
        }));
        const __VLS_9 = __VLS_8({
            name: (tab.icon),
        }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        // @ts-ignore
        [compact, current, current, tabs, route,];
    }
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
