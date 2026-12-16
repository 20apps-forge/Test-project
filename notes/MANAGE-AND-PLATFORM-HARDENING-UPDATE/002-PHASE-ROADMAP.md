# `002` — A–Z Step-by-Step Phased Implementation Roadmap (`5` Phases)

> **Baseline Lock:** `Baseline 61` · **Total Bugs Addressed:** `21` (`MNG-01`–`MNG-09`, `MDOC-01`–`MDOC-04`, `PUB-01`–`PUB-03`, `INFRA-01`–`INFRA-05`)

---

## Execution Order & Dependency Rationale

`Phase 01` → `Phase 02` → `Phase 03` → `Phase 04` → `Phase 05`

- Phases `01`–`03` stay **100% isolated inside `/manage/` & `scripts/manageApp.test.ts`**, resolving all dev/standalone Page Manager bugs, ZIP export/import hygiene, and schema parity first with **zero** risk to `src/`, `admin/`, or production APIs.
- `Phase 04` updates Public App page configs & `InstagramEntryPopup` close-icon parity, regenerating `src/generated/pages.*.gen.ts` cleanly before touching infrastructure/tests.
- `Phase 05` finishes with clean-checkout `npm test` resilience, Cloudflare `cf-auto-provision.ts` cross-environment secret protection, `apiEngine.ts` cold-start initial profile execution, and deployment docs/theme alignment.

---

## Phase Breakdown & Verification Gates

### Phase 01 — `/manage/` Core Runtime, Delete State & Flat Editor Fixes
- **Target Bugs:** `MNG-01`, `MNG-02`, `MNG-03`
- **Deliverables:**
  1. Update `loadLiveDevRuntimeStatus()` in `manage/app.js` so `/api/health` never displays misleading hardcoded `memory` when `storageMode` is omitted on unauthenticated public health responses (`dev runtime connected` or authenticated/non-misleading runtime label), and update `scripts/manageApp.test.ts` to test real `/api/health` contract (`{ ok, service, timestamp }`) + optional `storageMode` cleanly.
  2. Fix `doDeletePage()` in `manage/app.js` to prune deleted prefix keys from `session.modifiedFiles`, avoid pushing newly-added-then-deleted pages into `session.removed`, and warn/remove orphaned compatibility barrel entries if present in `session.files`.
  3. Fix `flattenConfig()`, `renderDetailModalBody()`, `editFlatRow()`, and `applyFlatEdit()` in `manage/app.js` + `manage/styles.css` so `null` is handled explicitly (`type: 'null'`, `badge-null` style, preserved/guarded rather than becoming `"null"` string) and clicking another row's `Edit` button commits safely without losing focus/DOM click events.
- **Verification Gate:** `npm run lint`, `npm test` (`scripts/manageApp.test.ts` new regression assertions), live browser check at `/manage/`.

### Phase 02 — `/manage/` Import/Export Hardening, Codegen Sync & Accessibility
- **Target Bugs:** `MNG-04`, `MNG-05`, `MNG-06`, `MNG-07`, `MNG-08`, `MNG-09`
- **Deliverables:**
  1. Harden `installPageEntries()` in `manage/app.js` to skip `shouldExcludePath()` files inside packages, validate `Page.tsx` (`export default` present, zero `node:` imports), and remove any stale files under `targetPrefix` before clean install.
  2. Expand `EXCLUDED_EXPORT_PREFIXES` & `shouldExcludePath()` in `manage/app.js` (`manage/.wrangler/`, `admin/.wrangler/`, nested `*/node_modules/`, `public/assets/aistudio/`, `.aistudio/`, and `*.sqlite`/`*.db`/`*.db-wal`/`*.db-shm`).
  3. Align `regenerateCodegenFiles()` banner & export order in `manage/app.js` 1:1 with `scripts/sync-pages.ts`.
  4. Fix `renderConfigFilesTable()` pre-import state (`not loaded` badge when `session.files.size === 0` + include core reference files).
  5. Add ZIP32 bounds checks (`<= 65535` entries, `< 0xffffffff` offset/sizes) in `manage/zip.js`.
  6. Convert sidebar `.nav-item` items in `manage/index.html` + `manage/styles.css` to keyboard-accessible `<button type="button" class="nav-item">`.
