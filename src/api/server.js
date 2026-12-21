/**
 * lattae-api(Spring) 경계다. 로그인한 사용자 본인의 데이터만 다룬다.
 * 요청마다 Firebase ID 토큰을 Authorization: Bearer로 보낸다.
 */
import { currentGoogleUser } from '@/lib/auth';
const baseUrl = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');
/** API 주소가 설정돼 있을 때만 서버에 저장한다. 없으면 이 기기(localStorage)에 저장한다. */
export const serverEnabled = Boolean(baseUrl);
async function request(path, init = {}, expectedUid) {
    const user = await currentGoogleUser();
    if (!user)
        throw new Error('로그인이 필요합니다');
    if (expectedUid && user.uid !== expectedUid)
        throw new Error('계정이 변경되었습니다.');
    const token = await user.getIdToken();
    if ((await currentGoogleUser())?.uid !== user.uid)
        throw new Error('계정이 변경되었습니다.');
    return fetch(`${baseUrl}${path}`, {
        ...init,
        headers: { ...init.headers, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    });
}
/** 저장된 포트폴리오. 아직 없으면 null이다. */
export async function fetchPortfolio(expectedUid) {
    const res = await request('/api/me/portfolio', {}, expectedUid);
    if (res.status === 404)
        return null;
    if (!res.ok)
        throw new Error(`fetchPortfolio ${res.status}`);
    return (await res.json());
}
export async function putPortfolio(portfolio, expectedUid) {
    const res = await request('/api/me/portfolio', { method: 'PUT', body: JSON.stringify(portfolio) }, expectedUid);
    if (!res.ok)
        throw new Error(`putPortfolio ${res.status}`);
}
export async function fetchAlerts(days = 30, expectedUid) {
    const res = await request(`/api/me/alerts?days=${days}`, {}, expectedUid);
    if (!res.ok)
        throw new Error(`fetchAlerts ${res.status}`);
    return (await res.json()).alerts;
}
/** 피드 반응 한 건. eventId가 같으면 서버는 한 번만 저장한다. */
export async function sendReelEvent(event) {
    const res = await request('/api/me/reel-events', { method: 'POST', body: JSON.stringify(event) });
    if (!res.ok)
        throw new Error(`sendReelEvent ${res.status}`);
}
/** 종목별 피드 선호 점수(야간 배치가 계산). 높을수록 피드 앞쪽에 둔다. */
export async function fetchAffinity() {
    const res = await request('/api/me/feed/affinity');
    if (!res.ok)
        throw new Error(`fetchAffinity ${res.status}`);
    return (await res.json());
}
