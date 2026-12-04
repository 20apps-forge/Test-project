# 001 — Forensic Audit & Strict Scope Lock (`POST-AUDIT-018-HARDENING-UPDATE`)

**Locked Baseline:** [`notes/BASELINE/21_PRE_AUDIT_018_HARDENING_BASELINE_FREEZE.md`](../BASELINE/21_PRE_AUDIT_018_HARDENING_BASELINE_FREEZE.md)  
**Source Audit Report:** [`notes/018-POST-BASELINE-20-FULL-FORENSIC-AUDIT-REPORT.md`](../018-POST-BASELINE-20-FULL-FORENSIC-AUDIT-REPORT.md)  
**Total Verified Findings:** **`6` (`3` High, `2` Medium, `1` Low)**

---

## 1. Exact Verified Findings Matched Against Baseline 21

### `AUDIT-01` (High) — Manifest Validation & Security Parity Gaps (`src/core/pageManifest.ts` + `manage/app.js` vs `manage/schema/page.manifest.schema.json`)
- **Live Proof (`manage/schema/page.manifest.schema.json` L7, L25, L36, L42, L45, L51, L57–59, L64):**
  Enforces `additionalProperties: false` on root, `meta`, and `assets`; untrimmed `pageId` (`^[a-zA-Z0-9][a-zA-Z0-9-]*$`); `folderName` (`^[a-zA-Z0-9][a-zA-Z0-9_-]*$`); `routeIds` `uniqueItems: true`; optional `meta.{providerName,category,responseEta}` non-empty strings. `manage/AGENTS.md` Rule 6 forbids `__proto__`, `constructor`, `prototype` keys anywhere in `page.manifest.json`.
- **Live Defect 1 (`src/core/pageManifest.ts` L238–328):**
  `validatePageManifest()` does not enforce `additionalProperties: false` on root/`meta`/`assets`, does not validate optional `meta.{providerName,category,responseEta}` types, and does not recursively reject `__proto__`/`constructor`/`prototype` keys inside `raw.config`.
- **Live Defect 2 (`manage/app.js` L104–138, L621–636):**
  `validateManifestObject()` trims `pageId` (L107) and `routeIds` (L115), never enforces `^[a-zA-Z0-9][a-zA-Z0-9_-]*$` on `folderName` (L111 — allowing `../../evil` path traversal into L629 `targetPrefix`), does not reject intra-manifest duplicate `routeIds`, does not check `additionalProperties: false` or optional `meta.*` strings, and does not recursively reject prototype-pollution keys in `m.config`.
- **Assigned Scope:** Core validator in **Phase 01** (`src/core/pageManifest.ts`); standalone manager validator in **Phase 02** (`manage/app.js`).

### `AUDIT-02` (High) — Dynamic Target Routing Bug (`TRG_PAGE_LIST` Snapshot Ordering)
- **Live Proof (`src/trgCore/trgRouting.ts` L140 vs L167–181):**
  ```ts
  // L140 — evaluated BEFORE dynamic merge loop
  export const TRG_PAGE_LIST: TrgPageConfig[] = Object.values(TRG_PAGE_REGISTRY);
  ...
  // L167–181 — dynamically merges INSTALLED_TRG_MANIFESTS AFTER TRG_PAGE_LIST was already frozen
  for (const manifest of INSTALLED_TRG_MANIFESTS) { ... }
  ```
- **Impact:** Newly installed `src/pages/trg/<NewPage>/` packages appear in `TRG_PAGE_REGISTRY` but are missing from `TRG_PAGE_LIST` (used by `WorkspacePage`, `SupportPage`, and `EntryPopup`).
- **Assigned Scope:** **Phase 01** (`src/trgCore/trgRouting.ts`).

