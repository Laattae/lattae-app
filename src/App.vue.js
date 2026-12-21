import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import TabBar from './components/TabBar.vue';
import InstallGuide from './components/InstallGuide.vue';
import { feedSyncNotice } from './api/feed-events';
import { recommendationSyncNotice } from './api/recommendation-events';
import { explanationSyncNotice } from './api/explanation-events';
// 활동 기록 · 추천 기록 전송 상태 중 하나만 보인다(저장 실패 경고가 보관 중 안내보다 먼저).
const syncNotice = computed(() => {
    const notices = [feedSyncNotice.value, recommendationSyncNotice.value, explanationSyncNotice.value];
    return notices.find((text) => text.includes('저장하지 못했')) || notices.find(Boolean) || '';
});
const route = useRoute();
const router = useRouter();
const framed = computed(() => route.meta.frame === true);
const motion = ref('settle');
const tabs = ['home', 'search', 'profile'];
const rank = {
    login: 0,
    onboarding: 0,
    home: 1,
    search: 1,
    profile: 1,
    holdings: 2,
    account: 2,
    privacy: 2,
    terms: 2,
    move: 3,
    reels: 4,
};
router.beforeEach((to, from) => {
    if (!from.name) {
        motion.value = 'settle';
        return;
    }
    const fromTab = tabs.indexOf(String(from.name));
    const toTab = tabs.indexOf(String(to.name));
    if (fromTab >= 0 && toTab >= 0 && fromTab !== toTab) {
        motion.value = toTab > fromTab ? 'forward' : 'back';
        return;
    }
    const delta = (rank[String(to.name)] ?? 0) - (rank[String(from.name)] ?? 0);
    if (delta > 0)
        motion.value = 'push';
    else if (delta < 0)
        motion.value = 'pop';
    else
        motion.value = 'fade';
});
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
void {};
void {};
void {};
void {};
const __VLS_dotValueBindings = () => ({
    syncNotice: {},
    framed: {},
});
const __VLS_template = () => {
    const { syncNotice, framed } = __VLS_dotValueBindings();
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "shell" },
        ...{ class: ({ framed: framed.value }) },
    });
    /** @type {__VLS_StyleScopedClasses['shell']} */ ;
    /** @type {__VLS_StyleScopedClasses['framed']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.a, __VLS_intrinsics.a)({
        ...{ class: "skip" },
        href: "#main",
    });
    /** @type {__VLS_StyleScopedClasses['skip']} */ ;
    if (syncNotice.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "feed-sync-notice" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['feed-sync-notice']} */ ;
        (syncNotice.value);
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        id: "main",
        ...{ class: "stage" },
    });
    /** @type {__VLS_StyleScopedClasses['stage']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof __VLS_components.RouterView | typeof __VLS_components.RouterView} */
    RouterView;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new {}({}));
    const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    {
        const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
        const [{ Component, route: viewRoute }] = __VLS_vSlot(__VLS_nonNull(__VLS_5));
        let __VLS_6;
        /** @ts-ignore @type { | typeof __VLS_components.Transition | typeof __VLS_components.Transition} */
        Transition;
        // @ts-ignore
        const __VLS_7 = __VLS_asFunctionalComponent1(__VLS_6, new {}({
            // @ts-ignore
            name: (__VLS_unwrap(motion, {})[0]),
        }));
        const __VLS_8 = __VLS_7({
            name: (__VLS_unwrap(motion, {})[0]),
        }, ...__VLS_functionalComponentArgsRest(__VLS_7));
        var __VLS_9;
        const { default: __VLS_11 } = __VLS_nonNull(__VLS_9.slots);
        const __VLS_12 = (Component);
        // @ts-ignore
        const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new {}({
            // @ts-ignore
            key: (viewRoute.fullPath),
        }));
        const __VLS_14 = __VLS_13({
            key: (viewRoute.fullPath),
        }, ...__VLS_functionalComponentArgsRest(__VLS_13));
        // @ts-ignore
        [framed, syncNotice, syncNotice, motion,];
    }
    let __VLS_17;
    /** @ts-ignore @type { | typeof __VLS_components.Transition | typeof __VLS_components.Transition} */
    Transition;
    // @ts-ignore
    const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new {}({
        // @ts-ignore
        name: "dock",
    }));
    const __VLS_19 = __VLS_18({
        name: "dock",
    }, ...__VLS_functionalComponentArgsRest(__VLS_18));
    var __VLS_20;
    const { default: __VLS_22 } = __VLS_nonNull(__VLS_20.slots);
    if (framed.value) {
        const __VLS_23 = TabBar;
        // @ts-ignore
        const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new {}({}));
        const __VLS_25 = __VLS_24({}, ...__VLS_functionalComponentArgsRest(__VLS_24));
    }
    // @ts-ignore
    [framed,];
    const __VLS_28 = InstallGuide;
    // @ts-ignore
    const __VLS_29 = __VLS_asFunctionalComponent1(__VLS_28, new {}({}));
    const __VLS_30 = __VLS_29({}, ...__VLS_functionalComponentArgsRest(__VLS_29));
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
