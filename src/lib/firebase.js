import { getApps, initializeApp } from 'firebase/app';
/** 앱과 서비스 워커가 같은 설정을 쓴다. 값은 .env.local의 VITE_FIREBASE_*다. */
export const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
};
export const firebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);
export function firebaseApp() {
    return getApps()[0] ?? initializeApp(firebaseConfig);
}
export function toNotification(data) {
    if (!data?.title)
        return null;
    return {
        title: data.title,
        options: {
            body: data.body,
            tag: data.tag,
            icon: '/lattae-icon-192.png',
            badge: '/lattae-icon-192.png',
            data: { link: data.link, moveId: data.moveId },
        },
    };
}
