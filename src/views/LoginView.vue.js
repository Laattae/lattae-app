import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { getLastProvider, getPortfolio, signIn } from '@/api/lattae';
import { SignInCancelled } from '@/lib/auth';
const router = useRouter();
const recent = ref(null);
const providers = [
    { id: 'google', label: '구글로 로그인' },
];
onMounted(async () => {
    recent.value = await getLastProvider();
});
const busy = ref(false);
const error = ref('');
async function enter(provider) {
    if (busy.value)
        return;
    busy.value = true;
    error.value = '';
    try {
        await signIn(provider);
        const portfolio = await getPortfolio();
        await router.replace(portfolio ? '/home' : '/onboarding');
    }
    catch (e) {
        if (!(e instanceof SignInCancelled)) {
            console.error(e);
            error.value = '로그인하지 못했습니다. 잠시 후 다시 시도해 주세요.';
        }
        return;
    }
    finally {
        busy.value = false;
    }
}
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
void {};
const __VLS_dotValueBindings = () => ({
    recent: {},
    busy: {},
    googleAuthEnabled: {},
    error: {},
});
const __VLS_template = () => {
    const { recent, busy, googleAuthEnabled, error } = __VLS_dotValueBindings();
    void {};
    /** @type {__VLS_StyleScopedClasses['bubble']} */ ;
    /** @type {__VLS_StyleScopedClasses['providers']} */ ;
    /** @type {__VLS_StyleScopedClasses['providers']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "view login" },
    });
    /** @type {__VLS_StyleScopedClasses['view']} */ ;
    /** @type {__VLS_StyleScopedClasses['login']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "hero" },
    });
    /** @type {__VLS_StyleScopedClasses['hero']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
        ...{ class: "lead" },
    });
    /** @type {__VLS_StyleScopedClasses['lead']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h1, __VLS_intrinsics.h1)({});
    __VLS_asFunctionalElement1(__VLS_intrinsics.img)({
        src: "/lattae-icon-512.png",
        alt: "Lattae",
        width: "128",
        height: "128",
    });
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "providers" },
    });
    /** @type {__VLS_StyleScopedClasses['providers']} */ ;
    const __VLS_0 = __VLS_tryAsConstant((__VLS_unwrap(providers, {})[0]));
    for (const [provider] of __VLS_vFor(__VLS_nonNull(__VLS_0))) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            key: (provider.id),
            ...{ class: "provider" },
        });
        /** @type {__VLS_StyleScopedClasses['provider']} */ ;
        if (recent.value === provider.id) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "bubble" },
            });
            /** @type {__VLS_StyleScopedClasses['bubble']} */ ;
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (...[$event]) => {
                    void $event;
                    return (enter(provider.id));
                    // @ts-ignore
                    [providers, recent,];
                } },
            type: "button",
            ...{ class: (provider.id) },
            disabled: (busy.value || !googleAuthEnabled.value),
            'aria-label': (recent.value === provider.id ? `${provider.label}, 최근 로그인` : provider.label),
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            'aria-hidden': "true",
        });
        // @ts-ignore
        [busy, googleAuthEnabled, recent,];
    }
    if (error.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "error" },
            role: "alert",
        });
        /** @type {__VLS_StyleScopedClasses['error']} */ ;
        (error.value);
    }
    if (!googleAuthEnabled.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "error" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['error']} */ ;
    }
    // @ts-ignore
    [error, error, googleAuthEnabled,];
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
