# `002` — A–Z Step-by-Step Phased Implementation Roadmap (`4` Phases)

> **Baseline Lock:** `Baseline 62` · **Total Findings Addressed:** `19` (`ADMIN-BE-01`–`07`, `ADMIN-UI-01`–`07`, `ADOC-01`–`05`)

---

## Execution Order & Dependency Rationale

`Phase 01` → `Phase 02` → `Phase 03` → `Phase 04`

1. **`Phase 01` (Admin Backend Core Parity & Hardening)** lands `GET /api/admin/config`, reset/rollback `chats`/`profileConfig` sync, no-op `PATCH` history deduplication, `seed` + missed-call rename validation, lock-free external `fetchRandomUsers`, and config string length bounds first — without breaking any existing Admin V2 UI behavior.
2. **`Phase 02` (Admin API Client, Optimistic Conflict & Static Guards)** switches `admin/src/api.ts` onto `GET /api/admin/config`, adds multi-tab `configRevision` (`If-Match` / `baseConfigRevision` `409 CONFIG_REVISION_CONFLICT`) protection + expired `401`/`403` auto-disconnect across all Admin actions + visible history error handling, and closes dev Vite `/admin/assets/*` & prod Express `/admin/*` static fallbacks.
3. **`Phase 03` (Admin UI State Safety, Validation, LiveData & `1440px` Preview Fidelity)** resolves cross-section unsaved config loss (`ADMIN-UI-01`), live JSON syntax/diff feedback (`ADMIN-UI-02`), `ConfigSection` numeric range bounds / draft mapping / enum fallback (`ADMIN-UI-03`), true scaled `1440px` desktop preview fidelity (`ADMIN-UI-04`), and `LiveDataSection` seed validation / empty-chat / modified row cues (`ADMIN-UI-05`), then rebuilds `admin/dist/`.
4. **`Phase 04` (Docs, `MEMORY.md` & Final Verification)** synchronizes all 5 documentation drift items (`ADOC-01`–`ADOC-05`) with the newly finalized runtime behavior and executes the full verification + live Chromium Playwright visual & interactive gate.

---

## Phase Breakdown & Verification Gates

### Phase 01 — Admin Backend Route Parity, Reset/Rollback Sync & No-Op/Lock/Validation Hardening
- **Target Bugs:** `ADMIN-BE-01`, `ADMIN-BE-02`, `ADMIN-BE-03`, `ADMIN-BE-04`, `ADMIN-BE-05`, `ADMIN-BE-06`
- **Deliverables:**
  1. Add `GET /api/admin/config` in `src/core/apiEngine.ts` returning `{ config: appConfig, chats, threadsByChatId: buildThreadsRecord(), profileConfig, configRevision }` with `Cache-Control: private, no-store` (`respondCachedJson(..., 'admin-cfg', true)`).
  2. Synchronize `chats` & `profileConfig` inside `POST /api/admin/config/rollback` and `POST /api/admin/config/reset` (including pre-fetching `randomuser.me` if reverting to `auto` with `!randomizeOnReload`), and return `{ config, chats, profileConfig, ... }` matching `PATCH /api/admin/config`.
  3. Compute `nextConfig` in `PATCH /api/admin/config` before calling `pushConfigHistory`; if `JSON.stringify(nextConfig) === JSON.stringify(prevConfig)` and no `profiles` recompute applies, return `200 { config: appConfig, chats, profileConfig, unchanged: true }` without appending duplicate history or rewriting storage.
  4. Validate explicit non-integer / non-finite `seed` on `POST /api/admin/chats/profiles` (`400 INVALID_SEED`), and update `chat.lastMsg = \`You missed a call from ${nextName}.\`` on `PATCH /api/admin/chats/:id` when `chat.isMissedCall === true`.
  5. Pre-fetch external `fetchRandomUsers` HTTP I/O outside `withMutationLock` when `mode === 'auto'` so unrelated Admin writes never wait up to `60s` behind upstream network requests.
  6. Add max length caps in `src/App.Config.ts` `validateAppConfigPatch` (`<= 200` for short labels/appName/keys, `<= 2000` for text sections).
- **Verification Gate:** `npm test` (`server.test.ts`, `src/App.Config.test.ts`, `functions/api/cloudflareApi.test.ts`), `npm run lint`.

