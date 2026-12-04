# 002 — Step-by-Step Phase Roadmap (`POST-AUDIT-018-HARDENING-UPDATE`)

**Locked Baseline:** `Baseline 21` (`notes/BASELINE/21_PRE_AUDIT_018_HARDENING_BASELINE_FREEZE.md`)  
**Total Phases:** **`3`** (`Phase 01` → `Phase 02` → `Phase 03`)  
**Goal:** Resolve all `6` verified findings (`AUDIT-01`–`AUDIT-06`) cleanly with zero regression to existing UI, features, routing, database tables, or `/manage/` isolation.

---

## Phase 01 — Core Manifest Validator, Dynamic Target Routing & Backend/Edge Resilience

- **Findings Resolved:** `AUDIT-01` (core), `AUDIT-02`, `AUDIT-04`
- **Scope Lock (Allowed Files ONLY):**
  - `src/core/pageManifest.ts` & `src/core/pageManifest.test.ts`
  - `src/trgCore/trgRouting.ts` & `src/trgCore/trgRouting.test.ts`
  - `src/core/apiEngine.ts`
  - `src/core/db/sqlStateStore.ts` & `src/core/db/sqlStateStore.test.ts`
  - `functions/api/kvStateStore.ts`, `functions/api/[[path]].ts` & `functions/api/cloudflareApi.test.ts`
  - `src/App.Config.ts` & `src/App.Config.test.ts`
- **Exact Deliverables:**
  1. **`src/core/pageManifest.ts` (`AUDIT-01` core):**
     - Enforce `additionalProperties: false` on manifest root (`schemaVersion`, `pageId`, `group`, `folderName`, `routeIds`, `meta`, `assets`, `config`), `meta` (`title`, `label`, `description`, `providerName`, `category`, `responseEta`), and `assets` (`photos`, `videos`, `audio`).
     - Validate optional `meta.providerName`, `meta.category`, and `meta.responseEta` as non-empty strings when provided.
     - Add recursive `hasForbiddenKeyDeep()` check rejecting `__proto__`, `constructor`, and `prototype` keys anywhere inside `raw.config`.
  2. **`src/trgCore/trgRouting.ts` (`AUDIT-02`):**
     - Move the `for (const manifest of INSTALLED_TRG_MANIFESTS)` dynamic merge loop **above** `export const TRG_PAGE_LIST: TrgPageConfig[] = Object.values(TRG_PAGE_REGISTRY);` so every dynamically installed `trg` page package immediately appears in `TRG_PAGE_LIST` (WorkspacePage, SupportPage, EntryPopup).
  3. **`src/core/apiEngine.ts`, `src/core/db/sqlStateStore.ts`, `functions/api/kvStateStore.ts` (`AUDIT-04` Part A):**
     - Stop swallowing DB/KV read errors silently inside `load()` (re-throw on driver/I/O failures while still returning `null` for valid empty stores or malformed JSON) so `apiEngine.ts` only sets `hasHydratedFromPersistence = true` when `persistence.load()` succeeds without throwing — ensuring transient startup outages automatically retry on subsequent `GET` requests.
  4. **`functions/api/[[path]].ts` (`AUDIT-04` Part B):**
     - Change `d1EnginesByBinding` and `kvEnginesByBinding` from `WeakMap<object, ApiEngine>` to `WeakMap<object, Map<string, ApiEngine>>` keyed by the same security options key (`apiAuthToken|requireAuthForReads|forceSyncOnRead|corsOrigin|rateLimitMaxMutatingPerMinute`) used by `neonEnginesByUrl` and `memoryEnginesBySecurityKey` (bounded to 8 entries per binding).
  5. **`src/App.Config.ts` (`AUDIT-04` Part C):**
     - Update `validateAppConfigPatch()` error strings at L533 & L542 to print `Array.from(VALID_PROVIDER_ENTRY_IDS).join(', ')` and `Array.from(VALID_TRG_ROUTE_IDS).join(', ')` so dynamically installed manifest IDs match the validation error messages.
  6. **Automated Tests:** Add targeted unit/integration tests covering every single Phase 01 fix.
