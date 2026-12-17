import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type Auth,
  type User,
} from 'firebase/auth'
import { firebaseApp, firebaseConfigured } from './firebase'

/** Firebase Authentication 구글 로그인. Firebase 설정(.env.local)이 없으면 쓰지 않는다. */
export const googleAuthEnabled = firebaseConfigured

function auth(): Auth {
  return getAuth(firebaseApp())
}

/** 로그인 상태 복원(새로고침, 리다이렉트 복귀)이 끝난 뒤의 사용자. */
export async function currentGoogleUser(): Promise<User | null> {
  if (!googleAuthEnabled) return null
  const a = auth()
  await a.authStateReady()
  return a.currentUser
}

/** 사용자가 창을 닫거나 취소한 경우 */
export class SignInCancelled extends Error {}

export async function signInWithGoogle(): Promise<User> {
  const a = auth()
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  try {
    return (await signInWithPopup(a, provider)).user
  } catch (e) {
    const code = (e as { code?: string }).code
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') throw new SignInCancelled()
    if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
      // 페이지를 떠났다가 돌아온다. 복귀 후 currentGoogleUser()가 사용자를 돌려준다.
      await signInWithRedirect(a, provider)
      return new Promise<never>(() => {})
    }
    throw e
  }
}

export async function signOutGoogle(): Promise<void> {
  if (googleAuthEnabled) await signOut(auth())
}

/** 서버(API)에 보낼 Firebase ID 토큰. 서버는 firebase-admin verifyIdToken으로 검증한다. */
export async function googleIdToken(): Promise<string | null> {
  const user = await currentGoogleUser()
  return user ? user.getIdToken() : null
}
