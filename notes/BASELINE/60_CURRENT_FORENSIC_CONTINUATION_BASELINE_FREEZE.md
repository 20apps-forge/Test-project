# 60 — Full Forensic Verified Continuation Baseline Freeze

- **Freeze Timestamp:** `2026-12-15`
- **Baseline ID:** **`Baseline 60`** *(Supersedes `Baseline 59` — **Active Authoritative Continuation Baseline**)*
- **Scope of This Freeze:** Zero runtime code edits; 100% live-measured full-project forensic audit locking all work through `Baseline 59` plus the 4 post-`Baseline 59` updates (`WINDOWS-LIGHT-BG-AUDIO-UPDATE`, `ADMIN-V2-SESSION-PERSISTENCE-UPDATE`, `GLOBAL-POPUP-DISMISS-LOCK-UPDATE`, `AUTO-TRG-ROUTING-ENTRY-POPUP-FIX`).
- **Runtime & Toolchain Verified Live:** `Node.js v22.24.0` (`engines >= 22.12.0`), `React 19.0.1`, `Vite 8.4.4`, `Tailwind CSS v4.3.3`, `TypeScript 7.0.2`, `Express 4.21.2`, `Wrangler 4.173.1`
- **Build & Test Health:** **`143 / 143` tests PASS (`16` suites, `0` failures)** · **`0` TypeScript errors (`app`, `functions`, `admin`)** · **`cf:build:all` PASS across all 3 Cloudflare surfaces** · **`0` `/manage/` runtime leaks** · **`0` tracked/generated `wrangler.toml` files on disk**

---

## 1. Live-Measured Repository Snapshot (Pre-`60_*` Freeze File Creation)

Measured directly on disk (excluding `node_modules`, `.git`, `dist`, `.wrangler`, `.aistudio`, `.playwright-cli`, `data`, `admin/dist`, `admin/node_modules`):

| Directory / Scope | Files | Bytes |
| :--- | :---: | :---: |
| `(root files)` | `17` | `244,556` |
| `admin/` *(source only, excl. `admin/dist`)* | `35` | `214,105` |
| `docs/` | `49` | `167,087` |
| `functions/` | `6` | `119,535` |
| `manage/` | `27` | `110,790` |
| `migrations/` | `1` | `1,976` |
| `notes/` *(pre-`60_*` freeze file)* | `363` | `2,496,408` |
| `project/` | `15` | `146,950` |
| `public/` | `31` | `3,236,833` |
| `scripts/` | `5` | `110,742` |
| `src/` | `127` | `771,063` |
| **Total Live Workspace** | **`676`** | **`7,620,045`** |

### Build Artifact & Isolation Verification (Live Output)

| Surface / Artifact | Live Measured Output | Hygiene / Isolation Check |
| :--- | :--- | :--- |
| Public SPA (`dist/`) | `33` files (`1,045,101` bytes), `vite build` in `627ms` | `dist/admin`: **absent**, `dist/manage`: **absent** |
| Cloudflare Pages Functions (`.wrangler/functions-dist/index.js`) | `429,615` bytes (`Compiled Worker successfully`) | `node:` imports: **`0`**, `react` imports: **`0`**, `/manage/` refs: **`0`** |
| Standalone Admin V2 (`admin/dist/`) | `7` files (`554,303` bytes, `index-Do3TFprt.js`), `vite build` in `418ms` | Zero imports from root `src/`; zero `API_AUTH_TOKEN` bundled into `VITE_*` |
| Dev-Only Page Manager (`manage/`) | Static Cloudflare Pages output ready (`27` files) | Runtime imports from `manage/` in `src/`, `server.ts`, `functions/`: **`0`** |
| Generated `wrangler.toml` on Disk | **`0` files** (`wrangler.toml`, `admin/wrangler.toml`, `manage/wrangler.toml` absent) | Only tracked `*.template.toml` files exist so Cloudflare Pre-build never wipes ENV vars |

---

## 2. Authoritative Core File SHA-256 Fingerprints (Drift-Detection Anchor)

Future engineers or AI agents continuing from `Baseline 60` can verify exact pre-change source integrity against these live SHA-256 (12-char prefix) checksums:

