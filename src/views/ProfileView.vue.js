import { computed, onMounted, ref } from 'vue';
import { getAccount, getPortfolio, getSession } from '@/api/lattae';
import BrewStatus from '@/components/BrewStatus.vue';
import { applyUpdate, buildLabel, currentBuild, fetchLatestBuild } from '@/lib/app-version';
import { isStandalone, openGuide, promptInstall } from '@/lib/install';
const ready = ref(false);
const failed = ref(false);
const provider = ref(null);
const account = ref(null);
const holdingCount = ref(0);
const keywordCount = ref(0);
const providerLabel = {
    google: '구글',
};
const accountName = computed(() => account.value?.name ?? (provider.value ? `${providerLabel[provider.value]} 계정` : '로그인된 계정'));
const holdingAside = computed(() => {
    const stocks = `${holdingCount.value}종목`;
    const keywords = keywordCount.value ? ` · 키워드 ${keywordCount.value}개` : '';
    return `${stocks}${keywords}`;
});
async function load() {
    failed.value = false;
    try {
        provider.value = await getSession();
        account.value = await getAccount();
        const portfolio = await getPortfolio();
        holdingCount.value = portfolio?.holdings.length ?? 0;
        keywordCount.value = portfolio?.keywords.length ?? 0;
    }
    catch {
        failed.value = true;
    }
    finally {
        ready.value = true;
    }
}
// 휴대폰 앱 설치: 안드로이드 크롬 등은 버튼 하나로 설치 창을 띄우고, iPhone은 방법을 안내한다. 앱으로 열었으면 숨긴다
const installed = isStandalone();
const installNote = ref('');
async function install() {
    installNote.value = (await promptInstall()) ? '설치했습니다. 홈 화면의 라떼에서 알림을 켜 주세요.' : '';
}
// 앱 버전: 서버의 /version.json과 지금 실행 중인 번들을 비교한다
const latest = ref(null);
const versionState = ref('checking');
const versionText = computed(() => ({
    checking: '확인 중',
    latest: '최신 버전입니다',
    outdated: latest.value ? `새 버전 ${buildLabel(latest.value)}` : '새 버전이 있습니다',
    unknown: '확인하지 못했습니다',
    updating: '업데이트하는 중',
})[versionState.value]);
async function checkVersion() {
    versionState.value = 'checking';
    try {
        latest.value = await fetchLatestBuild();
        versionState.value = !latest.value ? 'unknown' : latest.value.id === currentBuild.id ? 'latest' : 'outdated';
    }
    catch {
        versionState.value = 'unknown';
    }
}
async function update() {
    versionState.value = 'updating';
    await applyUpdate({ serviceWorker: navigator.serviceWorker, caches: globalThis.caches, reload: () => location.reload() });
}
onMounted(() => { void load(); void checkVersion(); });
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
void {};
void {};
void {};
void {};
void {};
void {};
void {};
void {};
const __VLS_dotValueBindings = () => ({
    ready: {},
    failed: {},
    provider: {},
    account: {},
    providerLabel: {},
    installed: {},
    canInstall: {},
    installNote: {},
    versionState: {},
});
const __VLS_template = () => {
    const { ready, failed, provider, account, providerLabel, installed, canInstall, installNote, versionState } = __VLS_dotValueBindings();
    void {};
    /** @type {__VLS_StyleScopedClasses['who']} */ ;
    /** @type {__VLS_StyleScopedClasses['who']} */ ;
    /** @type {__VLS_StyleScopedClasses['badge']} */ ;
    /** @type {__VLS_StyleScopedClasses['badge']} */ ;
    /** @type {__VLS_StyleScopedClasses['badge']} */ ;
    /** @type {__VLS_StyleScopedClasses['label']} */ ;
    /** @type {__VLS_StyleScopedClasses['row']} */ ;
    /** @type {__VLS_StyleScopedClasses['row']} */ ;
    /** @type {__VLS_StyleScopedClasses['row']} */ ;
    /** @type {__VLS_StyleScopedClasses['update-btn']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
        ...{ class: "view" },
    });
    /** @type {__VLS_StyleScopedClasses['view']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.header, __VLS_intrinsics.header)({
        ...{ class: "bar" },
    });
    /** @type {__VLS_StyleScopedClasses['bar']} */ ;
    __VLS_asFunctionalElement1(__VLS_intrinsics.h1, __VLS_intrinsics.h1)({});
    if (!ready.value) {
        const __VLS_0 = BrewStatus;
        // @ts-ignore
        const __VLS_1 = __VLS_asFunctionalComponent1(__VLS_0, new {}({
            // @ts-ignore
            kind: "latte",
        }));
        const __VLS_2 = __VLS_1({
            kind: "latte",
        }, ...__VLS_functionalComponentArgsRest(__VLS_1));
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
            ...{ class: "card who" },
            'aria-label': "계정",
        });
        /** @type {__VLS_StyleScopedClasses['card']} */ ;
        /** @type {__VLS_StyleScopedClasses['who']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "badge" },
            'data-provider': (provider.value ?? 'none'),
            'aria-hidden': "true",
        });
        /** @type {__VLS_StyleScopedClasses['badge']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        (provider.value === 'google' ? 'G' : '?');
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({});
        (__VLS_unwrap(accountName, {})[0]);
        __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
            ...{ class: "note" },
        });
        /** @type {__VLS_StyleScopedClasses['note']} */ ;
        (account.value?.email ?? '이 기기에 로그인되어 있습니다.');
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            ...{ class: "card" },
            'aria-labelledby': "setup-title",
        });
        /** @type {__VLS_StyleScopedClasses['card']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "setup-title",
            ...{ class: "label" },
        });
        /** @type {__VLS_StyleScopedClasses['label']} */ ;
        let __VLS_5;
        /** @ts-ignore @type { | typeof __VLS_components.RouterLink | typeof __VLS_components.RouterLink} */
        RouterLink;
        // @ts-ignore
        const __VLS_6 = __VLS_asFunctionalComponent1(__VLS_5, new {}({
            // @ts-ignore
            ...{ class: "row" },
            // @ts-ignore
            to: "/me/holdings",
        }));
        const __VLS_7 = __VLS_6({
            ...{ class: "row" },
            to: "/me/holdings",
        }, ...__VLS_functionalComponentArgsRest(__VLS_6));
        /** @type {__VLS_StyleScopedClasses['row']} */ ;
        var __VLS_8;
        const { default: __VLS_10 } = __VLS_nonNull(__VLS_8.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "aside" },
        });
        /** @type {__VLS_StyleScopedClasses['aside']} */ ;
        (__VLS_unwrap(holdingAside, {})[0]);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
            ...{ class: "chevron" },
            'aria-hidden': "true",
        });
        /** @type {__VLS_StyleScopedClasses['chevron']} */ ;
        // @ts-ignore
        [ready, failed, provider, provider, accountName, account, holdingAside,];
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            ...{ class: "card" },
            'aria-labelledby': "account-title",
        });
        /** @type {__VLS_StyleScopedClasses['card']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "account-title",
            ...{ class: "label" },
        });
        /** @type {__VLS_StyleScopedClasses['label']} */ ;
        let __VLS_11;
        /** @ts-ignore @type { | typeof __VLS_components.RouterLink | typeof __VLS_components.RouterLink} */
        RouterLink;
        // @ts-ignore
        const __VLS_12 = __VLS_asFunctionalComponent1(__VLS_11, new {}({
            // @ts-ignore
            ...{ class: "row" },
            // @ts-ignore
            to: "/me/account",
        }));
        const __VLS_13 = __VLS_12({
            ...{ class: "row" },
            to: "/me/account",
        }, ...__VLS_functionalComponentArgsRest(__VLS_12));
        /** @type {__VLS_StyleScopedClasses['row']} */ ;
        var __VLS_14;
        const { default: __VLS_16 } = __VLS_nonNull(__VLS_14.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "aside" },
        });
        /** @type {__VLS_StyleScopedClasses['aside']} */ ;
        (provider.value ? providerLabel.value[provider.value] : '');
        __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
            ...{ class: "chevron" },
            'aria-hidden': "true",
        });
        /** @type {__VLS_StyleScopedClasses['chevron']} */ ;
        // @ts-ignore
        [provider, provider, providerLabel,];
        if (!installed.value) {
            __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
                ...{ class: "card" },
                'aria-labelledby': "install-title",
            });
            /** @type {__VLS_StyleScopedClasses['card']} */ ;
            __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
                id: "install-title",
                ...{ class: "label" },
            });
            /** @type {__VLS_StyleScopedClasses['label']} */ ;
            if (canInstall.value) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                    ...{ onClick: (install) },
                    type: "button",
                    ...{ class: "row row-btn" },
                });
                /** @type {__VLS_StyleScopedClasses['row']} */ ;
                /** @type {__VLS_StyleScopedClasses['row-btn']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "aside" },
                });
                /** @type {__VLS_StyleScopedClasses['aside']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
                    ...{ class: "chevron" },
                    'aria-hidden': "true",
                });
                /** @type {__VLS_StyleScopedClasses['chevron']} */ ;
            }
            else {
                __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                    ...{ onClick: (__VLS_unwrap(openGuide, {})[0]) },
                    type: "button",
                    ...{ class: "row row-btn" },
                });
                /** @type {__VLS_StyleScopedClasses['row']} */ ;
                /** @type {__VLS_StyleScopedClasses['row-btn']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
                __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
                    ...{ class: "aside" },
                });
                /** @type {__VLS_StyleScopedClasses['aside']} */ ;
                __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
                    ...{ class: "chevron" },
                    'aria-hidden': "true",
                });
                /** @type {__VLS_StyleScopedClasses['chevron']} */ ;
            }
            if (installNote.value) {
                __VLS_asFunctionalElement1(__VLS_intrinsics.p, __VLS_intrinsics.p)({
                    ...{ class: "note install-note" },
                    role: "status",
                });
                /** @type {__VLS_StyleScopedClasses['note']} */ ;
                /** @type {__VLS_StyleScopedClasses['install-note']} */ ;
                (installNote.value);
            }
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            ...{ class: "card" },
            'aria-labelledby': "version-title",
        });
        /** @type {__VLS_StyleScopedClasses['card']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "version-title",
            ...{ class: "label" },
        });
        /** @type {__VLS_StyleScopedClasses['label']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.div, __VLS_intrinsics.div)({
            ...{ class: "row version" },
        });
        /** @type {__VLS_StyleScopedClasses['row']} */ ;
        /** @type {__VLS_StyleScopedClasses['version']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "version-now" },
        });
        /** @type {__VLS_StyleScopedClasses['version-now']} */ ;
        (__VLS_unwrap(buildLabel, {})[0](__VLS_unwrap(currentBuild, {})[0]));
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({
            ...{ class: "version-state" },
            role: "status",
        });
        /** @type {__VLS_StyleScopedClasses['version-state']} */ ;
        (__VLS_unwrap(versionText, {})[0]);
        if (versionState.value === 'unknown') {
            __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                ...{ onClick: (checkVersion) },
                type: "button",
                ...{ class: "update-btn" },
            });
            /** @type {__VLS_StyleScopedClasses['update-btn']} */ ;
        }
        else {
            __VLS_asFunctionalElement1(__VLS_intrinsics.button, __VLS_intrinsics.button)({
                ...{ onClick: (update) },
                type: "button",
                ...{ class: "update-btn" },
                disabled: (versionState.value !== 'outdated'),
            });
            /** @type {__VLS_StyleScopedClasses['update-btn']} */ ;
            (versionState.value === 'updating' ? '업데이트 중' : versionState.value === 'outdated' ? '업데이트' : '최신');
        }
        __VLS_asFunctionalElement1(__VLS_intrinsics.section, __VLS_intrinsics.section)({
            ...{ class: "card" },
            'aria-labelledby': "info-title",
        });
        /** @type {__VLS_StyleScopedClasses['card']} */ ;
        __VLS_asFunctionalElement1(__VLS_intrinsics.h2, __VLS_intrinsics.h2)({
            id: "info-title",
            ...{ class: "label" },
        });
        /** @type {__VLS_StyleScopedClasses['label']} */ ;
        let __VLS_17;
        /** @ts-ignore @type { | typeof __VLS_components.RouterLink | typeof __VLS_components.RouterLink} */
        RouterLink;
        // @ts-ignore
        const __VLS_18 = __VLS_asFunctionalComponent1(__VLS_17, new {}({
            // @ts-ignore
            ...{ class: "row" },
            // @ts-ignore
            to: "/me/privacy",
        }));
        const __VLS_19 = __VLS_18({
            ...{ class: "row" },
            to: "/me/privacy",
        }, ...__VLS_functionalComponentArgsRest(__VLS_18));
        /** @type {__VLS_StyleScopedClasses['row']} */ ;
        var __VLS_20;
        const { default: __VLS_22 } = __VLS_nonNull(__VLS_20.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
            ...{ class: "chevron" },
            'aria-hidden': "true",
        });
        /** @type {__VLS_StyleScopedClasses['chevron']} */ ;
        // @ts-ignore
        [installed, canInstall, openGuide, installNote, installNote, buildLabel, currentBuild, versionText, versionState, versionState, versionState, versionState,];
        let __VLS_23;
        /** @ts-ignore @type { | typeof __VLS_components.RouterLink | typeof __VLS_components.RouterLink} */
        RouterLink;
        // @ts-ignore
        const __VLS_24 = __VLS_asFunctionalComponent1(__VLS_23, new {}({
            // @ts-ignore
            ...{ class: "row" },
            // @ts-ignore
            to: "/me/terms",
        }));
        const __VLS_25 = __VLS_24({
            ...{ class: "row" },
            to: "/me/terms",
        }, ...__VLS_functionalComponentArgsRest(__VLS_24));
        /** @type {__VLS_StyleScopedClasses['row']} */ ;
        var __VLS_26;
        const { default: __VLS_28 } = __VLS_nonNull(__VLS_26.slots);
        __VLS_asFunctionalElement1(__VLS_intrinsics.span, __VLS_intrinsics.span)({});
        __VLS_asFunctionalElement1(__VLS_intrinsics.span)({
            ...{ class: "chevron" },
            'aria-hidden': "true",
        });
        /** @type {__VLS_StyleScopedClasses['chevron']} */ ;
    }
    return {};
};
void [__VLS_template];
const __VLS_export = (await import('vue')).defineComponent({});
export default {};
