import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue';
import { feedPosterUrl, feedVideoUrl } from '@/api/feed';
import { sourceProfile } from '@/feed/source';
import { createPlaybackTracker } from '@/feed/playback';
import Icon from './Icon.vue';
import FeedSourceBadge from './FeedSourceBadge.vue';
import YoutubeFeedPlayer from './YoutubeFeedPlayer.vue';
const { defineProps, defineEmits, } = {};
const props = defineProps();
const emit = defineEmits();
const player = ref(null);
const failed = ref(false);
const retry = ref(0);
// 접힌 오버레이(출처 프로필 + 제목 말줄임)와 펼친 상세 정보 사이를 전환한다.
const open = ref(false);
const paused = ref(true);
const muted = ref(true);
const detailId = `feed-detail-${useId()}`;
const profile = computed(() => sourceProfile(props.video.source));
const isYoutube = computed(() => props.video.provider === 'youtube');
let entered = false;
const tracking = createPlaybackTracker(props.video.durationSeconds, action => emit('action', action));
function currentSample() {
    const video = player.value;
    return { currentTime: video?.currentTime ?? 0, now: performance.now(), active: props.active,
        visible: !document.hidden, paused: video?.paused ?? true, seeking: video?.seeking ?? false, playbackRate: video?.playbackRate ?? 1 };
}
function sample() { tracking.sample(currentSample()); }
function pause() { tracking.pause(currentSample()); }
function seeking() { tracking.seeking(currentSample()); }
function seeked() { tracking.seeked(currentSample()); }
function waiting() { tracking.waiting(currentSample()); }
function ended() { tracking.ended(currentSample()); }
function mediaError() { failed.value = true; tracking.fail(); }
async function syncPlayback() {
    if (isYoutube.value)
        return;
    if (!props.active) {
        player.value?.pause();
        tracking.leave();
        entered = false;
    }
    await nextTick();
    const video = player.value;
    if (!video)
        return;
    if (props.active && !document.hidden) {
        if (!entered) {
            entered = true;
            tracking.enter(currentSample());
            emit('action', { type: 'impression' });
        }
        video.muted = muted.value;
        await video.play().catch(() => { });
    }
    else {
        video.pause();
        pause();
    }
}
function togglePlay() {
    const video = player.value;
    if (!video)
        return;
    if (video.paused)
        void video.play().catch(() => { });
    else
        video.pause();
}
function toggleMute() {
    muted.value = !muted.value;
    if (player.value)
        player.value.muted = muted.value;
}
function visibility() { void syncPlayback(); }
function playing() { tracking.playing(currentSample()); }
watch(() => [props.active, props.loadMedia, retry.value], () => { void syncPlayback(); }, { immediate: true });
watch(() => props.active, (active) => { if (!active)
    open.value = false; });
