/** 당겨서 새로고침 훅. 계산은 pull-refresh.ts에 있다. */
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { PULL_HOLD, PULL_TRIGGER, pullDistance } from './pull-refresh';
export function usePullToRefresh(scroller, refresh) {
    const distance = ref(0);
    const refreshing = ref(false);
    let startY = null;
    let el = null;
    function start(e) {
        startY = !refreshing.value && el && el.scrollTop <= 0 && e.touches.length === 1 ? e.touches[0].clientY : null;
    }
    function move(e) {
        if (startY === null || !el)
            return;
        const dy = e.touches[0].clientY - startY;
        if (dy <= 0 || el.scrollTop > 0) {
            distance.value = 0;
            if (dy <= 0)
                startY = null;
            return;
        }
        e.preventDefault(); // iOS 바운스 대신 표시를 늘린다
        distance.value = pullDistance(dy);
    }
    async function end() {
        if (startY === null)
            return;
        startY = null;
        if (distance.value < PULL_TRIGGER) {
            distance.value = 0;
            return;
        }
        refreshing.value = true;
        distance.value = PULL_HOLD;
        try {
            await refresh();
        }
        catch { /* 화면이 자기 오류 표시를 한다 */ }
        finally {
            refreshing.value = false;
            distance.value = 0;
        }
    }
    onMounted(() => {
        el = scroller.value;
        el?.addEventListener('touchstart', start, { passive: true });
        el?.addEventListener('touchmove', move, { passive: false });
        el?.addEventListener('touchend', end);
        el?.addEventListener('touchcancel', end);
    });
    onBeforeUnmount(() => {
        el?.removeEventListener('touchstart', start);
        el?.removeEventListener('touchmove', move);
        el?.removeEventListener('touchend', end);
        el?.removeEventListener('touchcancel', end);
        el = null;
    });
    return { distance, refreshing };
}
