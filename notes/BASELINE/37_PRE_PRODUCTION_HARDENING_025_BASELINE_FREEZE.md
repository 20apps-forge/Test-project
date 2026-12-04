# Baseline 37 — Pre-`PRODUCTION-HARDENING-025-UPDATE` Freeze (`2026-12-04`)

- **Baseline ID:** `Baseline 37`
- **Timestamp:** `2026-12-04`
- **Status:** **Active Pre-Update Baseline Freeze** (matched 1:1 against [`notes/025-FULL-PROJECT-DEEP-FORENSIC-AUDIT-REPORT.md`](../025-FULL-PROJECT-DEEP-FORENSIC-AUDIT-REPORT.md))
- **Supersedes:** `Baseline 36` (`notes/BASELINE/36_POST_PRODUCTION_HARDENING_024_BASELINE_FREEZE.md`)
- **Upcoming Update Track:** [`notes/PRODUCTION-HARDENING-025-UPDATE/`](../PRODUCTION-HARDENING-025-UPDATE/README.md) (`Phase 01`–`Phase 04`, `AUDIT25-01`–`AUDIT25-20`)

---

## 1. Live Command Verification Snapshot at Freeze Time

Every verification gate below was executed live prior to freezing `Baseline 37`:

| Command | Exit Status | Verified Live Result |
| :--- | :---: | :--- |
| `npm run pages:sync` | `0` (PASS) | `Generated registries for 2 entry + 2 trg pages.` (`facebook-messenger`, `instagram-direct`, `support-center`, `windows-light-page`) |
| `npm run lint:app` (`tsc --noEmit`) | **NON-ZERO (FAIL)** | **9 TypeScript errors** across `5` files (`src/components/entryPages/index.ts`, `server.test.ts`, `src/App.Config.test.ts`, `src/components/pageConfig.test.ts`, `src/core/db/sqlStateStore.test.ts`) |
| `npm run lint:functions` | `0` (PASS) | Clean (`tsc -p functions/tsconfig.json --noEmit`) |
| `npm run lint:admin` | `0` (PASS) | Clean (`npm --prefix admin run typecheck`) |
| `npm run lint` | **NON-ZERO (FAIL)** | Short-circuited by `lint:app` failure |
| `npm test` | **NON-ZERO (FAIL)** | **`93` total tests — `79` pass, `14` fail** across `7` test files |
| `npm run build` | `0` (PASS) | `1720` modules (`652ms`), `dist/` clean (`dist/manage` & `dist/admin` absent) |
| `npm run build:admin` | `0` (PASS) | `1671` modules (`453ms`) -> `admin/dist/` |
| `npm run cf:build` | `0` (PASS) | Compiled Worker cleanly; `0` `node:` / `react` imports in `.wrangler/functions-dist` |
| `node --check manage/app.js && node --check manage/zip.js` | `0` (PASS) | Clean JS syntax |
| `npm audit --omit=dev` | `0` (PASS) | `0` production vulnerabilities |

---

## 2. Locked Inventory Matched Against Report `025`

| Area | Frozen State at `Baseline 37` | Matched Audit IDs |
| :--- | :--- | :--- |
| **Root TypeScript & Test Suite** | 9 TS errors in `lint:app`; 14 failing tests in `npm test`; orphaned `src/components/entryPages/index.ts:3` export & `withApiServer` typo in `server.test.ts:1173`. | `AUDIT25-01`, `AUDIT25-02` |
| **Legacy Admin Artifacts** | Orphaned `admin/app.js` (`41,665` B) and `admin/styles.css` (`13,203` B) remain alongside React V2 `admin/src/**`, failing `scripts/adminApp.test.ts:37`. | `AUDIT25-07` |
| **API Engine Security, Cache & Validation** | Open `/api/admin/*` when `API_AUTH_TOKEN` is unset; `GET /api/config` sends `Cache-Control: public` even when `REQUIRE_AUTH_FOR_READS=true`; single-origin CORS only; `DELETE` message overwrites missed-call `lastMsg` with `'No messages'`; `PATCH /api/admin/chats/:id` allows unknown keys; `POST /api/admin/config/rollback` skips non-object guard. | `AUDIT25-03`, `AUDIT25-04`, `AUDIT25-08`, `AUDIT25-09`, `AUDIT25-16` |
| **SQL / Edge Snapshot Sync** | `sqlStateStore.ts:260-280` omits `configHistory` instead of `[]` when table is empty. | `AUDIT25-17` |
| **Dev `/admin` Routing & Cross-Origin Preview** | `vite.config.ts:99` serves `/admin` without redirecting to `/admin/`, causing `./assets/*.js` to resolve to `/assets/*.js` (`text/html` MIME error -> blank screen); `X-Frame-Options: SAMEORIGIN` blocks cross-origin `LivePreviewPane`; `LivePreviewPane` lacks `http:`/`https:` scheme guard; `admin/vite.config.ts` uses relative `outDir: 'dist'`. | `AUDIT25-05`, `AUDIT25-06`, `AUDIT25-16` |
| **Admin V2 Forms & State** | Empty number input coerces `"" -> 0`; `handleUpdatePath` lacks prototype-key guard; `handleSendMsg`/`handleAddTask` clear user input on failed API calls & lack busy locks; stale `profileMode`/`profileScope`/`chatNames`/`taskDrafts`; `OverviewSection` shows `Degraded (503)` when offline; full-config overwrite on Save; `JsonInspectorSection` renders `"null"` when empty. | `AUDIT25-13`, `AUDIT25-14`, `AUDIT25-15` |
| **Public Runtime & Dead Configs** | `profiles.randomizeOnReload` ignores DB-hydrated config; `REQUIRE_AUTH_FOR_READS=true` breaks public app boot; clicking unread chat never clears local unread badge; 17 dead config fields in `App.Config.ts` & `page.config.tsx` exposed in Admin V2; stale `ChatsPage` entry popup copy. | `AUDIT25-10`, `AUDIT25-11`, `AUDIT25-12`, `AUDIT25-18` |
| **`/manage/` & Docs Parity** | `manage/app.js:105` has empty `PROTECTED_CORE_PAGE_IDS`; `8` verified Markdown/FeatureList vs source-code mismatches across `README.md`, `docs/**`, and `admin/CLOUDFLARE-DEPLOY.md`. | `AUDIT25-19`, `AUDIT25-20` |

---

## 3. Freeze Contract

No source code file may be modified outside the explicit **Scope Lock** of an approved phase inside `notes/PRODUCTION-HARDENING-025-UPDATE/`. Every phase must preserve all existing working features, UI design, layouts, and API contracts while fixing only its locked finding IDs.
