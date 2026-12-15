# 59 — Post-`POPUP-SETTINGS-HYBRID-UPDATE` Verified Production Baseline Freeze

- **Freeze Timestamp:** `2026-12-15`
- **Baseline ID:** **`Baseline 59`** *(Supersedes `Baseline 58` — Active Authoritative Continuation Baseline)*
- **Completed Track Locked Here:** **`POPUP-SETTINGS-HYBRID-UPDATE` (`4 / 4` Phases Completed — `POP-01`–`POP-04` & `ERR-POP-01`–`ERR-POP-06` Resolved)**
- **Runtime & Toolchain Verified Live:** `Node.js >= 22.12.0`, `React 19`, `Vite 8.4.4`, `Tailwind CSS v4`, `TypeScript`, `Express 4`, `Wrangler 4.173.1`

---

## 1. Live-Measured Repository Snapshot (Pre-`59_*` Freeze File Creation)

Measured directly on disk (excluding `node_modules`, `.git`, `dist`, `.wrangler`, `.aistudio`, `admin/dist`):

| Directory / Scope | Files | Bytes |
| :--- | :---: | :---: |
| `(root files)` | `17` | `240,837` |
| `admin/` *(source only, excl. `admin/dist`)* | `35` | `208,428` |
| `docs/` | `49` | `165,009` |
| `functions/` | `6` | `119,535` |
| `manage/` | `27` | `110,790` |
| `notes/` *(pre-`59_*` file)* | `346` | `2,449,338` |
| `project/` | `15` | `137,198` |
| `public/` | `28` | `2,901,541` |
| `scripts/` | `5` | `106,698` |
| `src/` | `129` | `737,419` |
| **Total Live Workspace** | **`658`** | **`7,178,769`** |

### Build & Hygiene Verification (Live Output)
- **Generated `wrangler.toml` Files on Disk:** `0` (`wrangler.toml`, `admin/wrangler.toml`, `manage/wrangler.toml` all absent; only tracked `*.template.toml` files exist).
- **Bundle Isolation Check:** `dist/admin` absent, `dist/manage` absent.
- **`dist/` Production Bundle:** `31` files (`971,165` bytes) built cleanly via `vite build` (`599ms`).
- **`admin/dist/` Standalone Admin V2 Bundle:** `7` files (`551,805` bytes) built cleanly via `npm run build:admin` (`397ms`).
- **Cloudflare Pages Functions Worker (`.wrangler/functions-dist/index.js`):** `428,117` bytes (`Compiled Worker successfully`, `0` `node:`/`react` runtime imports).

---

## 2. Live Verification Gate Proof (`2026-12-15`)

| Verification Command | Result | Exact Proof |
| :--- | :---: | :--- |
| `npm run build:admin` | **PASS** | `admin/dist/` (`7` files, `551,805` B, `397ms`) with `Shared Popup & Redirect Runner` + 5 new shared popup UX keys |
| `npm run pages:sync` | **PASS** | `Generated registries for 2 entry + 2 trg pages.` |
| `npm test` | **PASS** | **`138 / 138` tests PASS** across **`16` test suites** (`0` failures, `0` skipped) |
| `npm run lint` | **PASS** | `0` TS errors across `lint:app` (`src/` + `server.ts`), `lint:functions`, and `lint:admin` |
| `npm run cf:build:all` | **PASS** | `dist/` (`31` files), `.wrangler/functions-dist/` (`428,117` B Worker), `admin/dist/` (`7` files), `manage/` static bundle OK |
| Playwright Headless Chromium Verification | **PASS** | Verified `ChatsPage`, `InstagramEntryPage`, `windowsLight`, and Admin V2 (`/admin/` -> `Global App Config` -> `Shared Popup & Redirect Runner` & `Target Pages` -> `windowsLight`) with **`0` console errors and `0` console warnings** |

---

## 3. Summary of Completed `POPUP-SETTINGS-HYBRID-UPDATE` (`4 / 4` Phases)

