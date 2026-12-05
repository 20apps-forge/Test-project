# `005` — Actual Implementation Status Tracker (`PRODUCTION-HARDENING-029-UPDATE`)

- **Final Verified Baseline:** [`Baseline 43`](../BASELINE/43_POST_PRODUCTION_HARDENING_029_BASELINE_FREEZE.md) (`2026-12-04`)
- **Rule:** List strictly verified live runtime behavior from direct code inspection, `npm test` (`122/122` PASS across `16` files), live HTTP checks, and headless Playwright verification.

---

## 1. Actually Working Features Verified (Live Post-Phase 04)

| Category | Verified Working Capability Right Now | Remaining Known Gaps Tracked Here | Live Proof |
| :--- | :--- | :--- | :--- |
| **Dual-Runtime HTTP Engine & Edge Auth** | `createApiEngine()` serves public read endpoints (`GET /api/config`, `GET /api/chats`, `GET /api/chats/:id/messages`, and `GET /api/admin/chats/:id/messages` all with **`ETag` / `If-None-Match` (`304`) (`BUG-13`)**, plus non-blocking `GET|HEAD /api/{,admin/}health` outside `withMutationLock()` (`BUG-09`)) and all `/api/admin/*` CRUD endpoints; streams `request.body.getReader()` chunks to abort `>100 KB` payloads early (`BUG-05`); defaults Cloudflare `/api/admin/*` to **fail closed (`503 ADMIN_AUTH_NOT_CONFIGURED`)** even in memory mode (`BUG-05`); enforces rate limits, `withMutationLock()` rollbacks, opt-in Express `ENABLE_ADMIN_STATIC=true` + `_headers` / `build:all` (`BUG-10`), `BUG-01`, and `BUG-04`. | None in core API/Edge (`BUG-05`, `BUG-09`, `BUG-10` Infra, `BUG-13` API complete) | `src/App.Config.ts`, `src/core/apiEngine.ts`, `server.ts`, `functions/api/[[path]].ts`, `public/_headers`, `wrangler.toml`, `package.json` |
| **Multi-DB Persistence (`db0`)** | 7 SQL tables work on SQLite, Postgres (`pg` w/ **pinned `txClient` reads inside transactions**), Neon HTTP (**`10s` `AbortController` timeouts on Edge & Node**), Cloudflare D1 (**`INSERT ... ON CONFLICT DO UPDATE` + differential `<= 90` bind pruning**), KV (**`_kvRev` optimistic `KvRevisionConflictError`**), and memory (`122/122` tests PASS) (`BUG-01`, `BUG-09`). | None (`BUG-09` complete) | `src/core/db/{schema,sqlStateStore,nodeDbAdapter}.ts`, `functions/api/{edgeDbAdapter,kvStateStore}.ts` |
| **Read-Only Public SPA** | Config-driven entry & target rendering decoupled from static built-in page imports (`BUG-06` shared `MainLayout`, dynamic `PAGE_MANIFESTS` discovery, manifest fallback renderers `resolveEntryComponent`/`resolveTrgComponent`), clean non-sticky URL routing (`BUG-03`), `'auto'` + `'builtin'` reload profile randomization (`BUG-04`), accurate `ChatListItem` `isActive` dot, `resolveTargetByTrigger('manual')` timed popup, two-way `WindowsLight` <-> `SupportPage` nav, Instagram subtitle sync (`BUG-11`), live target-aware `EntryPopup` copy & dynamic DB `?chat=` resolution (`BUG-14`), **combined `configRes` + `chatsRes` boot error surfacing (`BUG-13`)**, `document.title` sync, `Escape` key hierarchy, and React `ErrorBoundary`. | None (`BUG-06` complete) | `src/{App,App.Config}.ts*`, `src/components/shared/MainLayout.tsx`, `src/runner/*`, `src/trgCore/*`, `src/pages/**`, `src/components/**` |
| **Standalone React 19 Admin V2 SPA** | Token AuthGate, **Admin `<ErrorBoundary>` (`BUG-10`)**, **`<500 kB` chunk-split Vite build (`404.37 kB` max) + `messenger-clone-admin` branding (`BUG-10`)**, Overview metrics, collapsible/mobile-accessible Sidebar (`Baseline 41`), typed Global & Per-Page Config forms with **stable mapping row IDs (`BUG-02`)**, **non-blocking `+ Add Mapping` draft rows & numeric empty/invalid Save guards (`BUG-08`)**, Live Data Profiles/Chats/Messages/Tasks CRUD with **selective `taskDrafts`/`chatNames` preservation, per-row busy locks, empty-submit Toast feedback (`BUG-07`), and `defaultChatId` initial selection (`BUG-13`)**, 10-slot Config History Rollback, JSON Inspector, Live Preview, Light/Dark themes. | None inside `admin/**` (all Admin V2 phase items complete) | `admin/src/**`, `admin/{package.json,package-lock.json,wrangler.toml,vite.config.ts,index.html,CLOUDFLARE-DEPLOY.md}` |
| **Dev-Only `/manage/` & Docs** | Offline ZIP import/export excluding `manage/` & `admin/{node_modules,dist}` (documented in `manage/index.html`), `pages:sync` registry generation (`2` entry + `2` trg pages), **validated `meta` editor (`detailMetaDraft` + `validateManifestObject()`), accurate `Core (Read-only ref)` / `read-only` table badges, null-safe `loadLiveDevRuntimeStatus()` (`health.service` + active page count) (`BUG-12`)**, and 100% synchronized `docs/**`, `manage/docs/**`, `admin/CLOUDFLARE-DEPLOY.md`, & `project/**` (`DOC-01`..`DOC-08`). (`metadata.json` keeps `MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API` per AI Studio platform `<environment_constraints>`.) | None (`BUG-12`, `DOC-01`..`DOC-08` complete) | `manage/{app.js,index.html,AGENTS.md,agent-index.json}`, `scripts/sync-pages.ts`, `docs/**`, `project/**` |

