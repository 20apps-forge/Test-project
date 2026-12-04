# 005 — Actual Implementation Status Tracker (`PRODUCTION-HARDENING-025-UPDATE`)

- **Ground-Truth Rule:** Only behaviors verified directly via live code inspection & live test/build/HTTP execution may be marked **VERIFIED WORKING**.
- **Current Snapshot:** `Baseline 37 + Phase 01 + Phase 02 + Phase 03 + Phase 04` (`4 / 4` phases applied & verified — **0 remaining open items**)

---

## 1. Actually Verified Working (Post-Phase 04 — Final)

| Feature / Subsystem | Verified Behavior | Live Evidence |
| :--- | :--- | :--- |
| Manifest Sync (`pages:sync`) | Generates `pages.manifest.gen.ts` & `pages.ui.gen.ts` for `2` entry + `2` trg pages with zero dead config fields. | `npm run pages:sync` -> `EXIT=0` |
| Triple TypeScript Lint (`npm run lint`) | Zero TS errors across root app (`lint:app`), Cloudflare Functions (`lint:functions`), and Admin V2 (`lint:admin` + `tsc --noEmit`). | `npm run lint` -> `EXIT=0` (`Phase 04`) |
| Full Automated Test Suite (`npm test`) | `107 / 107` tests passing (`0` failures) across App Config, Page Configs, SQL Store, Express HTTP, Cloudflare Edge, `/manage/`, and `admin/`. | `npm test` -> `107/107 PASS` (`Phase 04`) |
| Backend Security & Validation (`Phase 02`) | Production fail-closed `503 ADMIN_AUTH_NOT_CONFIGURED`, private/revalidating `/api/config` `Cache-Control` + `Vary`, call-aware message delete, strict chat patch & rollback guards, multi-origin CORS allowlist, and explicit SQL `configHistory: []` sync. | `server.test.ts`, `cloudflareApi.test.ts`, `sqlStateStore.test.ts` -> PASS (`Phase 02`) |
| Admin V2 Routing, Forms & Live Preview (`Phase 03`) | `/admin` -> `302 /admin/` redirect, root-safe `admin/vite.config.ts` `outDir`, `ADMIN_FRAME_ANCESTORS` CSP `frame-ancestors`, `resolveSafeHttpBaseUrl`, buffered numeric inputs, prototype guard, scoped Save (stripping `pageId`), `msgBusy`/`taskBusy` locks, stale draft sync, `'Offline / Unknown'` health state. | `scripts/adminApp.test.ts` + `server.test.ts` + live Playwright Chromium (`0` console errors) |
| Public Runtime & Clean Active Configs (`Phase 03`) | DB-hydrated `profiles.randomizeOnReload` on initial boot, local unread/blue-dot clear on manual chat select, clear `401` public auth banner, all `17` dead config fields removed, stale `ChatsPage`/`entryPopup` ticket copy cleaned. | `App.Config.test.ts`, `pageConfig.test.ts`, `workspaceStore.test.ts`, `entryRouting.test.ts` + live Playwright `/` |
| Root Vite Production Bundle | Builds clean `dist/` (`1720` modules), excluding `manage/` & `admin/`. | `npm run build` -> `EXIT=0`, `DIST_CLEAN=OK` |
| Admin V2 Production Bundle | Builds standalone React 19 + Vite 8 + Tailwind v4 app (`1671` modules) into `admin/dist/` from both `admin/` and repo root. | `npm run build:admin` & `npx vite build --config admin/vite.config.ts` -> `EXIT=0` |
| Cloudflare Pages Functions Bundle | Compiles `functions/api/[[path]].ts` with `0` `node:`/`react` runtime imports. | `npm run cf:build` & `npm run lint:functions` -> `EXIT=0` |
| Multi-DB Engine & Schema (`7` tables) | Supports `memory`, `node:sqlite`, `pg`, `neon`, Cloudflare `D1`, `APP_STATE_KV` across `7` normalized tables. | `src/core/db/sqlStateStore.test.ts` PASS |
| `/manage/` Last-Page Protection (`Phase 04`) | Refuses deleting the last remaining `entry` or `trg` page in both `confirmDeletePage` and direct `doDeletePage`. | `scripts/manageApp.test.ts` + `node --check manage/{app,zip}.js` -> PASS |
| Source-to-Docs Parity (`Phase 04`) | All `8` verified doc mismatches resolved across `README.md`, `admin/CLOUDFLARE-DEPLOY.md`, and `docs/**`. | Direct source-to-doc verification (`2026-12-04`) |
| Production Dependency Hygiene | Zero production vulnerabilities. | `npm audit --omit=dev` -> `0 vulnerabilities` |

---

## 2. Full Track Resolution Matrix (`20 / 20` Resolved — `0` Remaining)

