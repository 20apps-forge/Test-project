# Baseline 25 — Pre-`PRODUCTION-HARDENING-020-UPDATE` Verified Baseline Freeze

- **Baseline ID:** `Baseline 25` (`25_PRE_AUDIT_020_HARDENING_BASELINE_FREEZE.md`)
- **Freeze Timestamp:** `2026-12-03T19:33-08:00`
- **Previous Authoritative Baseline:** `Baseline 24` (`notes/BASELINE/24_PRODUCTION_HARDENING_019_VERIFIED_BASELINE_FREEZE.md`)
- **Matched Forensic Audit Report:** `notes/020-POST-BASELINE-24-FULL-PRODUCTION-FORENSIC-AUDIT-REPORT.md` (`AUDIT20-01`–`AUDIT20-17`)
- **Locked Update Suite:** `notes/PRODUCTION-HARDENING-020-UPDATE/` (`Phase 01`–`Phase 04`, `0/4` completed at freeze)
- **Status:** **ACTIVE AUTHORITATIVE PRE-UPDATE BASELINE FREEZE** (Zero source code modified since `Baseline 24`).

---

## 1. Live Verification Gate Snapshot at Freeze

| Verification Check | Exact Command | Verified Result at Freeze |
| :--- | :--- | :--- |
| **TypeScript Dual Lint** | `npm run lint` (`tsc --noEmit` + `tsc -p functions/tsconfig.json --noEmit`) | **PASS** (`0` errors) |
| **Unified Test Suite** | `npm test` (`tsx --test 'src/**/*.test.ts' 'server.test.ts' 'functions/**/*.test.ts' 'scripts/manageApp.test.ts'`) | **PASS** (`90 / 90` tests passed across `16` test files, `0` failures) |
| **Production Dependency Audit** | `npm audit --omit=dev --json` | **PASS** (`0` vulnerabilities across `122` production packages) |
| **Page Package Sync** | `npm run pages:sync` (via `pretest`) | **PASS** (`5` built-in page manifests synced: `3` entry, `2` trg) |

---

## 2. Exact Baseline Inventory & Architecture Lock

- **Frontend Stack:** React `19.0.1`, TypeScript, Vite `8.3.0`, Tailwind CSS `v4` (`@tailwindcss/vite`).
- **Dual Runtime Backend:**
  - Shared Web Standard API engine: `src/core/apiEngine.ts` (`1081` lines)
  - Node.js Express adapter: `server.ts` (`277` lines)
  - Cloudflare Pages Function catch-all: `functions/api/[[path]].ts` (`252` lines)