- **UI / Unrelated Feature Impact:** **ZERO** (pure core/backend logic).
- **Phase 01 Verification Gate:**
  `npm run pages:sync && npm test && npm run lint && npm run build && npm run cf:build` + post-patch self-audit of touched files.

---

## Phase 02 — `/manage/` Standalone Security, Validation & Error-Handling Hardening

- **Findings Resolved:** `AUDIT-01` (`/manage/`), `AUDIT-03`
- **Scope Lock (Allowed Files ONLY):**
  - `manage/app.js`
  - `manage/index.html`
  - Dedicated standalone verification check (`node --check manage/app.js && node --check manage/zip.js` + Node VM/sandbox test script inside `scripts/` or inline test verifying `manage/app.js` functions without touching `src/`, `server.ts`, or `functions/`).
- **Exact Deliverables:**
  1. **`manage/app.js` — Strict Schema-Parity Validator (`AUDIT-01` manage):**
     - Update `validateManifestObject(m)` to match `manage/schema/page.manifest.schema.json` 100%:
       - Exact allowed-key sets (`additionalProperties: false`) for root, `meta`, and `assets`.
       - Untrimmed `pageId` (`^[a-zA-Z0-9][a-zA-Z0-9-]*$`), untrimmed `folderName` (`^[a-zA-Z0-9][a-zA-Z0-9_-]*$`), untrimmed `routeIds` items + `uniqueItems: true` check.
       - Optional `meta.providerName`, `meta.category`, `meta.responseEta` non-empty string checks.
       - Recursive `hasForbiddenKeyDeep(m.config)` check rejecting `__proto__`, `constructor`, and `prototype`.
  2. **`manage/app.js` & `manage/index.html` — Boolean Codegen Contract (`AUDIT-03` Part A):**
     - Make `regenerateCodegenFiles()` return `false` on any collision/abort and `true` on success.
     - Update all callers (`manage/index.html` L102 via a clean `window.handleManualRegenerate()` handler, `commitPageDetail`, `doDeletePage`, `installPageEntries`, and `exportCleanZip`) to halt and avoid false green success toasts or broken ZIP downloads if `regenerateCodegenFiles()` returns `false`.
     - Ensure `installPageEntries()` rolls back or validates cleanly so failed codegen never leaves partial files in `session.files` / `session.added`.
  3. **`manage/app.js` — Safe ZIP Path Sanitization & Corrupt ZIP Error Handling (`AUDIT-03` Part B):**
     - Add `normalizeSafeZipPath(rawPath)` that converts `\` → `/`, strips leading `/`, and rejects any path containing `..` segments or null bytes (`\0`). Apply in `handleProjectFileList()`, `handleProjectZip()`, and `installPageEntries()`.
     - Wrap all 4 file input listeners (`projectFolderInput`, `projectZipInput`, `pageZipInput`, `pageFolderInput`) in `try { ... } catch (err) { showToast('error', ...); addLog('error', ...); } finally { e.target.value = ''; }`.
  4. **`manage/app.js` — Safe Preview URL Protocol Validation (`AUDIT-03` Part C):**
     - Update `loadPreviewFrame()` to permit only relative root paths starting with `/` (and not `//`) or valid `http:` / `https:` URLs parsed via `new URL(raw)`. Reject `javascript:`, `data:`, `file:`, etc. with an error toast and log entry.
- **UI / Unrelated Feature Impact:** **ZERO** on the main application (`src/` untouched; only `/manage/` internal JS validation/error safety hardened).
- **Phase 02 Verification Gate:**
  `node --check manage/app.js && node --check manage/zip.js && npm run pages:sync && npm test && npm run lint && npm run build && npm run cf:build` + strict `/manage/` isolation check + post-patch self-audit.

---

## Phase 03 — `/manage/` Frozen Schema Docs, Guides & Root `README.md` 100% Parity Sync