- **Verification Gate:** `npm run lint`, `npm test` (codegen parity, ZIP bounds, export exclusions, import `Page.tsx` validation), `npm run cf:build:manage`.

### Phase 03 — `/manage/` Schema & Manifest Documentation Parity
- **Target Bugs:** `MDOC-01`, `MDOC-02`, `MDOC-03`, `MDOC-04`
- **Deliverables:**
  1. Rewrite `manage/schema/trg-page.props.schema.md` to match `src/trgCore/TrgPageRenderer.tsx:78-86` (`activeTrgPageId`, `activeChat`, `entryProviderLabel`, `popupConfig`, `pageConfig`, `onSelectTrgPage`, `onBackToEntry`; remove dead props).
  2. Rewrite `manage/schema/entry-page.props.schema.md` to clearly separate `EntryPageRendererProps` (`src/runner/entryRouting.tsx:136-158`) vs actual `EntryPageComponentProps` (`173-198`, receives resolved `pageConfig`).
  3. Fix `manage/MANIFEST.md:13` (`wrangler.toml` -> `wrangler.template.toml`) and replace stale external `$id` URLs in `manage/schema/{page.manifest,zip-package}.schema.json`.
- **Verification Gate:** `npm run lint`, `npm test` (incl. `manageApp.test.ts` doc/schema assertions).

### Phase 04 — Public Pages Popup & Orphaned Config Key Alignment
- **Target Bugs:** `PUB-01`, `PUB-02`, `PUB-03`
- **Deliverables:**
  1. Add `showCloseIcon` prop (`X` Lucide icon) & `closeAriaLabel` config field to `InstagramEntryPopup`, `InstagramEntryPage/page.config.tsx`, `InstagramEntryPage/page.manifest.json`, and `InstagramEntryPage/Page.tsx` (matching `ChatsEntryPopup` & `resolvePopupDismissPolicy`).
  2. Remove dead/unused `header.backToEntryLabel` (`SupportPage`) and `bottomBarNotice.backLabel` (`windowsLight`) from `page.config.tsx` and `page.manifest.json`, and update `src/components/pageConfig.test.ts` + regenerate `src/generated/pages.manifest.gen.ts` via `npm run pages:sync`.
- **Verification Gate:** `npm run pages:sync`, `npm run lint`, `npm test`, `npm run build`, live Chromium popup test on `?entry=instagram-direct` with `showCloseIcon: true` & `lockPopup: true`.

### Phase 05 — Test DX, Backend Cold-Start Profile & Cloudflare Infra/Docs
- **Target Bugs:** `INFRA-01`, `INFRA-02`, `INFRA-03`, `INFRA-04`, `INFRA-05`
- **Deliverables:**
  1. Make clean-checkout `npm test` reliable by ensuring `pretest` builds `admin/` when `admin/dist/assets` is missing (or building `admin` inside `pretest`), verified from a clean state (`npm run clean && npm test`).
  2. Harden `scripts/cf-auto-provision.ts` `mergePagesDeploymentConfig()` so `PATCH` only targets the active Cloudflare Pages branch environment (`CF_PAGES_BRANCH` -> `production` vs `preview`, or preserves/never wipes unexposed secrets in the inactive environment) with regression unit tests in `functions/api/cloudflareApi.test.ts`.
  3. Fix `hasAppliedInitialConfiguredProfiles` in `src/core/apiEngine.ts:575-577` so `initialAppConfig` / DB-free default non-`default` `profiles.defaultMode` can initialize cleanly when `randomizeOnReload` is false, covered by `server.test.ts`.
  4. Sync `admin/CLOUDFLARE-DEPLOY.md:38-39` (`sessionStorage`), `CLOUDFLARE-DEPLOY.md:61` (`CF_R2_BUCKET_NAME=messenger-clone-r2` + `CF_AUTO_PROVISION_STRICT`), and `admin/index.html:10` body base classes (no conflicting Tailwind palette override before CSS tokens mount), then rebuild `admin/dist/`.
- **Verification Gate:** `npm run clean && npm test`, `npm run lint`, `npm run cf:build:all`.