onMounted(() => { document.addEventListener('visibilitychange', visibility); window.addEventListener('pagehide', pause); });
onBeforeUnmount(() => { pause(); tracking.leave(); player.value?.pause(); document.removeEventListener('visibilitychange', visibility); window.removeEventListener('pagehide', pause); });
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
void {};
void {};
void {};
void {};
void {};
void {};
void {};
void {};
void {};
void {};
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
    isYoutube: {},
    failed: {},
    paused: {},
    retry: {},
    open: {},
    profile: {},
    muted: {},
});
const __VLS_template = () => {
    const { isYoutube, failed, paused, retry, open, profile, muted } = __VLS_dotValueBindings();
    void {};
    /** @type {__VLS_StyleScopedClasses['video-card']} */ ;
    /** @type {__VLS_StyleScopedClasses['video-card']} */ ;
    /** @type {__VLS_StyleScopedClasses['tap']} */ ;
    /** @type {__VLS_StyleScopedClasses['play-hint']} */ ;
    /** @type {__VLS_StyleScopedClasses['open']} */ ;
    /** @type {__VLS_StyleScopedClasses['title']} */ ;
    /** @type {__VLS_StyleScopedClasses['meta']} */ ;
    /** @type {__VLS_StyleScopedClasses['tags']} */ ;
    /** @type {__VLS_StyleScopedClasses['actions']} */ ;
    /** @type {__VLS_StyleScopedClasses['actions']} */ ;
    /** @type {__VLS_StyleScopedClasses['media-error']} */ ;
    /** @type {__VLS_StyleScopedClasses['youtube']} */ ;
    /** @type {__VLS_StyleScopedClasses['youtube']} */ ;
    /** @type {__VLS_StyleScopedClasses['info']} */ ;
    /** @type {__VLS_StyleScopedClasses['youtube']} */ ;
    /** @type {__VLS_StyleScopedClasses['actions']} */ ;
    /** @type {__VLS_StyleScopedClasses['youtube']} */ ;
    /** @type {__VLS_StyleScopedClasses['actions']} */ ;
    /** @type {__VLS_StyleScopedClasses['video-card']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "video-card" },
        ...{ class: ({ open: open.value, youtube: isYoutube.value }) },
    });
    /** @type {__VLS_StyleScopedClasses['video-card']} */ ;
    /** @type {__VLS_StyleScopedClasses['open']} */ ;
    /** @type {__VLS_StyleScopedClasses['youtube']} */ ;
    if (isYoutube.value && __VLS_ctx.video.youtubeVideoId) {
        const __VLS_0 = YoutubeFeedPlayer;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new {}({
            // @ts-ignore
            ...{ 'onAction': {} },
            // @ts-ignore
            videoId: (__VLS_ctx.video.youtubeVideoId),
            // @ts-ignore
            title: (__VLS_ctx.video.title),
            // @ts-ignore
            active: (__VLS_ctx.active),
            // @ts-ignore
            loadMedia: (__VLS_ctx.loadMedia),
            // @ts-ignore
            poster: (__VLS_unwrap(feedPosterUrl, {})[0](__VLS_ctx.video)),
        }));
        const __VLS_2 = __VLS_1({
            ...{ 'onAction': {} },
            videoId: (__VLS_ctx.video.youtubeVideoId),
            title: (__VLS_ctx.video.title),
            active: (__VLS_ctx.active),
            loadMedia: (__VLS_ctx.loadMedia),
            poster: (__VLS_unwrap(feedPosterUrl, {})[0](__VLS_ctx.video)),
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
        let __VLS_5;
        const __VLS_6 = {
            /** @type {typeof __VLS_5.action} */
            onAction: (...[$event]) => {
                void $event;
                if (!(isYoutube.value && __VLS_ctx.video.youtubeVideoId))
                    throw 0;
                return (__VLS_unwrap(emit, {})[0]('action', $event));
                // @ts-ignore
                [open, isYoutube, isYoutube, video, video, video, video, active, loadMedia, feedPosterUrl, emit,];
            },
        };
        void __VLS_6;
        var __VLS_3;
        var __VLS_4;
    }
    else if (__VLS_ctx.loadMedia && !failed.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.video, __VLS_intrinsics.video)({
            ...{ onPlay: (...[$event]) => {
                    void $event;
                    if (!!(isYoutube.value && __VLS_ctx.video.youtubeVideoId))
                        throw 0;
                    if (!(__VLS_ctx.loadMedia && !failed.value))
                        throw 0;
                    return (paused.value = false);
                    // @ts-ignore
                    [loadMedia, failed, paused,];
                } },
            ...{ onPlaying: (playing) },
            ...{ onTimeupdate: (sample) },
            ...{ onSeeking: (seeking) },
            ...{ onSeeked: (seeked) },
            ...{ onWaiting: (waiting) },
            ...{ onPause: (...[$event]) => {
                    void $event;
                    if (!!(isYoutube.value && __VLS_ctx.video.youtubeVideoId))
                        throw 0;
                    if (!(__VLS_ctx.loadMedia && !failed.value))
                        throw 0;
                    paused.value = true;
                    pause();
                    // @ts-ignore
                    [paused,];
                } },
            ...{ onEnded: (...[$event]) => {
                    void $event;
                    if (!!(isYoutube.value && __VLS_ctx.video.youtubeVideoId))
                        throw 0;
                    if (!(__VLS_ctx.loadMedia && !failed.value))
                        throw 0;
                    paused.value = true;
                    ended();
                    // @ts-ignore
                    [paused,];
                } },
            ...{ onError: (mediaError) },
            key: (retry.value),
            ref: "player",
            src: (__VLS_unwrap(feedVideoUrl, {})[0](__VLS_ctx.video)),
            poster: (__VLS_unwrap(feedPosterUrl, {})[0](__VLS_ctx.video)),
            'aria-label': (__VLS_ctx.video.title),
            preload: (__VLS_ctx.active ? 'auto' : 'metadata'),
            muted: true,
            playsinline: true,
        });
    }
    else if (failed.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "media-error" },
            role: "alert",
        });
        /** @type {__VLS_StyleScopedClasses['media-error']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (...[$event]) => {
                    void $event;
                    if (!!(isYoutube.value && __VLS_ctx.video.youtubeVideoId))
                        throw 0;
                    if (!!(__VLS_ctx.loadMedia && !failed.value))
                        throw 0;
                    if (!(failed.value))
                        throw 0;
                    failed.value = false;
                    retry.value += 1;
                    // @ts-ignore
                    [retry, retry, feedVideoUrl, video, video, video, feedPosterUrl, active, failed, failed,];
                } },
            type: "button",
        });
    }
    if (!isYoutube.value && __VLS_ctx.loadMedia && !failed.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (togglePlay) },
            type: "button",
            ...{ class: "tap" },
            'aria-label': (paused.value ? '재생' : '일시정지'),
        });
        /** @type {__VLS_StyleScopedClasses['tap']} */ ;
        if (paused.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "play-hint" },
            });
            /** @type {__VLS_StyleScopedClasses['play-hint']} */ ;
            const __VLS_7 = Icon;
            // @ts-ignore
            const __VLS_8 = __VLS_asFunctionalComponent1(__VLS_7, new {}({
                // @ts-ignore
                name: "play",
            }));
            const __VLS_9 = __VLS_8({
                name: "play",
            }, ...__VLS_functionalComponentArgsRest(__VLS_8));
        }
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
        ...{ onKeydown: (...[$event]) => {
                void $event;
                return (open.value = false);
                // @ts-ignore
                [isYoutube, loadMedia, failed, paused, paused, open,];
            } },
        ...{ class: "info" },
    });
    /** @type {__VLS_StyleScopedClasses['info']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        ...{ onClick: (...[$event]) => {
                void $event;
                return (open.value = !open.value);
                // @ts-ignore
                [open, open,];
            } },
        type: "button",
        ...{ class: "info-toggle" },
        'aria-expanded': (open.value),
        'aria-controls': (__VLS_unwrap(detailId, {})[0]),
    });
    /** @type {__VLS_StyleScopedClasses['info-toggle']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "profile" },
    });
    /** @type {__VLS_StyleScopedClasses['profile']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "avatar" },
        'aria-hidden': "true",
    });
    /** @type {__VLS_StyleScopedClasses['avatar']} */ ;
    (profile.value.initial);
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "name" },
    });
    /** @type {__VLS_StyleScopedClasses['name']} */ ;
    (profile.value.name);
    const __VLS_12 = FeedSourceBadge;
    // @ts-ignore
    const __VLS_13 = __VLS_asFunctionalComponent1(__VLS_12, new {}({
        // @ts-ignore
        provider: (__VLS_ctx.video.provider),
    }));
    const __VLS_14 = __VLS_13({
        provider: (__VLS_ctx.video.provider),
    }, ...__VLS_functionalComponentArgsRest(__VLS_13));
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
        ...{ class: "title" },
    });
    /** @type {__VLS_StyleScopedClasses['title']} */ ;
    (__VLS_ctx.video.title);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        id: (__VLS_unwrap(detailId, {})[0]),
        ...{ class: "detail" },
    });
    const __VLS_17 = __VLS_asFunctionalDirective(__VLS_directives.vShow, {});
    __VLS_17(__VLS_nonNull(null), { ...__VLS_directiveBindingRestFields, value: (open.value), }, ...__VLS_directiveHookArgsRest(__VLS_17));
    /** @type {__VLS_StyleScopedClasses['detail']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "reason" },
    });
    /** @type {__VLS_StyleScopedClasses['reason']} */ ;
    (__VLS_ctx.reason);
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "meta" },
    });
    /** @type {__VLS_StyleScopedClasses['meta']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
    (profile.value.name);
    if (__VLS_ctx.video.publishedAt) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.time, __VLS_intrinsics.time)({
            datetime: (__VLS_ctx.video.publishedAt),
        });
        (__VLS_ctx.video.publishedAt.slice(0, 10));
    }
    if (__VLS_ctx.video.sourceUrl) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.a, __VLS_intrinsics.a)({
            ...{ onClick: (...[$event]) => {
                    void $event;
                    if (!(__VLS_ctx.video.sourceUrl))
                        throw 0;
                    return (__VLS_unwrap(emit, {})[0]('action', { type: 'click' }));
                    // @ts-ignore
                    [open, open, detailId, detailId, profile, profile, profile, video, video, video, video, video, video, reason, emit,];
                } },
            href: (__VLS_ctx.video.sourceUrl),
            target: "_blank",
            rel: "noopener noreferrer",
        });
        (isYoutube.value ? '유튜브 원본' : '기사 원문');
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "sr-only" },
        });
        /** @type {__VLS_StyleScopedClasses['sr-only']} */ ;
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "tags" },
        'aria-label': "뉴스 주제",
    });
    /** @type {__VLS_StyleScopedClasses['tags']} */ ;
    const __VLS_18 = __VLS_tryAsConstant((__VLS_ctx.video.newsTags));
    for (const [tag] of __VLS_vFor(__VLS_nonNull(__VLS_18))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            key: (tag.key),
        });
        (tag.label);
        // @ts-ignore
        [video, video, isYoutube,];
    }
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "actions" },
    });
    /** @type {__VLS_StyleScopedClasses['actions']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        ...{ onClick: (...[$event]) => {
                void $event;
                return (__VLS_unwrap(emit, {})[0]('action', { type: 'like', on: !__VLS_ctx.liked }));
                // @ts-ignore
                [emit, liked,];
            } },
        type: "button",
        'aria-label': (__VLS_ctx.liked ? '좋아요 취소' : '좋아요'),
        'aria-pressed': (__VLS_ctx.liked),
    });
    const __VLS_19 = Icon;
    // @ts-ignore
    const __VLS_20 = __VLS_asFunctionalComponent1(__VLS_19, new {}({
        // @ts-ignore
        name: "heart",
        // @ts-ignore
        filled: (__VLS_ctx.liked),
    }));
    const __VLS_21 = __VLS_20({
        name: "heart",
        filled: (__VLS_ctx.liked),
    }, ...__VLS_functionalComponentArgsRest(__VLS_20));
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        ...{ onClick: (...[$event]) => {
                void $event;
                return (__VLS_unwrap(emit, {})[0]('action', { type: 'save', on: !__VLS_ctx.saved }));
                // @ts-ignore
                [liked, liked, liked, emit, saved,];
            } },
        type: "button",
        'aria-label': (__VLS_ctx.saved ? '저장 취소' : '저장'),
        'aria-pressed': (__VLS_ctx.saved),
    });
    const __VLS_24 = Icon;
    // @ts-ignore
    const __VLS_25 = __VLS_asFunctionalComponent1(__VLS_24, new {}({
        // @ts-ignore
        name: "bookmark",
        // @ts-ignore
        filled: (__VLS_ctx.saved),
    }));
    const __VLS_26 = __VLS_25({
        name: "bookmark",
        filled: (__VLS_ctx.saved),
    }, ...__VLS_functionalComponentArgsRest(__VLS_25));
    if (!isYoutube.value && __VLS_ctx.loadMedia && !failed.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (toggleMute) },
            type: "button",
            'aria-label': (muted.value ? '소리 켜기' : '소리 끄기'),
        });
        const __VLS_29 = Icon;
        // @ts-ignore
        const __VLS_30 = __VLS_asFunctionalComponent1(__VLS_29, new {}({
            // @ts-ignore
            name: (muted.value ? 'mute' : 'sound'),
        }));
        const __VLS_31 = __VLS_30({
            name: (muted.value ? 'mute' : 'sound'),
        }, ...__VLS_functionalComponentArgsRest(__VLS_30));
    }
    // @ts-ignore
    [saved, saved, saved, isYoutube, loadMedia, failed, muted, muted,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeEmits: {},
    __typeProps: {},
});
export default {};
