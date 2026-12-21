import { createApp } from 'vue';
import App from './App.vue';
import { router } from './router';
import { getAlertTargets, getPortfolio } from './api/lattae';
import { resumePush } from './lib/push';
import { startFeedEventSync } from './api/feed-events';
import { startRecommendationSync } from './api/recommendation-events';
import { startExplanationSync } from './api/explanation-events';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import './assets/main.css';
createApp(App).use(router).mount('#app');
startFeedEventSync();
startRecommendationSync();
startExplanationSync();
// 알림이 켜져 있으면 토큰을 다시 등록하고 포그라운드 수신을 연다.
getPortfolio().then(async (portfolio) => {
    if (portfolio?.notificationsEnabled)
        await resumePush(await getAlertTargets(portfolio));
}).catch(error => console.warn('[push] subscription refresh failed', error));
