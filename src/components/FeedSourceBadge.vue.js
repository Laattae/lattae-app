import { computed } from 'vue';
import { sourcePlatform } from '@/feed/media';
const { defineProps, } = {};
const props = defineProps();
const platform = computed(() => sourcePlatform(props));
const logo = `${import.meta.env.BASE_URL}icon.svg`;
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
    platform: {},
});
const __VLS_template = () => {
    const { platform } = __VLS_dotValueBindings();
    void {};
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "source-badge" },
        role: "img",
        'aria-label': (platform.value === 'youtube' ? '유튜브 원본 영상' : '라떼 제작 영상'),
        title: (platform.value === 'youtube' ? '유튜브 원본 영상' : '라떼 제작 영상'),
    });
    /** @type {__VLS_StyleScopedClasses['source-badge']} */ ;
    if (platform.value === 'youtube') {
        __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
            viewBox: "0 0 28 20",
            'aria-hidden': "true",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            fill: "#ff0033",
            d: "M27.4 3.1a3.5 3.5 0 0 0-2.5-2.5C22.7 0 14 0 14 0S5.3 0 3.1.6A3.5 3.5 0 0 0 .6 3.1C0 5.3 0 10 0 10s0 4.7.6 6.9a3.5 3.5 0 0 0 2.5 2.5C5.3 20 14 20 14 20s8.7 0 10.9-.6a3.5 3.5 0 0 0 2.5-2.5C28 14.7 28 10 28 10s0-4.7-.6-6.9Z",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            fill: "#fff",
            d: "m11.2 14.3 7.3-4.3-7.3-4.3v8.6Z",
        });
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.img)({
            src: (__VLS_unwrap(logo, {})[0]),
            alt: "",
            width: "20",
            height: "20",
        });
    }
    // @ts-ignore
    [platform, platform, platform, logo,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