| Authoritative File | SHA-256 (12-char) | Primary Responsibility |
| :--- | :---: | :--- |
| `src/App.Config.ts` | `5bf91bca5aad` | Global config schema (`schemaVersion: 1`), `POPUP_CONFIG`, `resolvePopupDismissPolicy()`, strict patch validator, safe merger |
| `src/App.tsx` | `6f4fc98af0db` | Root SPA orchestrator, `/api/config` & `/api/chats` hydration, URL sync, hydration-gated `autoTrgRouting` & entry popups |
| `src/runner/entryRouting.tsx` | `5055554627c9` | `EntryPageRenderer`, `shouldSuppressEntryAutoPopup()`, `shouldScheduleAutoTargetRouting()`, manifest fallback |
| `src/runner/entryPopup.tsx` | `b77e1cb21451` | Shared redirect confirmation modal (`EntryPopup`) honoring `resolvePopupDismissPolicy()` & capture-phase `Escape` |
| `src/trgCore/trgRouting.ts` | `898ff355652d` | Dynamic target route registry (`buildTargetRegistry`, `resolveTargetByTrigger`) |
| `src/trgCore/TrgPageRenderer.tsx` | `8fc2d57b4331` | Target page component resolver & `popupConfig` forwarding |
| `src/core/apiEngine.ts` | `eafe002bdece` | Shared Web Standard `/api/*` & `/api/admin/*` engine (Express + Cloudflare Pages Functions) |
| `src/core/db/sqlStateStore.ts` | `ed0634f22bb9` | Pure Web Standard `db0` SQL persistence (`7` tables, D1 single-line DDL & `LIMIT 0` column probe) |
| `server.ts` | `6b3cd626083c` | Express 4 adapter + `vite.middlewares` (dev) + hardened static `dist/` (prod) on port `3000` |
| `functions/api/[[path]].ts` | `e0b369167fd2` | Cloudflare Pages Functions catch-all (`DB + APP_R2 -> DB -> DATABASE_URL -> APP_R2 -> APP_STATE_KV -> memory`) |
| `admin/src/App.tsx` | `32cf635e1d9a` | Admin Control Center V2 root app, session restore, scoped `Global App Config` & `Chat & Profile Defaults` saves |
| `admin/src/api.ts` | `dabd3bbf4660` | Admin API client + `sessionStorage` (`admin-v2-session`) persistence & validation helpers |
| `scripts/sync-pages.ts` | `27d156faa19e` | Manifest scanner regenerating `src/generated/pages.{manifest,ui}.gen.ts` |
| `scripts/cf-auto-provision.ts` | `13b32614004c` | Idempotent build-time Cloudflare D1 + R2 provisioner & Pages ENV preserver |

---

## 3. Live Verification Gate Proof (`2026-12-15`)

| Verification Command | Result | Live Verified Proof |
| :--- | :---: | :--- |
| `npm run pages:sync` | **PASS** | `[pages:sync] Generated registries for 2 entry + 2 trg pages.` |
| `npm run lint` | **PASS** | `0` TS errors across `lint:app` (`tsc --noEmit`), `lint:functions`, and `lint:admin` |
| `npm test` | **PASS** | **`143 / 143` tests PASS** across **`16` test files** (`0` failures, `0` skipped, `6,293ms`) |
| `npm run cf:build:all` | **PASS** | `dist/` (`33` files, `1,045,101 B`), `.wrangler/functions-dist/index.js` (`429,615 B`), `admin/dist/` (`7` files, `554,303 B`), `manage/` static bundle OK |

---

## 4. Complete Per-Suite Automated Test Inventory (`143 / 143` Across `16` Files)

Every test file in the repository was discovered and executed individually (`npx tsx --test <file>`) as well as via `npm test`:

