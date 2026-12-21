import { nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { feedPosterUrl, feedVideoUrl } from '@/api/feed';
import { requiresYoutubeConsent } from '@/feed/media';
import FeedSourceBadge from './FeedSourceBadge.vue';
const { defineProps, } = {};
const props = defineProps();
const player = ref(null);
const ready = ref(false), failed = ref(false);
const posterFailed = ref(false);
function stop() {
    const video = player.value;
    if (!video)
        return;
    video.pause();
    video.removeAttribute('src');
    video.load();
}
watch(() => props.active, async (active) => {
    ready.value = false;
    if (!active) {
        stop();
        return;
    }
    failed.value = false;
    await nextTick();
    if (!props.active || document.hidden)
        return;
    await player.value?.play().catch(() => { ready.value = false; });
}, { immediate: true });
onBeforeUnmount(stop);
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
void {};
void {};
void {};
void {};
void {};
const __VLS_dotValueBindings = () => ({
    youtubeEnabled: {},
    posterFailed: {},
    failed: {},
    ready: {},
});
const __VLS_template = () => {
    const { youtubeEnabled, posterFailed, failed, ready } = __VLS_dotValueBindings();
    void {};
    /** @type {__VLS_StyleScopedClasses['thumbnail']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "thumbnail" },
        'aria-hidden': "true",
    });
    /** @type {__VLS_StyleScopedClasses['thumbnail']} */ ;
    if (__VLS_unwrap(feedPosterUrl, {})[0](__VLS_ctx.video) && (!__VLS_unwrap(requiresYoutubeConsent, {})[0](__VLS_unwrap(feedPosterUrl, {})[0](__VLS_ctx.video)) || youtubeEnabled.value) && !posterFailed.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.img)({
            ...{ onError: (...[$event]) => {
                    void $event;
                    if (!(__VLS_unwrap(feedPosterUrl, {})[0](__VLS_ctx.video) && (!__VLS_unwrap(requiresYoutubeConsent, {})[0](__VLS_unwrap(feedPosterUrl, {})[0](__VLS_ctx.video)) || youtubeEnabled.value) && !posterFailed.value))
                        throw 0;
                    return (posterFailed.value = true);
                    // @ts-ignore
                    [feedPosterUrl, feedPosterUrl, video, video, requiresYoutubeConsent, youtubeEnabled, posterFailed, posterFailed,];
                } },
            src: (__VLS_unwrap(feedPosterUrl, {})[0](__VLS_ctx.video)),
            alt: "",
            loading: "lazy",
            decoding: "async",
            width: "320",
            height: "568",
        });
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "thumbnail-placeholder" },
        });
        /** @type {__VLS_StyleScopedClasses['thumbnail-placeholder']} */ ;
        const __VLS_0 = FeedSourceBadge;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new {}({
            // @ts-ignore
            provider: (__VLS_ctx.video.provider),
        }));
        const __VLS_2 = __VLS_1({
            provider: (__VLS_ctx.video.provider),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        (__VLS_ctx.video.provider === 'youtube' ? 'YouTube' : '썸네일 없음');
    }
    if (__VLS_ctx.video.provider !== 'youtube' && __VLS_ctx.active && !failed.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.video)({
            ...{ onPlaying: (...[$event]) => {
                    void $event;
                    if (!(__VLS_ctx.video.provider !== 'youtube' && __VLS_ctx.active && !failed.value))
                        throw 0;
                    return (ready.value = true);
                    // @ts-ignore
                    [feedPosterUrl, video, video, video, video, active, failed, ready,];
                } },
            ...{ onError: (...[$event]) => {
                    void $event;
                    if (!(__VLS_ctx.video.provider !== 'youtube' && __VLS_ctx.active && !failed.value))
                        throw 0;
                    return (failed.value = true);
                    // @ts-ignore
                    [failed,];
                } },
            ref: "player",
            src: (__VLS_unwrap(feedVideoUrl, {})[0](__VLS_ctx.video)),
            poster: (__VLS_unwrap(feedPosterUrl, {})[0](__VLS_ctx.video)),
            ...{ class: ({ ready: ready.value }) },
            muted: true,
            loop: true,
            playsinline: true,
            preload: "auto",
            tabindex: "-1",
            disablepictureinpicture: true,
        });
        /** @type {__VLS_StyleScopedClasses['ready']} */ ;
    }
    if (__VLS_ctx.active && ready.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "preview-label" },
        });
        /** @type {__VLS_StyleScopedClasses['preview-label']} */ ;
    }
    // @ts-ignore
    [feedVideoUrl, video, video, feedPosterUrl, ready, ready, active,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
