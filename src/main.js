import { createApp } from 'vue';
import App from './App.vue';
import { router } from './router';
import { getAlertTargets, getPortfolio } from './api/lattae';
import { resumePush } from './lib/push';
import { captureInstallPrompt } from './lib/install';
import { startFeedEventSync } from './api/feed-events';
import { startRecommendationSync } from './api/recommendation-events';
import { startExplanationSync } from './api/explanation-events';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import './assets/main.css';
// 설치 창 이벤트(beforeinstallprompt)는 페이지가 뜰 때 한 번 온다. 화면보다 먼저 받아 둔다
captureInstallPrompt();
createApp(App).use(router).mount('#app');
startFeedEventSync();
startRecommendationSync();
startExplanationSync();
// 알림이 켜져 있으면 토큰을 다시 등록하고 포그라운드 수신을 연다.
getPortfolio().then(async (portfolio) => {
    if (portfolio?.notificationsEnabled)
        await resumePush(await getAlertTargets(portfolio));
}).catch(error => console.warn('[push] subscription refresh failed', error));