| Test Suite | Tests | Pass | Fail | Key Coverage |
| :--- | :---: | :---: | :---: | :--- |
| `server.test.ts` | 26 | 26 | 0 | Express `/api/*`, `/api/admin/*`, ETag/304, auth/rate-limit, SQLite cold-restart persistence |
| `functions/api/cloudflareApi.test.ts` | 21 | 21 | 0 | Cloudflare Pages Functions, 6-tier storage precedence, D1+R2 failover, `cf-auto-provision`, D1 schema/probe |
| `scripts/manageApp.test.ts` | 14 | 14 | 0 | Dev-only `/manage/` sandbox, manifest parity, path traversal, ZIP guards, export hygiene |
| `src/core/db/sqlStateStore.test.ts` | 12 | 12 | 0 | Pure Web Standard SQL store (`0` `node:` imports), transactions, D1 batching & `LIMIT 0` probe |
| `src/App.Config.test.ts` | 11 | 11 | 0 | Global schema, `validateAppConfigPatch`, mixed-type per-page configs, `resolvePopupDismissPolicy` |
| `scripts/adminApp.test.ts` | 11 | 11 | 0 | Admin V2 contracts, `sessionStorage` reload persistence, sidebar dropdowns, scoped PATCHes, `admin/dist/` |
| `src/core/workspaceStore.test.ts` | 7 | 7 | 0 | Reducer actions (`SELECT_CHAT`, `OPEN_ENTRY_POPUP`, `CONTINUE_FROM_POPUP`, `HANDLE_ESCAPE`), delay clamp |
| `src/runner/entryRouting.test.ts` | 7 | 7 | 0 | Entry routing, `buildEntryPopupConfig`, timed popup settings, dismiss lock, `shouldSuppressEntryAutoPopup` & `shouldScheduleAutoTargetRouting` |
| `src/components/trgpages/windowsLight/windowsLight.test.ts` | 6 | 6 | 0 | Background & audio resolvers (`win.mp3` + Cloudinary fallback), popup/notice wiring, dismiss policy |
| `src/data/profileGenerator.test.ts` | 5 | 5 | 0 | 10,000-name pool, deterministic PRNG, `direct`/`all` scope, `randomuser.me` parser |
| `src/trgCore/trgRouting.test.ts` | 5 | 5 | 0 | Dynamic target registry, trigger mapping, decoupled fallback |
| `src/components/pageConfig.test.ts` | 4 | 4 | 0 | Pure-JSON per-page configs, manifest parity, fallback safety |
| `src/core/pageManifest.test.ts` | 4 | 4 | 0 | Strict manifest schema validation, prototype-pollution guards |
| `src/data/mockChats.test.ts` | 4 | 4 | 0 | 9 seeded chats, 4 filter chips, search, null-safe active chat & timelines |
| `src/core/apiClient.test.ts` | 3 | 3 | 0 | Timeout guards, HTTP status propagation, `extractSafeHttpUrl` |
| `src/globalAsset/globalAsset.test.ts` | 3 | 3 | 0 | Asset registry, on-disk media folders, `12/12` unique avatars, `windowsLight` photos/SVGs/`win.mp3` |
| **Total** | **`143`** | **`143`** | **`0`** | **100% PASS** |

---

## 5. Installed Pages & Active Config Ownership Snapshot

### Installed Page Packages (`src/pages/{entry,trg}/`, synced via `npm run pages:sync`)

| Group | Folder | `pageId` | `routeIds` | Popup / Delay Control Location in Admin V2 |
| :--- | :--- | :--- | :--- | :--- |
| `entry` | `ChatsPage` | `facebook-messenger` | `["facebook-messenger"]` | `Entry Pages -> ChatsPage -> Entry Popup` (`enabled`, `autoShowOnEntry`, `autoShowDelayMs`) |
| `entry` | `InstagramEntryPage` | `instagram-direct` | `["instagram-direct"]` | `Entry Pages -> InstagramEntryPage -> Entry Popup` (`enabled`, `autoShowOnEntry`, `autoShowDelayMs`) |
| `trg` | `SupportPage` | `support-center` | `["support-help", "support-privacy", "support-account"]` | `Target Pages -> SupportPage` |
| `trg` | `windowsLight` | `windows-light-page` | `["windows-light"]` | `Target Pages -> windowsLight` (`topBannerPopup`, `mainDialogPopup`, `floatingCardNotice`, `bottomBarNotice`, `emptyState`) |

