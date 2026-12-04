# 005 — Actual Implementation Status Tracker (`PRODUCTION-HARDENING-019-UPDATE`)

- **Locked Baseline:** Baseline 23 (`notes/BASELINE/23_PRE_PROD_HARDENING_BASELINE_FREEZE.md`)
- **Last Verified:** `2026-12-03T19:12` (`90/90` unified tests across `16` test files + `0` lint errors + `build` & `cf:build` green + Playwright live browser verified)

---

## 1. Currently Working Real Features (Verified End-to-End Post Phase 04 — All 14 Findings Resolved)

| Feature | Current Status | Known Caveat (Tracked Finding) |
| :--- | :---: | :--- |
| Text Messaging & Like (`👍`) on `ChatsPage` & `InstagramEntryPage` | **WORKING** | None |
| Select Conversation & `PATCH /api/chats/:id/read` | **WORKING** | Failure rollback + `errorBanner` **FIXED in Phase 03** (`PROD-07`) |
| Mute / Unmute Conversation (`PATCH /api/chats/:id/mute`) | **WORKING** | None (optimistic rollback verified) |
| Global Search, Unread/Groups/Communities Chips & In-Chat Search | **WORKING** | Embedded URL extraction in `ChatInfoPanel` **FIXED in Phase 03** (`PROD-14`) |
| Workspace Tasks Full CRUD (`GET`/`POST`/`PATCH`/`DELETE`) | **WORKING** | Atomic validation (`PROD-02`) & empty-list persistence (`PROD-03`) **FIXED in Phase 01**; `errorBanner`, awaited submits & empty-tasks state **FIXED in Phase 03** (`PROD-07`) |
| Support Ticket Submission (`SupportPage` -> `/api/workspace/tasks`) | **WORKING** | None |
| `WindowsLightPage` (`DemoDesk`) Decision Logging | **WORKING** | Awaited decision submit & `TrgPageRenderer` `errorBanner` **FIXED in Phase 03** (`PROD-07`) |
| Hybrid USA Girls Profile Engine (`default`/`auto`/`builtin`) | **WORKING** | Accurate `400`/`401`/`403`/`429` error notices **FIXED in Phase 03** (`PROD-07`) |
| Runtime `GlobalAppConfig` (`GET`/`PATCH /api/config`) | **WORKING** | Nested unknown-key validation (`PROD-08`) **FIXED in Phase 01**; clean `/` reload `routing` & `defaultChatId` hydration **FIXED & live-browser verified in Phase 03** (`PROD-01`) |
| Multi-Provider Entry Routing & Dynamic Target Routing (`pages:sync`) | **WORKING** | None |
| Timed Entry Popups & Global `EntryPopup` Modal | **WORKING** | Clean English welcome copy **FIXED & live-browser verified in Phase 04** (`PROD-12`) |
| Live `/api/health` Telemetry (`Express` / `Cloudflare`, storage mode & ping) | **WORKING** | None |
| Bearer / `X-API-Key` Auth & Rate Limiting | **WORKING** | IP spoofing (`PROD-04`) & constant-time/env-merge (`PROD-05`) **FIXED in Phase 02**; `Apply Token`/`Clear` auto-rehydrate **FIXED in Phase 03** (`PROD-07`) |
| Multi-DB `db0` SQL (`SQLite`, `pg`, `Neon`, `D1`) + `APP_STATE_KV` | **WORKING** | Empty `tasks` persistence (`PROD-03`) & lock-serialized read/tx isolation + parameterized `NOT IN (?, ...)` (`PROD-06`) **FIXED in Phase 01** |
| Express Node Server & Cloudflare Pages Deployment Artifacts | **WORKING** | Graceful shutdown & `/assets/*` 404 (`PROD-09`), `public/_headers` parity (`PROD-10`) **FIXED in Phase 02** |
| Dev-Only `/manage/` Page Manager (excluded from `dist/` & `.zip`) | **WORKING** | `manage/zip.js` bounds/ZIP-bomb/CRC-32 guards (`PROD-10`) **FIXED in Phase 02**; included in `npm test` (`PROD-13`) **FIXED in Phase 04** |

---

## 2. Production Fixes Progress (`14 / 14` Completed · `0` Remaining)

| Finding | Severity | Target Phase | Status |
| :--- | :---: | :---: | :---: |
| `PROD-02` — Atomic `PATCH /api/workspace/tasks/:id` validation & unknown-key guard | High | Phase 01 | **DONE** |
| `PROD-03` — Empty `workspace_tasks` persistence (prevent default task resurrection) | High | Phase 01 | **DONE** |
| `PROD-06` — Neon/`pg` transaction isolation & parameterized `NOT IN (?, ...)` SQL | Medium | Phase 01 | **DONE** |
| `PROD-08` — Strict nested unknown-key validation in `validateAppConfigPatch()` | Medium | Phase 01 | **DONE** |
| `PROD-04` — Trusted-proxy IP extraction (close Express rate-limit bypass) | Medium | Phase 02 | **DONE** |
| `PROD-05` — Constant-time auth check, env-safe option merge, Edge `context.env` merge | Medium | Phase 02 | **DONE** |
| `PROD-09` — Keep-alive graceful shutdown & `/assets/*` 404 guard in `server.ts` | Medium | Phase 02 | **DONE** |
| `PROD-10` — `public/_headers` security/asset parity & `manage/zip.js` parser hardening | Medium | Phase 02 | **DONE** |
| `PROD-01` — Fix clean `/` DB `routing` & `defaultChatId` hydration race (`App.tsx`) | High | Phase 03 | **DONE** |
| `PROD-07` — Hydration errors, `WorkspacePage`/`TrgPageRenderer` banner, awaited forms, `Apply Token` refresh | Medium | Phase 03 | **DONE** |
| `PROD-14` — Conditional `Content-Type` in `apiClient.ts` & URL extraction in `ChatInfoPanel.tsx` | Low | Phase 03 | **DONE** |
| `PROD-11` — Fix all verified `docs/` & `README.md` parity mismatches | Low | Phase 04 | **DONE** |
| `PROD-12` — Replace `ChatsPage` default `"Lorem ipsum"` timed popup copy | Low | Phase 04 | **DONE** |
| `PROD-13` — Move `@types/pg` to `devDependencies` & include `scripts/manageApp.test.ts` in `npm test` | Low | Phase 04 | **DONE** |

---

## 3. Intentionally Simulated / Demo-Only Controls (`DEMO-01`–`DEMO-06`)
- **`DEMO-01`:** Voice / Video call buttons (`ChatArea.tsx`, `InstagramEntryPage/Page.tsx`) — log simulated text call messages (tooltipped & documented).
- **`DEMO-02`:** Composer Voice Clip / Photo / Sticker / GIF / Emoji buttons (`ChatComposer.tsx`, `InstagramEntryPage/Page.tsx`) — insert text tokens (tooltipped & documented).
- **`DEMO-03`:** `TopNav` center tabs (`Video`, `Friends`, `Marketplace`, `Gaming`) — visual active indicator only (tooltipped & documented).
- **`DEMO-04`:** `WindowsLightPage` (`DemoDesk`) — static mockup target page with real decision-logging buttons (documented).
- **`DEMO-05`:** `SupportPage` help topic cards — static overview cards paired with a live persisted ticket form (documented).
- **`DEMO-06`:** `ChatInfoPanel` -> `Customize chat` accordion — static accent label + Workspace link (**documented in `README.md` in Phase 04**).
