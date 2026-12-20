# lattae-app

## YouTube 영상과 출처 아이콘

`VITE_API_BASE_URL`이 설정되면 실제 `/api/feed/youtube` 공개 목록을 기존 MP4 카탈로그와 합쳐 추천·검색에 사용합니다. API/Flyway V9와 운영 수집 설정을 먼저 배포해야 합니다. API 키는 앱에 넣지 않습니다. 기본 영상은 `provider` 미지정 또는 `lattae`, 외부 영상은 `youtube`와 안전한 `youtubeVideoId`/`thumbnailUrl`로 구분합니다. 출처 이름 오른쪽의 아이콘은 영상 제공 경로이며 계정 인증 표시가 아닙니다.

YouTube는 공식 IFrame Player API로 재생하며 실제 플레이어가 절반 넘게 보이고 해당 카드가 활성·전경인 경우에만 음소거 자동 재생을 시도합니다. 차단 시 기본 재생 컨트롤을 사용하고 삭제·임베드 거부는 오류를 표시합니다. 플레이어 위에 제목·버튼·그라데이션을 올리지 않습니다. 초기 YouTube 연결 허용 전에는 iframe·외부 스크립트·YouTube 썸네일을 로드하지 않으며 영상 아래에서 연결을 끌 수 있습니다. 기존 라떼 영상은 같은 전체 화면 오버레이를 유지합니다.

YouTube 플레이어는 공식 API만으로 광고와 콘텐츠 진행, seek를 모두 확실하게 구분할 수 없어 **YouTube `play`/`view` 및 시청 시간·완주율은 추정하지 않습니다.** 실제 활성·전경·과반 노출된 준비 완료 플레이어의 impression과 앱의 좋아요·저장·클릭만 기록하며 YouTube 자체 조회수·좋아요와 합치지 않습니다. 라떼 MP4의 기존 계측은 유지합니다.

실제 유튜브 목록이 있으면 네이티브 카탈로그가 없더라도 경고를 표시하고 해당 목록을 사용합니다. 종목 마스터가 없으면 없는 상태로 유지하며 이름·태그를 만들지 않습니다. 설정된 API의 실패·잘못된 형식은 빈 성공으로 대체하지 않습니다. 삭제된 로컬 카탈로그·썸네일을 재생성하지 않습니다.

## 재생 집계와 운영 숨김

유튜브 반응의 오프라인 버퍼에는 외부 영상 길이를 저장하지 않으며, 추천 실행에서 유튜브 항목의 제목·설명·길이 snapshot은 생략합니다. ID·순위와 앱 자체 반응을 사용해 추천 평가를 유지하고 YouTube API 메타데이터의 장기 복사본을 만들지 않습니다.

실제 전경 player에서 최소1ms의 진행이 발생하면 안정적인 playbackId와 `play` 이벤트를 기록합니다. 완료 후 다시 시작하면 새 playbackId/replay=true로 기록합니다. 일시정지·재개·seek·버퍼링과 시청 heartbeat는 새 조회가 아닙니다. 그리드 썸네일 미리보기와 관리자 미리보기는 집계하지 않습니다. 기존 계정별 IndexedDB 재전송과 ACK 삭제 정책은 유지합니다.

API/Flyway V7을 먼저 반영하세요. API가 설정돼 있으면 `/api/feed/visibility`의 숨김 목록을 실제 카탈로그 context에 적용해 추천·검색·선택 피드에서 제외합니다. 설정된 API 조회 실패는 숨김을 무시하는 대신 오류로 표시합니다. 원본 미디어 접근 권한을 차단하는 기능은 아닙니다.

## Production data

The app uses Firebase Google sign-in, the configured stock master API, server portfolio
storage, and the actual video catalog. Unsupported login providers and example
portfolios are removed. User-entered local portfolio drafts remain account scoped.
Home alerts, stock quotes and legacy text-card reels stay empty until their real
list APIs exist. Missing move details show no record; network/server failures show
errors. Explicitly simulated move records are excluded. No sample market records
are bundled into the application.

## Local news video feed

The search screen and `/reels` use the real video catalog served at
`/feed-media/catalog.json`. Move-detail links open actual server records; missing
records show an empty state and service failures show an error. Each real article appears once per feed session. The player
loads only the active video and its immediate neighbors; the next batch is ranked
using the most recent reactions, without moving already rendered results.

```sh
npm run feed:catalog
npm run feed:thumbnails
npm run dev
npm run test:run
npm run build
```

The importer reads these sibling project files without executing SQL or changing
the originals:

- `../feed_outputs/output/videos/feed-*.mp4`
- `../feed_outputs/output/dump-audit-expanded.sql` (`article` and `scene` COPY data)
- `../NewsTag/data/processed/seed_keywords.json` and `data/raw/tag_map.csv`
- `../StocksTag/data/export/stock_tag.csv`, `data/tag_synonyms.csv`, `data/alias_manual.csv`

Only completed articles whose authoritative video path exists are included. Duplicate
renders, experimental videos, incomplete records and missing files are skipped.
The current snapshot contains 575 videos and profiles for 351 stocks. Regenerate the
catalog when the source snapshot or videos change. Videos are streamed from the
sibling folder by local Vite/preview middleware with byte-range support, never copied
into the repository or bundled into a production build.

