# lattae-app

**라때의 사용자 앱(Vue 3 PWA).** 보유 종목의 급변 알림을 받고, 왜 움직였는지와 그 근거를 본다.

라때는 보유 종목이 급하게 움직이면 바로 알리고, 그 이유를 근거와 함께 설명하는 서비스다. 전체 구조는 [조직 소개](https://github.com/Laattae)에 있다.

## 화면

| 경로 | 화면 | 하는 일 |
| --- | --- | --- |
| `/home` | 홈 | 보유 종목, 급변 알림함, 관심 테마 현황 |
| `/moves/:id` | 급변 상세 | 추론한 이유, 근거 기사·공시와 관련도, 함께 볼 소식 |
| `/mindmap` | 연결 지도 | 보유 종목과 뉴스에 함께 나온 표현을 그래프로 본다 |
| `/themes/:key` | 테마 추이 | 테마 등락률의 변화 |
| `/reels`, `/search` | 숏폼 피드 | 보유 종목에 맞춰 순서를 정한 뉴스 영상 |
| `/onboarding`, `/me` | 포트폴리오, 내 정보 | 종목과 비중 입력, 알림 기준 설정 |

증권 계좌는 연동하지 않는다. 종목과 비중만 직접 입력한다.

## 데이터가 오는 곳

```mermaid
flowchart LR
    push[FCM 푸시] --> sw[서비스 워커] --> app[lattae-app]
    api[lattae-api<br/>계정 · 포트폴리오 · 알림함 · 피드] --> app
    alert[lattae-alert<br/>급변 상세 · 테마 현황] --> app
    media[feed-media<br/>영상 · 썸네일 · 목록] --> app
    app -->|노출 · 시청 · 좋아요 · 도움 됨| api
```

## 신경 쓴 점

- **예시 데이터를 보여 주지 않는다.** 데이터가 없으면 빈 화면, 연결에 실패하면 오류로 나눠 표시한다. [데이터 정책](docs/data-policy.md)
- **추론임을 드러낸다.** 이유마다 최근접 추론인지 최종 추론인지 표시하고, 근거 원문으로 연결한다. [ADR 0044](https://github.com/Laattae/.github/blob/main/adr/0044-nearest-and-final-inference.md)
- **요청을 줄인다.** 같은 데이터를 동시에 부르면 한 번만 요청한다. 급변 10건을 보여 주는 홈 화면의 조회가 33번에서 12번으로 줄었다(테스트 기준). [ADR 0040](https://github.com/Laattae/.github/blob/main/adr/0040-app-theme-status-and-feed-cache.md)
- **끊겨도 기록을 잃지 않는다.** 피드 반응은 계정별 IndexedDB에 쌓아 두고 다시 보낸다. 서버는 이벤트 ID로 중복을 막는다. [ADR 0060](https://github.com/Laattae/.github/blob/main/adr/0060-behavior-and-evaluation-data.md)

## 구조

```
src/
  views/      화면
  components/ 공통 부품
  api/        서버 호출과 메모리 캐시(query-cache)
  feed/       추천 순위, 재생 집계, 오프라인 대기열
  mindmap/    연결 지도(AntV G6)
  explain/    급변 설명 평가 기록
  sw.ts       푸시 수신과 알림 클릭 처리
```

## 실행

```sh
npm install
cp .env.example .env.local   # API 주소와 Firebase 웹 설정을 채운다
npm run dev
```

서비스 워커는 개발 서버에서 돌지 않는다. 푸시는 `npm run build && npm run preview`로 확인한다.

## 테스트

```sh
npm run test:run     # Node 내장 테스트
npm run type-check
npm run build
```

## 더 보기

- [숏폼 피드: 영상 목록, 재생 집계, 태그 추천](docs/feed.md)
- [연결 지도 설계](https://github.com/Laattae/lattae-app/blob/main/docs/plans/2026-12-21-news-mindmap.md)
