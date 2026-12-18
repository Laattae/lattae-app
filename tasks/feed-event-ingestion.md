# 피드 행동 DB 적재

사용자가 승인한 브라우저 버퍼 → 인증 API → PostgreSQL 저장 방식으로 구현한다. Docker/WSL은 시작하지 않는다.

## 계약과 완료 조건
- 계정별 IndexedDB 대기열에 UUID와 원래 발생 시각을 보존한다. 50개씩 전송하고 서버가 확인한 ID만 삭제한다. 실패/오프라인은 재전송한다.
- POST `/api/me/feed/events`: `{events:[{eventId,sessionId,feedId,type,occurredAt,sequence,source,durationSeconds,watchedSeconds?,on?,playbackId?,newsTags,stockTags,stockCodes}]}` → `{acceptedEventIds:[]}`. type은 impression/click/view/like/save, source는 grid/player. uid는 JWT에서만 구한다.
- `(uid,event_id)` 중복 방지. 전체 배치를 검증한 뒤 한 트랜잭션으로 저장한다. 기존 reel_event는 유지한다.
- GET `/api/me/feed/history`는 최신 1000개 피드의 Reaction 맵을 반환한다. 서버 이력에 아직 전송되지 않은 로컬 이벤트를 덧씌워 추천을 복원한다.
- 계정 전환 시 이전 계정 이벤트를 새 토큰으로 전송하지 않는다. 게스트 기록을 로그인 계정으로 합치지 않는다.
- 화면에 실제 표시된 피드 노출, 명시적 클릭, 좋아요/저장 토글, 플레이어 실제 시청을 기록한다. 그리드 자동 미리보기는 시청으로 계산하지 않는다.
- view.watchedSeconds는 playbackId별 누적 스냅샷이며 합산하지 않는다. 5초 간격과 중지/이탈 시 기록하며 짧은 시청은 skip으로 해석한다.

## 순서와 검증
1. API/마이그레이션/검증 및 중복·순서·계정 테스트 (backend worker).
2. IndexedDB/재전송 및 실패·부분 응답·동시 입력 테스트 (outbox worker).
3. 화면 기록/인증 전송/서버 이력 복원 및 회귀 테스트 (root).
4. `npm.cmd run test:run`, `npm.cmd run build`, `gradlew.bat test`, 격리 브라우저에서 IndexedDB와 실제 화면 기록 확인. 실행할 수 없는 검증은 원인을 명시한다.
5. 인증/데이터 저장 경계의 독립 코드 리뷰 후 발견 사항 수정.

설정은 기존 Firebase와 VITE_API_BASE_URL을 사용한다. API 미설정/게스트는 로컬 큐에 보관한다. 스토리지 차단 시 메모리로 유지하고 저장 실패를 표시한다. 서버 배포 및 DB 마이그레이션 실제 적용은 이 로컬 구현 범위 밖이다.