### Global Configuration Surface (`Admin V2 -> Global App Config`)
- **`Site Identity` (`site.appName`)**
- **`Entry & Target Routing` (`routing`):** `defaultView`, `activeEntryPageId`, `activeTrgPageId`, `triggerTargetMap`, `allowUrlOverride`, `autoTrgRouting`, `autoTrgRoutingDelayMs` *(independent of Entry Page timed popups; fires unconditionally after delay once config hydrates)*
- **`Shared Popup & Redirect Runner` (`popup`):** `enabled`, `continueLabel`, `cancelLabel`, `showTargetSelector`, `lockPopup`, `closeOnBackdropClick`, `backdropBlur`, `showCloseIcon`, `showIgnoreButton`, `allowEscapeClose`, `showOncePerSession`
- **`Chat & Profile Defaults` (`Admin V2 -> System -> Chat & Profile Defaults`):** `site.defaultChatId`, `profiles` (`defaultMode`, `defaultScope`, `randomizeOnReload`, `apiTimeoutMs`)

---

## 6. Verified Delta Locked Since `Baseline 59` (4 Completed Updates)

1. **`WINDOWS-LIGHT-BG-AUDIO-UPDATE` (`139 / 139`):**
   - Downloaded `win.mp3` (`34,992` B) into `src/globalAsset/trgpages/windowsLight/audio/win.mp3`, added pure `resolveWindowsLightAudio()` (local-first + direct Cloudinary fallback), and wired continuous full-volume (`volume = 1`, `loop = true`) `<audio>` playback with user-action unlock and zero mute UI in `WindowsLightPage`.
2. **`ADMIN-V2-SESSION-PERSISTENCE-UPDATE` (`140 / 140`):**
   - Added `sessionStorage`-backed session persistence (`admin-v2-session`) in `admin/src/api.ts`, auto-restore state in `admin/src/components/AuthGate.tsx`, and race-safe mount restore + `Disconnect`/`401`/`403` cleanup in `admin/src/App.tsx`; rebuilt `admin/dist/*`.
3. **`GLOBAL-POPUP-DISMISS-LOCK-UPDATE` (`142 / 142`):**
   - Added `lockPopup` (1-click master lock), `showIgnoreButton`, and `allowEscapeClose` to `PopupConfig` + `resolvePopupDismissPolicy()` in `src/App.Config.ts`; wired capture-phase `Escape` blocking & button visibility across `EntryPopup`, Entry Pages, `windowsLight`, and Admin V2 (`Shared Popup & Redirect Runner`); rebuilt `admin/dist/*`.
4. **`AUTO-TRG-ROUTING-ENTRY-POPUP-FIX` (`143 / 143`):**
   - Added `shouldSuppressEntryAutoPopup()` and `shouldScheduleAutoTargetRouting()` in `src/runner/entryRouting.tsx` (re-exported via `src/runner/index.ts`), removed `disableAutoPopup={appConfig.routing.autoTrgRouting}` in `src/App.tsx`, and gated both timers on `hasHydratedConfig` so `Auto Target Routing` never hides or breaks Entry Page popups while still routing unconditionally to `activeTrgPageId` after `autoTrgRoutingDelayMs`.

---

## 7. Continuation Contract for Engineers & AI Agents

When starting any future update or bugfix from **`Baseline 60`**:
1. **Verify Baseline Anchor First:** Compare target files against Section 2 SHA-256 checksums and confirm `npm test` (`143/143`) and `npm run lint` (`0` errors) before editing.
2. **Pre-Update Scope Lock (`AGENTS.md`):** Create a dedicated folder under `notes/<UPDATE-NAME>/` (`README.md`, `MANIFEST.md`, `001-SCOPE-LOCK-AND-PLAN.md`) listing exact Allowed and Forbidden files BEFORE modifying source code.
3. **Architectural Boundaries:**
   - Keep `src/` 100% read-only & config-driven (zero admin controls, zero DB mutations, zero `API_AUTH_TOKEN` in `VITE_*`).
   - Keep `admin/` 100% decoupled from root `src/` and rebuild `admin/dist/` (`npm run build:admin`) whenever `admin/src/` changes.
   - Keep `manage/` strictly excluded from `src/`, `server.ts`, `functions/`, `dist/`, and `.wrangler/functions-dist/`.
   - Never manually edit `src/generated/pages.*.gen.ts` — always run `npm run pages:sync`.
   - Never commit generated `wrangler.toml` — edit only `*.template.toml`.
4. **Mandatory Verification Gate:** Run `npm run pages:sync`, `npm test`, `npm run lint`, and `npm run cf:build:all` (plus `npm run build:admin` if `admin/` changed) after edits, and update `notes/`, `project/`, and `/MEMORY.md`.
