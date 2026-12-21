/**
 * 검색(피드) 그리드의 마지막 결과를 메모리에 둔다(stale-while-revalidate).
 * 다시 들어오면 로딩 없이 그대로 보이고, 오래됐으면(staleMs) 보인 채로 뒤에서 다시 받는다.
 * 계정이 바뀌면(feedAccountEpoch) 쓰지 않는다. 새로고침(앱 다시 열기)하면 사라진다.
 */
export interface GridSnapshot<T> {
  epoch: number
  savedAt: number
  value: T
  /** 펼쳐 둔 개수와 스크롤 위치(돌아왔을 때 이어 보기) */
  count: number
  scrollTop: number
}

export function createGridCache<T>({ now = Date.now, staleMs = 5 * 60_000 }: { now?: () => number; staleMs?: number } = {}) {
  let snapshot: GridSnapshot<T> | null = null
  return {
    save(epoch: number, value: T, count: number) {
      snapshot = { epoch, savedAt: now(), value, count, scrollTop: 0 }
    },
    /** 떠날 때 위치만 갱신한다(받은 시각은 그대로). */
    remember(epoch: number, count: number, scrollTop: number) {
      if (snapshot && snapshot.epoch === epoch) snapshot = { ...snapshot, count, scrollTop }
    },
    read(epoch: number): { snapshot: GridSnapshot<T>; stale: boolean } | null {
      if (!snapshot || snapshot.epoch !== epoch) return null
      return { snapshot, stale: now() - snapshot.savedAt >= staleMs }
    },
    clear() { snapshot = null },
  }
}
