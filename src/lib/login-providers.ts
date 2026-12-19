import type { AuthProvider } from '../mocks/api'

export interface LoginProvider {
  id: AuthProvider
  label: string
}

/** 로그인 화면에 그릴 수 있는 수단 전체. 순서가 화면 순서다. */
export const LOGIN_PROVIDERS: readonly LoginProvider[] = [
  { id: 'kakao', label: '카카오로 로그인' },
  { id: 'google', label: '구글로 로그인' },
  { id: 'apple', label: '애플로 로그인' },
]

/**
 * 로그인 화면에 보이는 수단.
 *
 * 지금은 실제 로그인이 붙은 구글만 보인다. 카카오·애플은 아직 목(mock) 로그인이라
 * 화면에서만 숨겼고, 코드와 signIn/getSession 처리는 그대로 남아 있다.
 * 다시 켜려면 이 목록에 id를 추가하면 된다.
 *
 * 구글은 Firebase 설정이 없는 환경(googleAuthEnabled === false)에서도 목 로그인으로
 * 동작하므로(src/mocks/api.ts signIn) 항상 보여도 화면이 막히지 않는다.
 */
export const ENABLED_LOGIN_PROVIDERS: readonly AuthProvider[] = ['google']

export function visibleLoginProviders(
  enabled: readonly AuthProvider[] = ENABLED_LOGIN_PROVIDERS,
): LoginProvider[] {
  const shown = LOGIN_PROVIDERS.filter((provider) => enabled.includes(provider.id))
  // 설정 실수로 목록이 비면 화면에 버튼이 하나도 없게 되므로 구글로 되돌린다.
  return shown.length ? shown : LOGIN_PROVIDERS.filter((provider) => provider.id === 'google')
}