---

## 2. Planned Hardening Phases Status (`4 / 4` Completed)

| Phase | Target Scope & Bug/Doc IDs | Current Status |
| :---: | :--- | :---: |
| **Phase 01** | `BUG-01`, `BUG-03`, `BUG-04`, `BUG-11`, `BUG-14` — Core Config map delete, URL sync precedence, Profile default/`auto` reload, Public & Popup UI/nav fixes | **Completed** (`2026-12-04`) |
| **Phase 02** | `BUG-02`, `BUG-07`, `BUG-08`, `BUG-10` (Admin), `BUG-13` (Admin `selectedChatId`) — Admin V2 form stability, concurrency locks, ErrorBoundary, `<500 kB` chunking & branding | **Completed** (`2026-12-04`) |
| **Phase 03** | `BUG-05`, `BUG-09`, `BUG-10` (Infra), `BUG-13` (API/SPA) — Edge fail-closed default, streaming body cap, DB query/tx/timeout fixes, chat `ETag`/`304`, `_headers`, `build:all` & `server.ts` options | **Completed** (`2026-12-04`) |
| **Phase 04** | `BUG-06`, `BUG-12`, `DOC-01`..`DOC-08` — Modular page decoupling, `/manage/` parity improvements, full docs & metadata alignment + **`Baseline 43`** freeze | **Completed** (`2026-12-04`) |

---

## 3. Intentionally Read-Only / Demo Public Surfaces (`DEMO-01`–`DEMO-06` — Permanently Preserved)

Per `/AGENTS.md` Rule #1 (**Pure Read-Only Public App**), these `6` public surfaces are intentionally non-mutating and stay preserved:
- `DEMO-01`: `TopNav` center tabs (`Video`, `Friends`, `Marketplace`, `Gaming`) are local UI demo tabs.
- `DEMO-02`: Public `ChatsPage` & `InstagramEntryPage` are strictly read-only (`403 ADMIN_ONLY` on public mutation endpoints).
- `DEMO-03`: Clicking an unread chat clears `isUnread`/`hasBlueDot` strictly in ephemeral client state.
- `DEMO-04`: `ChatInfoPanel` `"Customize chat"` accordion shows static `config.themeAccentText`.
- `DEMO-05`: `WindowsLightPage` (`DemoDesk Light Mockup`) shows Lorem Ipsum copy and local-only dialog feedback.
- `DEMO-06`: `CHAT_LIST` provides 9 seeded baseline contacts (`i.pravatar.cc` avatars) until Admin enables `builtin` or `auto` USA Girls profiles.
