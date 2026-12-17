# Local video feed and tag recommendations

## Scope and decisions

Use the existing `../feed_outputs/output/videos` videos and the read-only PostgreSQL
COPY dump `../feed_outputs/output/dump-audit-expanded.sql`. The dump's article video
path is authoritative: ignore experimental renders, stale versions and missing files.
Do not execute SQL, copy videos into Git, change a database, or upload media.

NewsTag's 15-theme seed dictionary provides explicitly labelled keyword tags for the
offline baseline. The trained joblib model is not run or represented as having run.
Require two distinct useful keyword matches; leave unrelated articles untagged.
StocksTag's exported CSV supplies evidence-backed business tags, approved synonyms,
confidence and matching exclusions. Only confidence=1, non-excluded, relevant axes
participate; region and industry codes are not textual recommendation signals.

Score explicit holdings, weighted business-tag overlap, selected news interests,
recent persistent reactions and article freshness. Reserve every fifth result for
exploration; penalize adjacent shared themes/companies. Emit each article once per
session, fetch bounded batches, keep already rendered order stable, and stop when
exhausted. Cold starts still work without holdings or reactions. Weights are initial
heuristics, not validated recommendation quality claims.

Keep the current visual language and existing mock detail routes. The search feed
uses the real catalog; selected videos open the existing reel route. Video playback
records actual foreground playing time, not page dwell, buffering or hidden time.
Store reactions per signed-in account locally. Isolate feed contracts and repository
from recommendation math so an API/catalog URL and storage origin can replace local
assets later. Local Vite/preview middleware serves only validated MP4 names with range
support; production requires uploading catalog/media and configuring their URLs.

## Implementation and validation

1. Import catalog and tag metadata without media copies. Test COPY escaping, quoted
   CSV, authoritative video selection, exclusions, keyword boundaries and untagged news.
2. Add pure scoring/session/history modules. Test holdings, indirect stock tag matches,
   aliases for interests, reactions/undo, decay, exploration, diversity and exhaustion.
3. Connect search and video playback with loading/error/end states and bounded loading.
   Verify real video requests, range responses and persistent reactions in a browser.
4. Run `npm run test:run`, `npm run feed:catalog`, `npm run build`, inspect the final diff.
   Commit/push only this task's changes (authorized by the user); preserve pre-existing
   unstaged edits in other files.

## Commands and files

Vue 3/TypeScript, existing Vite app. Vitest installation was attempted but the registry
is inaccessible and its offline cache is incomplete. Use Node's built-in test runner
with TypeScript stripping so checks remain executable without dependencies. Importer and local
media middleware live under `scripts/`, pure types/ranking/history under `src/feed/`,
catalog repository under `src/api/feed.ts`, player component under `src/components/`.
Catalog is `public/feed/catalog.json`; media remains outside the app checkout.

## Thumbnail and scroll-preview scope

Generate WebP posters at one second from each catalog video using local FFmpeg,
without copying MP4s. Replace text-only tiles with the poster and a short title
overlay. Select exactly one tile nearest the unobscured viewport center when at
least 60% visible. Use muted inline loop playback, unload on exit/unmount/hidden tab,
and respect reduced motion. Do not train on automatic preview views. `posterPath`
is a safe optional catalog field and storage origin can be configured later.

The user subsequently instructed that frontend, Docker and WSL remain off. The
temporary frontend test server was stopped. Final thumbnail/preview changes are
verified by geometry tests, artifact checks and the production build; no frontend
server was restarted for live verification of that added scope.

## Progress

- [x] Catalog and importer checks
- [x] Recommendation and history checks
- [x] Core player/browser checks; final preview geometry tests and build
- [ ] Final build, commit and push

Validation: 22 Node tests pass and `npm run build` passes (existing PWA
`inlineDynamicImports` deprecation warning). Real Chrome checks before the frontend
shutdown covered MP4 playback, one playing video, 8→16 item loading, ≤3 mounted
player videos, persistent likes, search/empty results and widths 320/390/768/1024/1440.
Independent review found exploration could promote skipped topics and route changes
could lose the outgoing view; both were corrected, with a skipped-topic regression.
