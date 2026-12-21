export function formatPrice(value) {
    return `${value.toLocaleString('ko-KR')}원`;
}
export function formatPct(value) {
    const abs = Math.abs(value).toFixed(1);
    if (value > 0)
        return `+${abs}%`;
    if (value < 0)
        return `-${abs}%`;
    return '0.0%';
}
export function changeDirection(value) {
    if (value > 0)
        return 'up';
    if (value < 0)
        return 'down';
    return 'flat';
}
export function spokenChange(value) {
    const abs = Math.abs(value).toFixed(1);
    if (value > 0)
        return `상승 ${abs}%`;
    if (value < 0)
        return `하락 ${abs}%`;
    return '보합 0.0%';
}
export function causeLabel(cause) {
    const labels = {
        earnings: '실적',
        contract: '공급계약',
        offering: '증자',
        policy: '정책',
        theme: '테마',
        market: '시장 전체',
        stock: '종목 고유',
        unknown: '최근접 추론',
    };
    return labels[cause];
}
export function scopeLabel(scope) {
    const labels = {
        market: '시장 전체',
        theme: '테마 동반',
        stock: '종목 고유',
    };
    return labels[scope];
}
export function formatWhen(iso) {
    return new Intl.DateTimeFormat('ko-KR', {
        month: 'numeric',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
        timeZone: 'Asia/Seoul',
    }).format(new Date(iso));
}
// 설명이 아직 도착하지 않았을 때만 보인다(서버는 급변마다 최근접 추론을 만든다, ADR 0044)
export const UNKNOWN_LINE = '시장 · 업종 흐름과 관련 자료로 이유를 추론하고 있습니다.';
export const STAGE_LABEL = { nearest: '최근접 추론', final: '최종 추론' };
/** 설명의 단계. 서버가 준 값이 없으면(예전 기록) 원인 유형으로 정한다. */
export function stageOf(move) {
    return move.stage ?? (move.causeType === 'unknown' ? 'nearest' : 'final');
}
