const { defineProps, } = {};
const __VLS_props = defineProps();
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
    __VLS_asFunctionalElement1(__VLS_intrinsics.svg, __VLS_intrinsics.svg)({
        width: "22",
        height: "22",
        viewBox: "0 0 24 24",
        'aria-hidden': "true",
        fill: "none",
    });
    if (__VLS_ctx.name === 'home') {
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            d: "M4 11.2 12 4l8 7.2V20a1 1 0 0 1-1 1h-5.2v-6.2H10.2V21H5a1 1 0 0 1-1-1v-8.8Z",
            stroke: "currentColor",
            'stroke-width': "1.7",
            'stroke-linejoin': "round",
        });
    }
    else if (__VLS_ctx.name === 'reels') {
        __VLS_asFunctionalElement1(__VLS_intrinsics.g, __VLS_intrinsics.g)({
            stroke: "currentColor",
            'stroke-width': "1.7",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.rect)({
            x: "7",
            y: "3",
            width: "10",
            height: "18",
            rx: "2",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            d: "M10 8h4M10 12h4M10 16h4",
            'stroke-linecap': "round",
        });
    }
    else if (__VLS_ctx.name === 'bell') {
        __VLS_asFunctionalElement1(__VLS_intrinsics.g, __VLS_intrinsics.g)({
            stroke: "currentColor",
            'stroke-width': "1.7",
            'stroke-linejoin': "round",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            d: "M6 16V11a6 6 0 1 1 12 0v5l1.2 2H4.8L6 16Z",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            d: "M10 19a2 2 0 0 0 4 0",
            'stroke-linecap': "round",
        });
    }
    else if (__VLS_ctx.name === 'back') {
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            d: "M14.5 5.5 8 12l6.5 6.5",
            stroke: "currentColor",
            'stroke-width': "1.7",
            'stroke-linecap': "round",
            'stroke-linejoin': "round",
        });
    }
    else if (__VLS_ctx.name === 'search') {
        __VLS_asFunctionalElement1(__VLS_intrinsics.g, __VLS_intrinsics.g)({
            stroke: "currentColor",
            'stroke-width': "1.7",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.circle)({
            cx: "11",
            cy: "11",
            r: "6.2",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            d: "m16 16 4.2 4.2",
            'stroke-linecap': "round",
        });
    }
    else if (__VLS_ctx.name === 'heart') {
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            d: "M12 19.4c-.4 0-6.8-4.1-6.8-8.3a3.6 3.6 0 0 1 6.2-2.5l.6.7.6-.7a3.6 3.6 0 0 1 6.2 2.5c0 4.2-6.4 8.3-6.8 8.3Z",
            stroke: "currentColor",
            'stroke-width': "1.7",
            'stroke-linejoin': "round",
            fill: (__VLS_ctx.filled ? 'currentColor' : 'none'),
        });
    }
    else if (__VLS_ctx.name === 'bookmark') {
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            d: "M7 4.5h10a1 1 0 0 1 1 1V20l-6-3.1L6 20V5.5a1 1 0 0 1 1-1Z",
            stroke: "currentColor",
            'stroke-width': "1.7",
            'stroke-linejoin': "round",
            fill: (__VLS_ctx.filled ? 'currentColor' : 'none'),
        });
    }
    else if (__VLS_ctx.name === 'play') {
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            d: "M8 5.5v13l10.5-6.5L8 5.5Z",
            fill: "currentColor",
        });
    }
    else if (__VLS_ctx.name === 'sound' || __VLS_ctx.name === 'mute') {
        __VLS_asFunctionalElement1(__VLS_intrinsics.g, __VLS_intrinsics.g)({
            stroke: "currentColor",
            'stroke-width': "1.7",
            'stroke-linecap': "round",
            'stroke-linejoin': "round",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            d: "M4.5 9.5h3l4.5-4v13l-4.5-4h-3v-5Z",
        });
        if (__VLS_ctx.name === 'sound') {
            __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                d: "M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11",
            });
        }
        else {
            __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
                d: "m15.5 9.5 5 5m0-5-5 5",
            });
        }
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.g, __VLS_intrinsics.g)({
            stroke: "currentColor",
            'stroke-width': "1.7",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.circle)({
            cx: "12",
            cy: "8",
            r: "3.2",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.path)({
            d: "M5.5 19.2c1.2-2.8 3.5-4.2 6.5-4.2s5.3 1.4 6.5 4.2",
            'stroke-linecap': "round",
        });
    }
    // @ts-ignore
    [name, name, name, name, name, name, name, name, name, name, name, filled, filled,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({
    __typeProps: {},
});
export default {};
