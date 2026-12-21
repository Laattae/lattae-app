import { useRoute } from 'vue-router';
import LegacyReelsView from './LegacyReelsView.vue';
import VideoFeedView from './VideoFeedView.vue';
const route = useRoute();
const __VLS_ctx = {};
let __VLS_components;
let __VLS_intrinsics;
let __VLS_directives;
void __VLS_ctx, __VLS_components, __VLS_intrinsics, __VLS_directives;
void {};
void {};
const __VLS_dotValueBindings = () => ({
    route: {},
});
const __VLS_template = () => {
    const { route } = __VLS_dotValueBindings();
    if (!route.value.params.reelId || /^(article|youtube)-/.test(String(route.value.params.reelId))) {
        const __VLS_0 = VideoFeedView;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new {}({}));
        const __VLS_2 = __VLS_1({}, ...__VLS_functionalComponentArgsRest(__VLS_1));
    }
    else {
        const __VLS_5 = LegacyReelsView;
        // @ts-ignore
        const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new {}({}));
        const __VLS_7 = __VLS_6({}, ...__VLS_functionalComponentArgsRest(__VLS_6));
    }
    // @ts-ignore
    [route, route,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