The search grid uses 320px WebP frames extracted one second into each real video.
`feed:thumbnails` requires FFmpeg on PATH, `FFMPEG_PATH`, or the existing local
`../feed_outputs/.local/tools/ffmpeg/ffmpeg.exe`. It skips existing nonempty outputs.
The catalog, posters and MP4s are **not** checked in. Their source of truth is the
private GCS bucket that Infra's `feed-media` serves under `https://www.lattae.store/feed-media/`
(`videos/`, `thumbnails/`, `catalog.json`; see Infra README §5). `feed:catalog` and
`feed:thumbnails` write local copies to the git-ignored `public/feed/`. The visible tile nearest the unobscured viewport
center plays a muted looping preview. Only one tile loads video at a time; leaving
the viewport, hiding the tab or leaving the screen releases that video's source.
Reduced-motion users see static posters. Automatic previews do not create watch/skip
or interest signals; opening a video and watching in the player does.

### Tag recommendation baseline

News themes use NewsTag's seed keyword dictionary with at least two distinct,
non-generic keyword matches. This is a **keyword baseline**, not inference from the
trained LR joblib model. The catalog records that distinction in `provenance`.
Unmatched news stays untagged. Existing interests such as 바이오 and 플랫폼 map to
바이오·제약 and 인터넷·게임.

Business relevance uses StocksTag's evidence-backed product, application, customer,
raw-material and exposure tags. Only `confidence=1` and `match_excluded=False` rows
participate. Matching uses approved synonyms and Latin-token boundaries. Region and
industry-code tags are not used as text matches. Stock identifiers are direct company
mentions; a business-tag overlap is an indirect relevance signal, not a claim that
the company is mentioned or its price will rise.

Initial score: direct holding mention 6; business-tag overlap up to 4; selected
news themes up to 3; a held stock's theme 0.8; behavior affinity clamped to ±4;
freshness 0–1 (7-day exponential decay); recent exposure penalty up to 5 (7-day
decay). Likes contribute 2, saves 3, ≥80% actual playback 1, quick skips −1.5;
these signals decay over 14 days. Adjacent shared companies/themes receive penalties.
Every fifth result reserves an exploration slot. These are configurable-in-code
heuristics, not measured optimal weights or validated recommendation quality.

Local history stores the latest reversible like/save state and bounded watch ratio
per article, scoped by Firebase UID when available, otherwise a local guest scope.
Seeking, hidden tabs and buffering do not count as watched content. Only
successfully played videos can create watch/skip signals. Full or blocked storage
falls back to session memory with a storage notice. When configured, the authenticated
API stores the queued actions and restores recommendation history across devices.

### Connecting storage later

All three are requested under `/feed-media/` (`catalog.json`, `thumbnails/feed-*.webp`,
`feed-*.mp4`). In `npm run dev` / `preview`, `scripts/local-feed-media.mjs` serves local copies
(`public/feed/`, `../feed_outputs/output/videos/`) with byte ranges and proxies anything missing
to production (`FEED_MEDIA_ORIGIN`, default `https://www.lattae.store`). Production needs no build
variables; `VITE_FEED_CATALOG_URL`, `VITE_FEED_POSTER_BASE_URL` and `VITE_FEED_MEDIA_BASE_URL`
can still point elsewhere. Publishing new videos is an upload to the bucket — no app rebuild.
`src/api/feed.ts` owns loading and local history, while `src/feed/ranking.ts` is pure
recommendation logic. A future API can replace these data boundaries independently.

Behavior checks use Node's built-in test runner with TypeScript stripping because
the package registry is unavailable and the cached Vitest dependency set is incomplete.
No new runtime dependencies are required.

### Read caching and request counts

The home screen shares one portfolio, one inbox and one detail read per distinct move.
For ten moves the regression fixture performs 12 reads instead of the previous 33.
`src/api/query-cache.ts` coalesces overlapping reads and keeps bounded, memory-only copies:

| Data | Cache lifetime |
| --- | --- |
| Portfolio | 30 seconds |
| Alert inbox and move details | 10 seconds |
| Mixed feed catalog, including YouTube | 30 seconds |
| Native catalog and stock master queries | 5 minutes |

Authenticated reads are scoped to the current account. Login/logout, account changes and
portfolio writes invalidate their cache; late responses cannot restore an invalidated entry.
Errors remain errors and are retried on the next read. Feed visibility is checked afresh
on each load; only simultaneous visibility requests are combined. Ranking requests and
interaction/event uploads are not cached. There is no new polling or persistent API cache.

This template should help get you started developing with Vue 3 in Vite.

## Recommended IDE Setup

[VS Code](https://code.visualstudio.com/) + [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (and disable Vetur).

## Recommended Browser Setup

- Chromium-based browsers (Chrome, Edge, Brave, etc.):
  - [Vue.js devtools](https://chromewebstore.google.com/detail/vuejs-devtools/nhdogjmejiglipccpnnnanhbledajbpd)
  - [Turn on Custom Object Formatter in Chrome DevTools](http://bit.ly/object-formatters)
- Firefox:
  - [Vue.js devtools](https://addons.mozilla.org/en-US/firefox/addon/vue-js-devtools/)
  - [Turn on Custom Object Formatter in Firefox DevTools](https://fxdx.dev/firefox-devtools-custom-object-formatters/)

## Type Support for `.vue` Imports in TS

TypeScript cannot handle type information for `.vue` imports by default, so we replace the `tsc` CLI with `vue-tsc` for type checking. In editors, we need [Volar](https://marketplace.visualstudio.com/items?itemName=Vue.volar) to make the TypeScript language service aware of `.vue` types.

## Customize configuration

See [Vite Configuration Reference](https://vite.dev/config/).

## Project Setup

```sh
npm install
```

### Compile and Hot-Reload for Development

```sh
npm run dev
```

### Type-Check, Compile and Minify for Production

```sh
npm run build
```