- **Findings Resolved:** `AUDIT-05`, `AUDIT-06`
- **Scope Lock (Allowed Files ONLY):**
  - `manage/schema/entry-page.props.schema.md`
  - `manage/schema/trg-page.props.schema.md`
  - `manage/schema/db-page-configs.schema.md`
  - `manage/schema/MANIFEST.md`
  - `manage/docs/02-CREATE-ENTRY-PAGE-GUIDE.md`
  - `manage/docs/03-CREATE-TRG-PAGE-GUIDE.md`
  - `manage/docs/05-AI-AGENT-WORKFLOW-AND-CHECKLIST.md`
  - `README.md`
- **Exact Deliverables:**
  1. **`manage/schema/entry-page.props.schema.md` (`AUDIT-05`):**
     - L28: `pagesConfig?: Record<string, unknown>;` → `pagesConfig?: Partial<AppPagesConfig>;`
     - L43: `onOpenEntryPopup?: (sourceTrigger?: string) => void;` → `onOpenEntryPopup: (sourceTrigger?: string) => void;`
  2. **`manage/schema/trg-page.props.schema.md` (`AUDIT-05`):**
     - L28: fix line reference `TrgPageRenderer.tsx L55` → `TrgPageRenderer.tsx L49`.
  3. **`manage/schema/db-page-configs.schema.md` (`AUDIT-05`):**
     - L3: fix line references `sqlStateStore.ts (L22–36, L95–100)` → exact verified line ranges after Phase 01 (`L22–35, L100–105` or exact post-Phase-01 lines).
  4. **`manage/schema/MANIFEST.md` (`AUDIT-05`):**
     - L11: update scope text to reflect `ENTRY_PAGE_IDS`, `INSTALLED_ENTRY_PAGE_IDS`, and `PAGE_MANIFESTS` dynamic group parity.
  5. **`manage/docs/{02,03,05}-*.md` (`AUDIT-06`):**
     - Update Step 4 / Step 4 / Step 4 guidance to explain clearly that `EntryPageRenderer` (`pages.ui.gen.ts`), `TrgPageRenderer` (`pages.ui.gen.ts`), and `TRG_PAGE_REGISTRY` / `TRG_PAGE_LIST` (`INSTALLED_TRG_MANIFESTS`) dynamically resolve installed page packages automatically after `npm run pages:sync`, and that editing `src/App.Config.ts` is only needed when changing default routing, trigger mappings, or static TypeScript ID constants.
  6. **`README.md` (`AUDIT-05`):**
     - L17: note both dev-only `/manage/` server mounting and optional standalone Cloudflare Pages deployment (`manage/CLOUDFLARE-DEPLOY.md`, excluded from main app production `dist/` and `.zip` exports).
     - L23: update test count to match exact live passing test count after Phases 01–02.
     - L80: fix `manifest.json` → `page.manifest.json`.
     - L93: include `storageHealthy` in the `GET /api/health` JSON payload shape.
- **UI / Unrelated Feature Impact:** **ZERO** (100% documentation & schema parity sync).
- **Phase 03 Verification Gate:**
  Full verification gate + doc-vs-code line-number cross-check + update `project/` & `docs/` & `notes/` completion ledgers.

---

## Execution Order Summary
| Phase | Focus | Findings | Status |
| :--- | :--- | :--- | :--- |
| **Phase 01** | Core Manifest Validator, `TRG_PAGE_LIST` & Backend/Edge Resilience | `AUDIT-01` (core), `AUDIT-02`, `AUDIT-04` | **Pending Approval** |
| **Phase 02** | `/manage/` Standalone Security, Validation & Error Hardening | `AUDIT-01` (`/manage/`), `AUDIT-03` | **Pending Phase 01** |
| **Phase 03** | `/manage/` Frozen Schemas, Guides & Root `README.md` Parity Sync | `AUDIT-05`, `AUDIT-06` | **Pending Phase 02** |
