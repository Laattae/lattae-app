export const currentBuild = typeof __APP_BUILD__ === 'undefined' ? { id: 'dev', builtAt: '' } : __APP_BUILD__;
export function parseBuild(value) {
    const v = value;
    if (!v || typeof v.id !== 'string' || !/^[A-Za-z0-9._-]{1,80}$/.test(v.id) || typeof v.builtAt !== 'string' || Number.isNaN(Date.parse(v.builtAt)))
        return null;
    return { id: v.id, builtAt: v.builtAt };
}
export async function fetchLatestBuild(fetcher = fetch, now = Date.now()) {
    const response = await fetcher(`/version.json?t=${now}`, { cache: 'no-store', signal: AbortSignal.timeout(8000) });
    if (!response.ok)
        return null;
    return parseBuild(await response.json().catch(() => null));
}
export function buildLabel(build) {
    if (!build.builtAt)
        return build.id;
    const at = new Date(build.builtAt).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
    return `${at} · ${build.id.slice(-6)}`;
}
/**
 * 1) 새 서비스 워커를 받아 활성화되기를 기다린다(이 앱의 SW는 skipWaiting · clientsClaim).
 * 2) 새 워커가 없거나 제때 바뀌지 않으면 프리캐시만 지운다. 옛 워커도 캐시에 없으면 네트워크에서 받으므로 새 번들이 뜬다.
 * 3) 어느 쪽이든 다시 불러온다.
 */
export async function applyUpdate({ serviceWorker, caches, reload, timeoutMs = 8000 }) {
    let mode = 'cache-cleared';
    const registration = await serviceWorker?.getRegistration().catch(() => undefined);
    if (serviceWorker && registration) {
        let onChange;
        const changed = new Promise((resolve) => {
            const timer = setTimeout(() => resolve(false), timeoutMs);
            onChange = () => { clearTimeout(timer); resolve(true); };
            serviceWorker.addEventListener('controllerchange', onChange);
        });
        await registration.update().catch(() => undefined);
        const incoming = registration.installing ?? registration.waiting;
        incoming?.postMessage({ type: 'SKIP_WAITING' });
        if (incoming && await changed)
            mode = 'service-worker';
        if (onChange)
            serviceWorker.removeEventListener('controllerchange', onChange);
    }
    if (mode === 'cache-cleared' && caches) {
        const names = await caches.keys().catch(() => []);
        await Promise.all(names.filter((name) => name.startsWith('workbox-precache')).map((name) => caches.delete(name)));
    }
    reload();
    return mode;
}
