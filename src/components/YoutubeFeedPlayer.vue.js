import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { claimYoutubePlayer, releaseYoutubePlayer, loadYoutubeApi, youtubeErrorMessage } from '@/feed/youtube-api';
import { createYoutubeControl } from '@/feed/youtube-control';
import { youtubeEnabled, setYoutubeEnabled } from '@/feed/youtube-consent';
import { requiresYoutubeConsent, youtubeWatchUrl } from '@/feed/media';
const { defineProps, defineEmits, } = {};
const props = defineProps();
const emit = defineEmits();
const frame = ref(null), mount = ref(null);
const error = ref(''), loading = ref(false), blocked = ref(false);
const visibleRatio = ref(0);
let player, control;
let observer, generation = 0, disposed = false;
let readyTimer;
const originalUrl = youtubeWatchUrl(props.videoId);
function visibility() { control?.update({ active: props.active, visibleRatio: visibleRatio.value, foreground: !document.hidden }); }
function destroy() {
    generation++;
    window.clearTimeout(readyTimer);
    readyTimer = undefined;
    control?.destroy();
    control = undefined;
    if (player) {
        releaseYoutubePlayer(player);
        player.destroy();
        player = undefined;
    }
    loading.value = false;
}
async function setup() {
    if (!youtubeEnabled.value || !props.loadMedia) {
        destroy();
        return;
    }
    if (player || loading.value || disposed)
        return;
    const current = ++generation;
    loading.value = true;
    error.value = '';
    blocked.value = false;
    try {
        const api = await loadYoutubeApi();
        await nextTick();
        if (disposed || current !== generation || !mount.value || !youtubeEnabled.value || !props.loadMedia)
            return;
        const element = document.createElement('div');
        mount.value.replaceChildren(element);
        readyTimer = window.setTimeout(() => {
            if (current !== generation)
                return;
            destroy();
            error.value = '유튜브 플레이어의 응답이 지연되고 있습니다. 다시 시도해 주세요.';
        }, 15000);
        player = new api.Player(element, {
            videoId: props.videoId, width: '100%', height: '100%',
            playerVars: { autoplay: 0, playsinline: 1, controls: 1, origin: window.location.origin },
            events: {
                onReady(event) {
                    if (disposed || current !== generation)
                        return;
                    window.clearTimeout(readyTimer);
                    readyTimer = undefined;
                    const iframe = event.target.getIframe();
                    iframe.title = props.title;
                    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
                    iframe.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
                    iframe.allowFullscreen = true;
                    control = createYoutubeControl(event.target, () => emit('action', { type: 'impression' }), () => claimYoutubePlayer(event.target));
                    visibility();
                    control.ready();
                    loading.value = false;
                },
                onStateChange(event) { if (!disposed && current === generation)
                    control?.state(event.data); },
                onAutoplayBlocked() { if (!disposed && current === generation) {
                    control?.blocked();
                    blocked.value = true;
                } },
                onError(event) { if (!disposed && current === generation) {
                    const message = youtubeErrorMessage(event.data);
                    destroy();
                    error.value = message;
                } },
            },
        });
    }
    catch {
        if (current === generation) {
            error.value = '유튜브 플레이어를 불러오지 못했습니다.';
            loading.value = false;
        }
    }
}
function retry() { destroy(); void setup(); }
watch([() => props.loadMedia, youtubeEnabled], () => { void setup(); });
watch([() => props.active, visibleRatio], visibility);
onMounted(() => {
    if (frame.value) {
        observer = new IntersectionObserver(entries => {
            visibleRatio.value = entries[0]?.intersectionRatio ?? 0;
        }, { threshold: [0, .5, .6, 1] });
        observer.observe(frame.value);
    }
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', stop);
    void setup();
});
function stop() { control?.update({ active: props.active, visibleRatio: 0, foreground: false }); }
onBeforeUnmount(() => { disposed = true; destroy(); observer?.disconnect(); document.removeEventListener('visibilitychange', visibility); window.removeEventListener('pagehide', stop); });
const __VLS_ctx = {
    ...{},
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
void {};
const __VLS_dotValueBindings = () => ({
    youtubeEnabled: {},
    error: {},
    loading: {},
    blocked: {},
});
const __VLS_template = () => {
    const { youtubeEnabled, error, loading, blocked } = __VLS_dotValueBindings();
    void {};
    /** @type {__VLS_StyleScopedClasses['youtube-mount']} */ ;
    /** @type {__VLS_StyleScopedClasses['player-message']} */ ;
    /** @type {__VLS_StyleScopedClasses['player-message']} */ ;
    /** @type {__VLS_StyleScopedClasses['player-message']} */ ;
    /** @type {__VLS_StyleScopedClasses['player-message']} */ ;
    /** @type {__VLS_StyleScopedClasses['youtube-disclosure']} */ ;
    /** @type {__VLS_StyleScopedClasses['youtube-disclosure']} */ ;
    /** @type {__VLS_StyleScopedClasses['youtube-disclosure']} */ ;
    /** @type {__VLS_StyleScopedClasses['youtube-disclosure']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "youtube-media" },
    });
    /** @type {__VLS_StyleScopedClasses['youtube-media']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ref: "frame",
        ...{ class: "youtube-frame" },
    });
    /** @type {__VLS_StyleScopedClasses['youtube-frame']} */ ;
    if (!youtubeEnabled.value && __VLS_ctx.poster && !__VLS_unwrap(requiresYoutubeConsent, {})[0](__VLS_ctx.poster)) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.img)({
            ...{ class: "youtube-poster" },
            src: (__VLS_ctx.poster),
            alt: "",
            decoding: "async",
        });
        /** @type {__VLS_StyleScopedClasses['youtube-poster']} */ ;
    }
    if (!youtubeEnabled.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "player-message" },
            ...{ class: ({ 'over-poster': __VLS_ctx.poster && !__VLS_unwrap(requiresYoutubeConsent, {})[0](__VLS_ctx.poster) }) },
        });
        /** @type {__VLS_StyleScopedClasses['player-message']} */ ;
        /** @type {__VLS_StyleScopedClasses['over-poster']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "muted" },
        });
        /** @type {__VLS_StyleScopedClasses['muted']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (...[$event]) => {
                    void $event;
                    if (!(!youtubeEnabled.value))
                        throw 0;
                    return (__VLS_unwrap(setYoutubeEnabled, {})[0](true));
                    // @ts-ignore
                    [youtubeEnabled, youtubeEnabled, poster, poster, poster, poster, poster, requiresYoutubeConsent, requiresYoutubeConsent, setYoutubeEnabled,];
                } },
            type: "button",
        });
    }
    else if (error.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "player-message" },
            role: "alert",
        });
        /** @type {__VLS_StyleScopedClasses['player-message']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
        (error.value);
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (retry) },
            type: "button",
        });
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ref: "mount",
        ...{ class: "youtube-mount" },
    });
    const __VLS_0 = __VLS_asFunctionalDirective(__VLS_directives.vShow, {});
    __VLS_0(__VLS_nonNull(null), { ...__VLS_directiveBindingRestFields, value: (youtubeEnabled.value && !error.value), }, ...__VLS_directiveHookArgsRest(__VLS_0));
    /** @type {__VLS_StyleScopedClasses['youtube-mount']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "youtube-disclosure" },
    });
    /** @type {__VLS_StyleScopedClasses['youtube-disclosure']} */ ;
    if (loading.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            role: "status",
        });
    }
    if (blocked.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            role: "status",
        });
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.a, __VLS_intrinsics.a)({
        ...{ onClick: (...[$event]) => {
                void $event;
                return (__VLS_unwrap(emit, {})[0]('action', { type: 'click' }));
                // @ts-ignore
                [error, error, error, youtubeEnabled, loading, blocked, emit,];
            } },
        href: (__VLS_unwrap(originalUrl, {})[0]),
        target: "_blank",
        rel: "noopener noreferrer",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.a, __VLS_intrinsics.a)({
        href: "https://www.youtube.com/t/terms",
        target: "_blank",
        rel: "noopener noreferrer",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.a, __VLS_intrinsics.a)({
        href: "https://policies.google.com/privacy",
        target: "_blank",
        rel: "noopener noreferrer",
    });
    if (youtubeEnabled.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (...[$event]) => {
                    void $event;
                    if (!(youtubeEnabled.value))
                        throw 0;
                    return (__VLS_unwrap(setYoutubeEnabled, {})[0](false));
                    // @ts-ignore
                    [originalUrl, youtubeEnabled, setYoutubeEnabled,];
                } },
            type: "button",
        });
    }
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeEmits: {},
    __typeProps: {},
});
export default {};