### `AUDIT-03` (High) — `/manage/` Silent Codegen Aborts, Unhandled Corrupt ZIP Rejections, ZIP Path Traversal & Unsafe Preview URLs
- **Live Proof (`manage/app.js` L171–226, L486, L515, L552–557, L569–573, L635, L647, L686–713 & `manage/index.html` L102):**
  1. `regenerateCodegenFiles()` returns `undefined` on duplicate folder/pageId/routeId abort (L180, L186, L193). Callers (`manage/index.html` L102, `commitPageDetail` L486, `doDeletePage` L515, `installPageEntries` L635, `exportCleanZip` L647) ignore aborts and display green success toasts or download corrupted ZIPs.
  2. File inputs (`projectFolderInput`, `projectZipInput`, `pageZipInput`, `pageFolderInput`, L683–701) have no `try/catch` around `PageManagerZip.readZip(...)` or file reads and never reset `e.target.value = ''`.
  3. `handleProjectZip()` (L552–557) and `installPageEntries()` (L569–573) do not normalize `\` or reject `..` traversal path segments from ZIP entries.
  4. `loadPreviewFrame()` (L703–713) assigns `frame.src = raw` with no protocol validation (permitting `javascript:` or `data:` URLs).
- **Assigned Scope:** **Phase 02** (`manage/app.js`, `manage/index.html`).

### `AUDIT-04` (Medium) — Persistence Outage Sticky Hydration, Edge Binding Cache Key Gaps & Static Config Validation Errors
- **Live Proof:**
  1. `src/core/db/sqlStateStore.ts` (L374–376) and `functions/api/kvStateStore.ts` (L54–56) swallow read errors in `load()` and return `null`, while `src/core/apiEngine.ts` (L361–367) sets `hasHydratedFromPersistence = true` unconditionally after `await persistence.load()`. A transient startup read error permanently suppresses re-hydration on `GET` requests under default Node SQLite (`forceSyncOnRead: false`).
  2. `functions/api/[[path]].ts` (L41, L43, L111–121, L158–169) caches D1 and KV `ApiEngine` instances in `WeakMap<object, ApiEngine>` keyed only by binding reference, ignoring `API_AUTH_TOKEN`, `REQUIRE_AUTH_FOR_READS`, `FORCE_SYNC_ON_READ`, `CORS_ALLOWED_ORIGIN`, and `RATE_LIMIT_MAX_MUTATING_PER_MIN` differences.
  3. `src/App.Config.ts` (L533, L542) builds validation error strings using static `PROVIDER_ENTRY_PAGE_IDS` and `Object.values(TRG_ROUTE_IDS)` instead of dynamic `Array.from(VALID_PROVIDER_ENTRY_IDS)` and `Array.from(VALID_TRG_ROUTE_IDS)`.
- **Assigned Scope:** **Phase 01** (`src/core/apiEngine.ts`, `src/core/db/sqlStateStore.ts`, `functions/api/kvStateStore.ts`, `functions/api/[[path]].ts`, `src/App.Config.ts`).

### `AUDIT-05` (Medium) — `/manage/schema/*` & Root `README.md` Parity Mismatches vs Live Code
- **Live Proof:**
  1. `manage/schema/entry-page.props.schema.md` L28 (`Record<string, unknown>` vs live `Partial<AppPagesConfig>` in `src/runner/entryRouting.tsx` L87) and L43 (`onOpenEntryPopup?:` vs live required `onOpenEntryPopup:` in `entryRouting.tsx` L102).
  2. `manage/schema/trg-page.props.schema.md` L28 cites `TrgPageRenderer.tsx L55` (live: **L49**).
  3. `manage/schema/db-page-configs.schema.md` L3 cites `sqlStateStore.ts (L22–36, L95–100)` (live: **L22–35, L100–105**).
  4. `manage/schema/MANIFEST.md` L11 omits `INSTALLED_ENTRY_PAGE_IDS` / `PAGE_MANIFESTS`.
  5. `README.md` L17 (omits standalone Cloudflare Pages deploy option), L23 (`65` tests / `13` suites vs live `70`+ tests / `14`+ files), L80 (`manifest.json` vs `page.manifest.json`), L93 (omits `storageHealthy` from `GET /api/health`).
- **Assigned Scope:** **Phase 03** (`manage/schema/*.md`, `README.md`).

### `AUDIT-06` (Low) — Outdated Manual-Wiring Guidance in `/manage/docs/`
- **Live Proof (`manage/docs/02-CREATE-ENTRY-PAGE-GUIDE.md` L69–72, `03-CREATE-TRG-PAGE-GUIDE.md` L79–82, `05-AI-AGENT-WORKFLOW-AND-CHECKLIST.md` L22–24):**
  Still tells developers/AI agents to manually edit `EntryPageRenderer`, `TrgPageRenderer`, and `TRG_PAGE_REGISTRY`, even though `EntryPageRenderer` (`src/runner/entryRouting.tsx` L108–111) and `TrgPageRenderer` (`src/trgCore/TrgPageRenderer.tsx` L34–37) already dynamically load components from `src/generated/pages.ui.gen.ts` and `src/trgCore/trgRouting.ts` dynamically merges `INSTALLED_TRG_MANIFESTS`.
- **Assigned Scope:** **Phase 03** (`manage/docs/{02,03,05}-*.md`).

---

## 2. Strict Per-Phase Scope Lock Matrix

| Phase | Findings Closed | Strictly Allowed Source/Doc Files | Strictly Forbidden (ZERO Edits Allowed) |
| :--- | :--- | :--- | :--- |
| **Phase 01** | `AUDIT-01` (core), `AUDIT-02`, `AUDIT-04` | `src/core/pageManifest.ts`, `src/core/pageManifest.test.ts`, `src/trgCore/trgRouting.ts`, `src/trgCore/trgRouting.test.ts`, `src/core/apiEngine.ts`, `src/core/db/sqlStateStore.ts`, `src/core/db/sqlStateStore.test.ts`, `functions/api/kvStateStore.ts`, `functions/api/[[path]].ts`, `functions/api/cloudflareApi.test.ts`, `src/App.Config.ts`, `src/App.Config.test.ts` (+ governance logs) | All React UI components (`src/pages/**`, `src/components/**`, `src/App.tsx`), `server.ts`, `manage/**`, `README.md` |
| **Phase 02** | `AUDIT-01` (`/manage/`), `AUDIT-03` | `manage/app.js`, `manage/index.html`, plus standalone `/manage/` verification test (`scripts/manageApp.test.ts` — strictly outside `src/`, `server.ts`, `functions/`, `dist/`, and `.wrangler/functions-dist/`) (+ governance logs) | All files in `src/**`, `functions/**`, `server.ts`, `manage/schema/**`, `manage/docs/**`, `README.md` |
| **Phase 03** | `AUDIT-05`, `AUDIT-06` | `manage/schema/entry-page.props.schema.md`, `manage/schema/trg-page.props.schema.md`, `manage/schema/db-page-configs.schema.md`, `manage/schema/MANIFEST.md`, `manage/docs/02-CREATE-ENTRY-PAGE-GUIDE.md`, `manage/docs/03-CREATE-TRG-PAGE-GUIDE.md`, `manage/docs/05-AI-AGENT-WORKFLOW-AND-CHECKLIST.md`, `README.md` (+ governance logs & `project/`/`docs/` sync) | All executable runtime code (`src/**`, `functions/**`, `server.ts`, `manage/app.js`, `manage/zip.js`, `manage/index.html`, `scripts/**`) |

> **Zero UI/Feature Drift Guarantee:** None of the 3 phases touch any React component, CSS file, layout, page package, `DEMO-01`–`DEMO-05` control, or `WorkspacePage` inline control.