1. **Phase 01 (`POP-01`, `POP-03`, `ERR-POP-01`, `ERR-POP-02`):**
   - Extended `PopupConfig` & `POPUP_CONFIG` in `src/App.Config.ts` with 5 universal popup UX defaults (`cancelLabel: 'Cancel'`, `closeOnBackdropClick: false`, `backdropBlur: true`, `showCloseIcon: true`, `showOncePerSession: false`), wired `resolveGlobalAppConfig()` fallbacks + `ALLOWED_POPUP_KEYS` + `validateAppConfigPatch()`.
   - Extended `WindowsLightPageConfig` (`src/components/trgpages/windowsLight/page.config.tsx` with pure-JSON `mergeMixedSection()`) & `src/pages/trg/windowsLight/page.manifest.json` with 6 per-popup controls (`topBannerPopup.enabled`, `mainDialogPopup.{enabled, autoShowDelayMs, confirmActionFeedback}`, `floatingCardNotice.enabled`, `emptyState.showReopenButton`), regenerated `src/generated/pages.manifest.gen.ts`, and wired `validateMixedSectionPatch()` + `validateWindowsLightPagePatch()`.
2. **Phase 02 (`POP-01`, `POP-02`, `ERR-POP-03`, `ERR-POP-04`):**
   - Wired `cancelLabel`, `closeOnBackdropClick`, `backdropBlur`, `showCloseIcon`, and `try/catch`-guarded `sessionStorage` `showOncePerSession` into `src/runner/entryPopup.tsx`, `src/components/entryPages/{ChatsPage,InstagramEntryPage}/entryPopup.tsx`, and `src/pages/entry/{ChatsPage,InstagramEntryPage}/Page.tsx`, keeping `Escape` + visible dismiss actions permanently accessible.
3. **Phase 03 (`POP-03`, `ERR-POP-05`):**
   - Forwarded `popupConfig={appConfig.popup}` from `src/App.tsx` through `src/trgCore/TrgPageRenderer.tsx`, exported `resolveWindowsLightPopupDefaults()` (`0..120000` delay clamp) in `src/pages/trg/windowsLight/Page.tsx`, and wired all 6 per-popup controls plus shared `showCloseIcon` across `TopBannerTrgPopup`, `MainDialogTrgPopup`, and `FloatingCardNoticeModel` (`Escape` & `Decline` always active).
4. **Phase 04 (`POP-04`, `ERR-POP-06`):**
   - Updated `admin/src/App.tsx` (`globalTargetObj.popup`, scoped Global `PATCH` payload, and `sectionLabels.popup = 'Shared Popup & Redirect Runner'`) so all 8 shared popup defaults are editable in Admin V2 while legacy per-entry `autoShowOnEntry` & `autoShowDelayMs` remain excluded from Global PATCH, rebuilt `admin/dist/*`, expanded `scripts/adminApp.test.ts` (`10` tests), verified live in headless Chromium, synchronized `docs/`, `project/`, `notes/`, and `/MEMORY.md`, and froze **`Baseline 59`**.

---

## 4. Per-Suite Test Inventory (`138 / 138` Across `16` Files)

| Test Suite | Tests | Status |
| :--- | :---: | :---: |
| `server.test.ts` | 26 | PASS |
| `functions/api/cloudflareApi.test.ts` | 21 | PASS |
| `scripts/manageApp.test.ts` | 14 | PASS |
| `src/core/db/sqlStateStore.test.ts` | 12 | PASS |
| `src/App.Config.test.ts` | 10 | PASS |
| `scripts/adminApp.test.ts` | 10 | PASS |
| `src/core/workspaceStore.test.ts` | 7 | PASS |
| `src/data/profileGenerator.test.ts` | 5 | PASS |
| `src/trgCore/trgRouting.test.ts` | 5 | PASS |
| `src/runner/entryRouting.test.ts` | 5 | PASS |
| `src/components/trgpages/windowsLight/windowsLight.test.ts` | 5 | PASS |
| `src/components/pageConfig.test.ts` | 4 | PASS |
| `src/core/pageManifest.test.ts` | 4 | PASS |
| `src/data/mockChats.test.ts` | 4 | PASS |
| `src/core/apiClient.test.ts` | 3 | PASS |
| `src/globalAsset/globalAsset.test.ts` | 3 | PASS |
| **Total** | **`138`** | **100% PASS** |
