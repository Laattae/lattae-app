import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { getAlertTargets, getPortfolio, getSession, savePortfolio, signOut } from '@/api/lattae';
import { disablePush, enablePush } from '@/lib/push';
import BrewStatus from '@/components/BrewStatus.vue';
import Icon from '@/components/Icon.vue';
const router = useRouter();
const ready = ref(false);
const failed = ref(false);
const busy = ref(false);
const asking = ref(false);
const provider = ref(null);
const notificationsEnabled = ref(false);
const note = ref('');
const providerLabel = {
    google: '구글',
};
const loginLabel = computed(() => provider.value ? `${providerLabel[provider.value]}로 로그인되어 있습니다.` : '로그인되어 있습니다.');
async function load() {
    failed.value = false;
    try {
        provider.value = await getSession();
        const portfolio = await getPortfolio();
        notificationsEnabled.value = portfolio?.notificationsEnabled ?? false;
        note.value = notificationsEnabled.value
            ? '알림을 받습니다. 급변 설명만 보냅니다.'
            : '알림함에서 확인합니다.';
    }
    catch {
        failed.value = true;
    }
    finally {
        ready.value = true;
    }
}
async function persist(enabled) {
    const portfolio = await getPortfolio();
    if (!portfolio)
        return;
    await savePortfolio({
        holdings: portfolio.holdings,
        keywords: portfolio.keywords,
        notificationsEnabled: enabled,
    });
    notificationsEnabled.value = enabled;
}
async function toggleNotifications() {
    if (busy.value)
        return;
    busy.value = true;
    note.value = '';
    try {
        if (notificationsEnabled.value) {
            await disablePush().catch((error) => console.warn('[push] disable failed', error));
            await persist(false);
            note.value = '알림을 받지 않습니다. 알림함은 그대로 볼 수 있습니다.';
            return;
        }
        if (!('Notification' in window)) {
            await persist(false);
            note.value = '이 브라우저는 알림을 지원하지 않습니다. 알림함은 그대로 볼 수 있습니다.';
            return;
        }
        const result = await Notification.requestPermission();
        const enabled = result === 'granted';
        if (enabled) {
            const portfolio = await getPortfolio();
            await enablePush(portfolio ? await getAlertTargets(portfolio) : { codes: [], thresholds: {} });
        }
        await persist(enabled);
        note.value = enabled
            ? '알림을 받습니다. 급변 설명만 보냅니다.'
            : '알림을 받지 않습니다. 알림함은 그대로 볼 수 있습니다.';
    }
    catch (error) {
        console.warn('[push] toggle failed', error);
        note.value = '알림 설정을 저장하지 못했습니다.';
    }
    finally {
        busy.value = false;
    }
}
onMounted(load);
async function logout() {
    await signOut();
    await router.replace({ name: 'login' });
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
void {};
const __VLS_dotValueBindings = () => ({
    router: {},
    ready: {},
    failed: {},
    notificationsEnabled: {},
    asking: {},
});
const __VLS_template = () => {
    const { router, ready, failed, notificationsEnabled, asking } = __VLS_dotValueBindings();
    void {};
    /** @type {__VLS_StyleScopedClasses['card']} */ ;
    /** @type {__VLS_StyleScopedClasses['switch']} */ ;
    /** @type {__VLS_StyleScopedClasses['switch']} */ ;
    /** @type {__VLS_StyleScopedClasses['switch']} */ ;
    /** @type {__VLS_StyleScopedClasses['switch']} */ ;
    /** @type {__VLS_StyleScopedClasses['ask-actions']} */ ;
    /** @type {__VLS_StyleScopedClasses['ask-actions']} */ ;
    /** @type {__VLS_StyleScopedClasses['ghost']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "view" },
    });
    /** @type {__VLS_StyleScopedClasses['view']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.header, __VLS_intrinsics.header)({
        ...{ class: "bar" },
    });
    /** @type {__VLS_StyleScopedClasses['bar']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
        ...{ onClick: (...[$event]) => {
                void $event;
                return (router.value.back());
                // @ts-ignore
                [router,];
            } },
        type: "button",
        ...{ class: "icon-btn" },
        'aria-label': "뒤로",
    });
    /** @type {__VLS_StyleScopedClasses['icon-btn']} */ ;
    const __VLS_0 = Icon;
    // @ts-ignore
    const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new {}({
        // @ts-ignore
        name: "back",
    }));
    const __VLS_2 = __VLS_1({
        name: "back",
    }, ...__VLS_functionalComponentArgsRest(__VLS_1));
    __VLS_asFunctionalElement1(__VLS_intrinsics.h1, __VLS_intrinsics.h1)({});
    if (!ready.value) {
        const __VLS_5 = BrewStatus;
        // @ts-ignore
        const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new {}({
            // @ts-ignore
            kind: "latte",
        }));
        const __VLS_7 = __VLS_6({
            kind: "latte",
        }, ...__VLS_functionalComponentArgsRest(__VLS_6));
    }
    else if (failed.value) {
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "note pad" },
            role: "alert",
        });
        /** @type {__VLS_StyleScopedClasses['note']} */ ;
        /** @type {__VLS_StyleScopedClasses['pad']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
            ...{ onClick: (load) },
            type: "button",
            ...{ class: "text-btn" },
        });
        /** @type {__VLS_StyleScopedClasses['text-btn']} */ ;
    }
    else {
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "board" },
        });
        /** @type {__VLS_StyleScopedClasses['board']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            ...{ class: "card" },
            'aria-labelledby': "login-title",
        });
        /** @type {__VLS_StyleScopedClasses['card']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "login-title",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({});
        (__VLS_unwrap(loginLabel, {})[0]);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "note" },
        });
        /** @type {__VLS_StyleScopedClasses['note']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            ...{ class: "card" },
            'aria-labelledby': "push-title",
        });
        /** @type {__VLS_StyleScopedClasses['card']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "line" },
        });
        /** @type {__VLS_StyleScopedClasses['line']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "push-title",
        });
        __VLS_asFunctionalElement1(__VLS_intrinsics.button)({
            ...{ onClick: (toggleNotifications) },
            type: "button",
            ...{ class: "switch" },
            role: "switch",
            'aria-checked': (notificationsEnabled.value),
            'aria-label': (notificationsEnabled.value ? '알림 끄기' : '알림 켜기'),
            disabled: (__VLS_unwrap(busy, {})[0]),
        });
        /** @type {__VLS_StyleScopedClasses['switch']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "note" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['note']} */ ;
        (__VLS_unwrap(note, {})[0]);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "note" },
        });
        /** @type {__VLS_StyleScopedClasses['note']} */ ;
        if (asking.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
                ...{ class: "card ask" },
                role: "region",
                'aria-label': "로그아웃 확인",
            });
            /** @type {__VLS_StyleScopedClasses['card']} */ ;
            /** @type {__VLS_StyleScopedClasses['ask']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "ask-title" },
            });
            /** @type {__VLS_StyleScopedClasses['ask-title']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                ...{ class: "note" },
            });
            /** @type {__VLS_StyleScopedClasses['note']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
                ...{ class: "ask-actions" },
            });
            /** @type {__VLS_StyleScopedClasses['ask-actions']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                ...{ onClick: (...[$event]) => {
                        void $event;
                        if (!!(!ready.value))
                            throw 0;
                        if (!!(failed.value))
                            throw 0;
                        if (!(asking.value))
                            throw 0;
                        return (asking.value = false);
                        // @ts-ignore
                        [ready, failed, loginLabel, notificationsEnabled, notificationsEnabled, busy, note, asking, asking,];
                    } },
                type: "button",
                ...{ class: "ghost" },
            });
            /** @type {__VLS_StyleScopedClasses['ghost']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                ...{ onClick: (logout) },
                type: "button",
                ...{ class: "primary" },
            });
            /** @type {__VLS_StyleScopedClasses['primary']} */ ;
        }
        else {
            __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                ...{ onClick: (...[$event]) => {
                        void $event;
                        if (!!(!ready.value))
                            throw 0;
                        if (!!(failed.value))
                            throw 0;
                        if (!!(asking.value))
                            throw 0;
                        return (asking.value = true);
                        // @ts-ignore
                        [asking,];
                    } },
                type: "button",
                ...{ class: "leave" },
            });
            /** @type {__VLS_StyleScopedClasses['leave']} */ ;
        }
    }
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