| Area | Current Actual Status | Scheduled Fix Phase | Post-Fix Verification Status |
| :--- | :--- | :---: | :---: |
| `npm run lint` (`lint:app`) | **FIXED & VERIFIED** (`0` TS errors across all 3 projects) | **Phase 01** | **VERIFIED WORKING (`2026-12-04`)** |
| `npm test` | **FIXED & VERIFIED** (`107 / 107` passing, `0` failures) | **Phase 01–04** | **VERIFIED WORKING (`2026-12-04`)** |
| Legacy `admin/app.js` & `admin/styles.css` | **REMOVED & VERIFIED** (`adminApp.test.ts` passing) | **Phase 01** | **VERIFIED WORKING (`2026-12-04`)** |
| Production Admin Auth Fail-Closed (`AUDIT25-03`) | **FIXED & VERIFIED** (`503 ADMIN_AUTH_NOT_CONFIGURED` in prod unless token set or opted out) | **Phase 02** | **VERIFIED WORKING (`2026-12-04`)** |
| Safe `GET /api/config` Cache Policy (`AUDIT25-04`) | **FIXED & VERIFIED** (`private, no-store` on auth reads; `public, max-age=0, must-revalidate` + `Vary` otherwise) | **Phase 02** | **VERIFIED WORKING (`2026-12-04`)** |
| Call-Aware Message Delete (`AUDIT25-08`) | **FIXED & VERIFIED** (preserves missed-call `lastMsg` & `isMissedCall` when latest item is `call`) | **Phase 02** | **VERIFIED WORKING (`2026-12-04`)** |
| Strict Chat Patch & Rollback Validation (`AUDIT25-09`) | **FIXED & VERIFIED** (`ALLOWED_CHAT_PATCH_KEYS` + non-object rollback rejection) | **Phase 02** | **VERIFIED WORKING (`2026-12-04`)** |
| Multi-Origin CORS Allowlist (`AUDIT25-16`) | **FIXED & VERIFIED** (comma-separated allowlist with per-request `Origin` match + `Vary: Origin`) | **Phase 02** | **VERIFIED WORKING (`2026-12-04`)** |
| Empty `config_history` Snapshot Clear (`AUDIT25-17`) | **FIXED & VERIFIED** (returns explicit `configHistory: []` to clear stale isolate cache) | **Phase 02** | **VERIFIED WORKING (`2026-12-04`)** |
| `/admin` (No Trailing Slash) Dev Route (`AUDIT25-05`) | **FIXED & VERIFIED** (`302 /admin/` redirect verified via `curl` & Chromium) | **Phase 03** | **VERIFIED WORKING (`2026-12-04`)** |
| Cross-Origin `LivePreviewPane` & URL Guard (`AUDIT25-06`) | **FIXED & VERIFIED** (`ADMIN_FRAME_ANCESTORS` CSP + `resolveSafeHttpBaseUrl`) | **Phase 03** | **VERIFIED WORKING (`2026-12-04`)** |
| `admin/vite.config.ts` Root-Safe `outDir` (`AUDIT25-16`) | **FIXED & VERIFIED** (pinned `ADMIN_DIR` root + `admin/dist` output verified from root) | **Phase 03** | **VERIFIED WORKING (`2026-12-04`)** |
| Admin V2 Forms, Busy Locks, Draft Sync & Scoped Save (`AUDIT25-13..15`) | **FIXED & VERIFIED** (buffered numbers, prototype guard, busy locks, draft sync, scoped Save verified live) | **Phase 03** | **VERIFIED WORKING (`2026-12-04`)** |
| DB-Hydrated `randomizeOnReload` & Local Unread Clear (`AUDIT25-10`, `11`) | **FIXED & VERIFIED** (DB boot randomization + local unread/blue-dot clear + clear `401` banner) | **Phase 03** | **VERIFIED WORKING (`2026-12-04`)** |
| 17 Dead Config Fields & Stale `ChatsPage` Copy (`AUDIT25-12`, `18`) | **FIXED & VERIFIED** (all 17 dead keys removed & rejected; cleaned entry popup copy verified live) | **Phase 03** | **VERIFIED WORKING (`2026-12-04`)** |
| `/manage/` Last-Page Protection (`AUDIT25-19`) | **FIXED & VERIFIED** (both `confirmDeletePage` and direct `doDeletePage` guard last `entry`/`trg` page) | **Phase 04** | **VERIFIED WORKING (`2026-12-04`)** |
| Docs & FeatureList Source Parity (`AUDIT25-20`) | **FIXED & VERIFIED** (all `8` doc mismatches resolved across `README.md`, `admin/CLOUDFLARE-DEPLOY.md`, `docs/**`) | **Phase 04** | **VERIFIED WORKING (`2026-12-04`)** |

---

## 3. Intentionally Read-Only / Demo Surfaces (Tracked Transparently — Not Bugs)

1. `TopNav` center tabs (`Video`, `Friends`, `Marketplace`, `Gaming`) — local visual tabs only (`DEMO25-01`).
2. Public `ChatsPage` & `InstagramEntryPage` — intentionally read-only config/DB-driven views (`DEMO25-02`, `DEMO25-03`).
3. `SupportPage` — intentionally read-only help topics viewer (`DEMO25-04`).
4. `WindowsLightPage` — intentionally local-only visual mockup (`DEMO25-05`).
5. `ChatInfoPanel` `"Customize chat"` accordion — static accent label display (`DEMO25-06`).
