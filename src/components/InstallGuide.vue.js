import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { canInstall, dismissGuide, guideOpen, platformOf, promptInstall } from '@/lib/install';
const platform = platformOf(navigator.userAgent);
const dialog = ref(null);
const installing = ref(false);
const note = ref('');
// 플랫폼마다 "홈 화면에 앱을 놓는" 단계만 다르다. 마지막 단계(알림 켜기)는 같다
const steps = computed(() => {
    const home = platform === 'ios'
        ? ['사파리 아래쪽 공유 버튼을 누릅니다', '홈 화면에 추가를 누릅니다']
        : canInstall.value
            ? ['아래 앱 설치 버튼을 누릅니다']
            : ['브라우저 메뉴(⋮)를 엽니다', '앱 설치 또는 홈 화면에 추가를 누릅니다'];
    return [...home, '홈 화면의 라떼를 열고 마이페이지 → 계정 설정에서 알림을 켭니다'];
});
async function install() {
    installing.value = true;
    try {
        const ok = await promptInstall();
        note.value = ok ? '설치했습니다. 홈 화면의 라떼에서 알림을 켜 주세요.' : '설치를 취소했습니다.';
    }
    finally {
        installing.value = false;
    }
}
function close() {
    guideOpen.value = false;
}
function onKey(e) {
    if (e.key === 'Escape')
        close();
}
watch(guideOpen, async (open) => {
    note.value = '';
    if (open) {
        document.addEventListener('keydown', onKey);
        await nextTick();
        dialog.value?.focus();
    }
    else {
        document.removeEventListener('keydown', onKey);
    }
});
onBeforeUnmount(() => document.removeEventListener('keydown', onKey));
const __VLS_ctx = {};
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
const __VLS_dotValueBindings = () => ({
    guideOpen: {},
    canInstall: {},
    installing: {},
    note: {},
});
const __VLS_template = () => {
    const { guideOpen, canInstall, installing, note } = __VLS_dotValueBindings();
    void {};
    /** @type {__VLS_StyleScopedClasses['steps']} */ ;
    /** @type {__VLS_StyleScopedClasses['sheet-enter-active']} */ ;
    /** @type {__VLS_StyleScopedClasses['sheet']} */ ;
    /** @type {__VLS_StyleScopedClasses['sheet-leave-active']} */ ;
    /** @type {__VLS_StyleScopedClasses['sheet']} */ ;
    /** @type {__VLS_StyleScopedClasses['sheet-enter-from']} */ ;
    /** @type {__VLS_StyleScopedClasses['sheet']} */ ;
    /** @type {__VLS_StyleScopedClasses['sheet-leave-to']} */ ;
    /** @type {__VLS_StyleScopedClasses['sheet']} */ ;
    /** @type {__VLS_StyleScopedClasses['sheet-enter-active']} */ ;
    /** @type {__VLS_StyleScopedClasses['sheet']} */ ;
    /** @type {__VLS_StyleScopedClasses['sheet-leave-active']} */ ;
    /** @type {__VLS_StyleScopedClasses['sheet']} */ ;
    let __VLS_0;
    /** @ts-ignore @type { | typeof __VLS_components.Transition | typeof __VLS_components.Transition} */
    Transition;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new {}({
        // @ts-ignore
        name: "sheet",
    }));
    const __VLS_2 = __VLS_1({
        name: "sheet",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    var __VLS_3;
    const { default: __VLS_5 } = __VLS_nonNull(__VLS_3.slots);
    if (guideOpen.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ onClick: (close) },
            ...{ class: "scrim" },
        });
        /** @type {__VLS_StyleScopedClasses['scrim']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            ref: "dialog",
            ...{ class: "sheet" },
            role: "dialog",
            'aria-modal': "true",
            'aria-labelledby': "install-title",
            tabindex: "-1",
        });
        /** @type {__VLS_StyleScopedClasses['sheet']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "grab" },
            'aria-hidden': "true",
        });
        /** @type {__VLS_StyleScopedClasses['grab']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "install-title",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "lead" },
        });
        /** @type {__VLS_StyleScopedClasses['lead']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.ol, __VLS_intrinsics.ol)({
            ...{ class: "steps" },
        });
        /** @type {__VLS_StyleScopedClasses['steps']} */ ;
        const __VLS_6 = __VLS_tryAsConstant((__VLS_unwrap(steps, {})[0]));
        for (const [step, i] of __VLS_vFor(__VLS_nonNull(__VLS_6))) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.li, __VLS_intrinsics.li)({
                key: (step),
            });
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                ...{ class: "n" },
                'aria-hidden': "true",
            });
            /** @type {__VLS_StyleScopedClasses['n']} */ ;
            (i + 1);
            __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
            (step);
            // @ts-ignore
            [guideOpen, steps,];
        }
        if (canInstall.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                ...{ onClick: (install) },
                type: "button",
                ...{ class: "primary" },
                disabled: (installing.value),
            });
            /** @type {__VLS_StyleScopedClasses['primary']} */ ;
            (installing.value ? '설치 창을 여는 중' : '앱 설치');
        }
        if (note.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "note" },
                role: "status",
            });
            /** @type {__VLS_StyleScopedClasses['note']} */ ;
            (note.value);
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "actions" },
        });
        /** @type {__VLS_StyleScopedClasses['actions']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (...[$event]) => {
                    void $event;
                    if (!(guideOpen.value))
                        throw 0;
                    return (__VLS_unwrap(dismissGuide, {})[0]());
                    // @ts-ignore
                    [canInstall, installing, installing, note, note, dismissGuide,];
                } },
            type: "button",
            ...{ class: "text-btn muted" },
        });
        /** @type {__VLS_StyleScopedClasses['text-btn']} */ ;
        /** @type {__VLS_StyleScopedClasses['muted']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (close) },
            type: "button",
            ...{ class: "text-btn" },
        });
        /** @type {__VLS_StyleScopedClasses['text-btn']} */ ;
    }
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