### Phase 02 — Admin API Client Parity, Multi-Tab Conflict Guard & Static Asset Hardening
- **Target Bugs:** `ADMIN-BE-07`, `ADMIN-UI-06`, `ADMIN-UI-07`
- **Deliverables:**
  1. Update `src/core/apiEngine.ts` to expose `configRevision` (`computeFnv1aHex(JSON.stringify(appConfig))`) on `GET /api/admin/config`, `PATCH /api/admin/config`, `POST /api/admin/config/reset`, and `POST /api/admin/config/rollback`, and reject stale `If-Match` / `baseConfigRevision` mismatches with HTTP `409 CONFIG_REVISION_CONFLICT`.
  2. Update `admin/src/api.ts` & `admin/src/types.ts` so `connectAndSync()` calls `GET /api/admin/config` instead of public `/api/config` & `/api/chats`, tracks `configRevision` across `Save`/`Reset`/`Rollback`, and surfaces `fetchConfigHistory` errors via explicit warnings instead of silent `null`.
  3. Centralize `401`/`403` expired-session cleanup (`clearAdminSession()` + return to `AuthGate`) across all `admin/src/App.tsx` actions (`Refresh`, `Save`, `Reset`, `Rollback`, `LiveDataSection`).
  4. Guard `/admin` in production `server.ts` (`404` when `!enableAdminStatic`) and missing `/admin/assets/*` / file extensions in `vite.config.ts` (`404 Asset not found`).
  5. Rebuild `admin/dist/` via `npm run build:admin` and add unit/integration tests in `server.test.ts` & `scripts/adminApp.test.ts`.
- **Verification Gate:** `npm test`, `npm run lint`, `npm run build:admin`.

### Phase 03 — Admin UI State Safety, Validation, LiveData UX & `1440px` Preview Fidelity
- **Target Bugs:** `ADMIN-UI-01`, `ADMIN-UI-02`, `ADMIN-UI-03`, `ADMIN-UI-04`, `ADMIN-UI-05` (plus `ADMIN-BE-02` client sync)
- **Deliverables:**
  1. Update `admin/src/App.tsx` to preserve cross-section edits seamlessly by computing and PATCHing the dirty diff between `lastSyncedConfig` and `draftConfig` on `Save Changes`, syncing `res.chats` & `res.profileConfig` on `PATCH`/`Reset`/`Rollback`, tracking JSON/LiveData dirty state in `hasUnsavedChanges`, and registering `beforeunload` warning when dirty.
  2. Update `admin/src/components/JsonInspectorSection.tsx` with live JSON syntax/object validation (`aria-invalid` + inline error), dirty indicator sync, clean no-op guard (`Apply & Save JSON` disabled when unchanged or invalid), and safe preservation of edited JSON across reloads until applied/discarded.
  3. Update `admin/src/components/ConfigSection.tsx` with field-aware numeric min/max validation (`500..60000` for `apiTimeoutMs`, `0..120000` for `*DelayMs`, `>= 1` safe int for `defaultChatId`), explicit warning/validation when a draft mapping row has an empty key before Save, and `<Select>` fallback `<option>` for `enumOpts`.
  4. Update `admin/src/components/LivePreviewPane.tsx` using `ResizeObserver` + scaled `1440px` viewport wrapper (`transform: scale(...)`) in `Desktop 1440px` mode so the embedded Public Messenger genuinely renders its 3-column `1440px` layout instead of a `635px` single-column pane.
  5. Update `admin/src/components/LiveDataSection.tsx` with explicit non-integer `profileSeed` error handling, empty-`chats` placeholder/disabled send guard in `Messages`, and visual modified-row highlight + secondary/primary button distinction on `Chats` & `Tasks`.
  6. Rebuild `admin/dist/` and extend `scripts/adminApp.test.ts`.
- **Verification Gate:** `npm test`, `npm run lint`, `npm run cf:build:all`, live Chromium Playwright tests (`1440x900` & `390x844`) verifying cross-section save persistence, JSON validation, `1440px` preview 3-column rendering, and `0` console errors.

### Phase 04 — Documentation, `MEMORY.md` & Final Verification
- **Target Bugs:** `ADOC-01`, `ADOC-02`, `ADOC-03`, `ADOC-04`, `ADOC-05`
- **Deliverables:**
  1. Sync `MEMORY.md` (`7` SQL tables, `403 ADMIN_ONLY` public writes, exact `/api/admin/health` & `/api/admin/config` fields).
  2. Sync `project/architecture/server-and-api.md`, `docs/api/http-and-edge-api.md`, `docs/reference/configuration.md` (`11` shared popup controls), `docs/guides/cloudflare-deployment.md` (`sessionStorage`), and `docs/development/testing.md` (final test counts).
  3. Final clean verification pass (`npm run pages:sync && npm test && npm run lint && npm run cf:build:all`) + `Baseline 63` freeze check.
- **Verification Gate:** `npm run pages:sync && npm test && npm run lint && npm run cf:build:all`.
