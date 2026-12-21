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
        unknown: '원인 미확인',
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
export const UNKNOWN_LINE = '확인된 공시·뉴스 없음 · 원인 미확인';