- **Multi-DB Persistence (`db0`):**
  - Schema: `src/core/db/schema.ts` (`79` lines, `6` tables: `app_state_meta`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`)
  - Shared SQL store: `src/core/db/sqlStateStore.ts` (`846` lines)
  - Node adapter: `src/core/db/nodeDbAdapter.ts` (`502` lines: `node:sqlite`, `pg`, `@neondatabase/serverless`, `memory`)
  - Edge adapter + KV: `functions/api/edgeDbAdapter.ts` (`267` lines: `D1`, `Neon`), `functions/api/kvStateStore.ts` (`64` lines)
- **Installed Self-Contained Page Packages (`src/pages/`):**
  - Entry (`3`): `ChatsPage` (`facebook-messenger`), `InstagramEntryPage` (`instagram-direct`), `WorkspacePage` (`workspace-control`)
  - Target (`2`): `SupportPage` (`support-center`, 3 routes), `windowsLight` (`windows-light-page`, 1 route)
- **Dev-Only Browser Page Manager:** `manage/` (`NODE_ENV !== 'production'`, strictly excluded from `dist/`, `.wrangler/functions-dist/`, and exported `.zip` archives).

---

## 3. Baseline-to-Forensic Audit Match Matrix (`AUDIT20-01`–`AUDIT20-17`)

Every finding below is confirmed present in live source code at `Baseline 25` and assigned to exactly one Scope-Locked phase in `notes/PRODUCTION-HARDENING-020-UPDATE/`:

| Finding ID | Severity | Confirmed Live Location at Baseline 25 | Assigned Phase |
| :--- | :---: | :--- | :---: |
| `AUDIT20-01` | **HIGH** | `src/core/apiEngine.ts` L1039–1059 (auth check before `isRateLimited`) | `Phase 01` |
| `AUDIT20-02` | **HIGH** | `src/core/apiEngine.ts` L384–430, L471 (`syncFromPersistence` swallows read error before write) | `Phase 01` |
| `AUDIT20-03` | **HIGH** | `src/core/db/sqlStateStore.ts` L608–779 & `src/core/apiEngine.ts` L668–704, L800–815 (unbounded D1 `NOT IN` params + unbounded growth) | `Phase 01` |
| `AUDIT20-04` | **HIGH** | `package.json` L14, L51 (`npm start` requires `tsx` in `devDependencies`) | `Phase 01` |
| `AUDIT20-05` | **HIGH** | `src/core/apiEngine.ts` L109–115, L297 (`*` CORS default even when `API_AUTH_TOKEN` set) | `Phase 01` |
| `AUDIT20-06` | **HIGH** | `src/App.tsx` L247–255 & `src/core/workspaceStore.ts` L197–210 (boot hydration sets `mobileShowThread: true`) | `Phase 02` |
| `AUDIT20-07` | **MEDIUM** | `src/core/apiEngine.ts` L216–230 (missing `Content-Type` bypasses `415`) | `Phase 01` |
| `AUDIT20-08` | **MEDIUM** | `src/core/apiEngine.ts` L787–798 (`POST /api/workspace/tasks` accepts non-existent `linkedChatId`) | `Phase 01` |
| `AUDIT20-09` | **MEDIUM** | `src/App.tsx` L349–357 & page-local popup `Escape` listeners (double-fire exits view) | `Phase 02` |
| `AUDIT20-10` | **MEDIUM** | `src/App.tsx` L458–501 & `SupportPage/Page.tsx` L69–99 (missing sequence & double-submit guards) | `Phase 02` |
| `AUDIT20-11` | **MEDIUM** | `src/pages/trg/SupportPage/Page.tsx` L71–94, L204–222 (hardcoded connectivity error & missing `maxLength`) | `Phase 02` |
| `AUDIT20-12` | **MEDIUM** | `src/trgCore/trgRouting.ts` L33–167 & `manage/app.js` L578–589 (unfiltered `TRG_PAGE_REGISTRY` & deletable `workspace-control`) | `Phase 03` |
| `AUDIT20-13` | **MEDIUM** | `TopNav.tsx` L128–132 & `ChatsPage` `page.config.tsx` L83 / `page.manifest.json` L43 (`Notifications, 13 unread` at 0) | `Phase 02` |
| `AUDIT20-14` | **LOW** | `server.ts` L92–97, L144–161 (missing `Permissions-Policy` & error-handler `Cache-Control`/CORS) | `Phase 01` |
| `AUDIT20-15` | **LOW** | `src/App.tsx` L446–450 & `InstagramEntryPage/Page.tsx` L54–181 (hidden `activeFilter` inherited with no UI cue) | `Phase 02` |
| `AUDIT20-16` | **LOW** | `manage/app.js` L530–545, L787–792 & `src/core/pageManifest.ts` L173–182 (array forbidden-key validation & immediate `URL.revokeObjectURL`) | `Phase 03` |
| `AUDIT20-17` | **LOW** | `docs/` (9 verified doc-vs-code drift items across 6 files) | `Phase 04` |

---

## 4. Immutability & Continuation Rule

1. This file is **immutable** once frozen.
2. Every phase of `PRODUCTION-HARDENING-020-UPDATE` (`Phase 01` → `Phase 04`) MUST verify against `Baseline 25` and obey the exact Scope Lock in `notes/PRODUCTION-HARDENING-020-UPDATE/001-FORENSIC-AUDIT-AND-SCOPE-LOCK.md`.
3. Only after `Phase 01`–`Phase 04` (`4/4`) are implemented and verified (`npm run pages:sync && npm test && npm run lint && npm run build && npm run cf:build`) may `Baseline 26` be frozen.
