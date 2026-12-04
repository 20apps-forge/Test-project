# Baseline 22 — Post-`POST-AUDIT-018-HARDENING-UPDATE` Verified Baseline Freeze

> **Status:** **ACTIVE AUTHORITATIVE CONTINUATION BASELINE**  
> **Freeze Timestamp:** `2026-12-03T18:29:00-08:00`  
> **Supersedes:** [`21_PRE_AUDIT_018_HARDENING_BASELINE_FREEZE.md`](./21_PRE_AUDIT_018_HARDENING_BASELINE_FREEZE.md)  
> **Closed Update Track:** [`notes/POST-AUDIT-018-HARDENING-UPDATE/`](../POST-AUDIT-018-HARDENING-UPDATE/README.md) (**`3 / 3` Phases Completed**, All `AUDIT-01`–`AUDIT-06` Resolved & Verified)  
> **Source Forensic Audit:** [`notes/018-POST-BASELINE-20-FULL-FORENSIC-AUDIT-REPORT.md`](../018-POST-BASELINE-20-FULL-FORENSIC-AUDIT-REPORT.md)

---

## 1. Purpose of Baseline 22
Baseline 22 freezes the exact, live-verified repository state immediately after completing all **`3 / 3` Scope-Locked phases** of **`POST-AUDIT-018-HARDENING-UPDATE`**, resolving every finding (`AUDIT-01`–`AUDIT-06`) identified in Audit 018 with zero out-of-scope UI or architecture changes and zero `/manage/` isolation leaks.

---

## 2. Full Live Verification Gate Proof (Executed `2026-12-03T18:28–18:29`)

| Verification Check | Exact Command / Probe | Verified Live Result |
| :--- | :--- | :--- |
| **Standalone `/manage/` JS Syntax** | `node --check manage/app.js && node --check manage/zip.js` | **PASS** — Exit code `0` |
| **Page Registry Codegen** | `npm run pages:sync` | **PASS** — `[pages:sync] Generated registries for 3 entry + 2 trg pages.` |
| **Core Automated Test Suite** | `npm test` | **PASS** — **`73 / 73` tests passing** (`0` fail, `0` skipped) across **`14` test files** (`3813.56ms`) |
| **Standalone `/manage/` Sandbox Suite** | `npx --yes tsx --test scripts/manageApp.test.ts` | **PASS** — **`7 / 7` tests passing** (`0` fail, `0` skipped, `307.48ms`) |
| **TypeScript Lint (App + Functions)** | `npm run lint` (`tsc --noEmit` + `tsc -p functions/tsconfig.json --noEmit`) | **PASS** — **`0` TypeScript errors** |
| **Production Vite Client Build** | `npm run build` | **PASS** — `1729` modules transformed in `626ms` (`22` clean `dist/` files) |
| **Cloudflare Pages + Worker Build** | `npm run cf:build` | **PASS** — `vite build` (`530ms`) + `wrangler pages functions build` (`Compiled Worker successfully`, `.wrangler/functions-dist/index.js` = `378,804 B`) |
| **Edge Bundle Purity** | Regex scan of `.wrangler/functions-dist/index.js` | **PASS** — **`0` `node:` imports**, **`0` `react` imports** |
| **Strict `/manage/` Isolation** | Runtime import scan (`src/`, `functions/`, `server.ts`) + build output checks | **PASS** — **`0` runtime imports from `manage/`**, `dist/manage` absent, `.wrangler/functions-dist/manage` absent |
| **Full-Repo Markdown Link Audit** | Automated scan of all **`228`** `.md` files (pre-Baseline-22 file) | **PASS** — **`0` broken relative links** |

---

## 3. Repository Snapshot Metrics & Cryptographic Fingerprints

- **Tracked Workspace Files (pre-freeze file):** `404` files (`3,787,950 B`, excluding `node_modules/`, `dist/`, `.wrangler/`, `data/`, `.git/`, `.aistudio/`)
- **Markdown Documentation Files (pre-freeze file):** `228` `.md` files (`0` broken relative links)
- **Production Artifacts:** `dist/` (`22` files, `0` `/manage/` leaks) · `.wrangler/functions-dist/index.js` (`378,804 B`, `0` `node:`/`react` imports)

| Verified File | SHA-256 Prefix (`16` hex) | Role in Post-Audit-018 Hardening |
| :--- | :--- | :--- |
| `src/core/pageManifest.ts` | `04a6d0807761fbc2` | Strict manifest validator (`additionalProperties: false`, optional `meta.*`, recursive prototype-key guard — `AUDIT-01` core) |
| `src/trgCore/trgRouting.ts` | `ff1f022c37b11631` | Dynamic `mergeInstalledTargetManifests()` executed before `TRG_PAGE_LIST` snapshot (`AUDIT-02`) |
| `src/core/db/sqlStateStore.ts` | `2e2525502137d6e9` | Propagates SQL I/O read failures for automatic hydration retry (`AUDIT-04`) |
| `functions/api/kvStateStore.ts` | `5bdf58376e81f68a` | Propagates KV I/O read failures while tolerating malformed JSON (`AUDIT-04`) |
| `functions/api/[[path]].ts` | `914cde07be1e991c` | Per-binding + security-keyed D1/KV `ApiEngine` caches (`AUDIT-04`) |
| `src/App.Config.ts` | `a602b0ddf8a05e6f` | Dynamic manifest ID lists in `validateAppConfigPatch()` errors (`AUDIT-04`) |
| `manage/app.js` | `f170942d4e47b216` | Full schema parity, path sanitization, boolean codegen gating + install rollback, file-input `try/catch` + reset, preview URL allowlist (`AUDIT-01` `/manage/`, `AUDIT-03`) |
| `manage/index.html` | `2816638dbe6ef1bb` | Manual regenerate button wired to `handleManualRegenerate()` (`AUDIT-03`) |
| `manage/zip.js` | `ec612020cd45d7c8` | Zero-CDN ZIP reader/writer (unchanged, syntax-verified) |
| `manage/schema/page.manifest.schema.json` | `0610aadc222300c8` | Authoritative frozen `schemaVersion: 1` JSON Schema |
| `scripts/manageApp.test.ts` | `3bc9ea56a1ea3f1a` | Standalone `node:vm` sandbox verification suite (`7/7` passing) |
| `README.md` | `a5f78fd422110760` | Synced `page.manifest.json`, `storageHealthy`, test counts, and standalone `/manage/` deploy option (`AUDIT-05`) |

---

## 4. Closed Audit-018 Findings Matrix (`6 / 6` Resolved)

| Finding | Severity | Resolution Summary | Completed Phase |
| :--- | :--- | :--- | :--- |
| **`AUDIT-01`** | **High** | Enforced 100% `page.manifest.schema.json` parity (`additionalProperties: false`, untrimmed slugs/folderName regex, unique `routeIds`, optional `meta.*`, recursive prototype-key guard) in both `src/core/pageManifest.ts` and `manage/app.js`. | **Phase 01 & Phase 02** |
| **`AUDIT-02`** | **High** | Exported `mergeInstalledTargetManifests()` and moved dynamic `INSTALLED_TRG_MANIFESTS` merging before `TRG_PAGE_LIST` construction in `src/trgCore/trgRouting.ts`. | **Phase 01** |
| **`AUDIT-03`** | **High** | Made `regenerateCodegenFiles()` return `boolean` with rollback/export gating (`handleManualRegenerate()`), added `normalizeSafeRelativePath()`, wrapped all 4 file inputs in `try/catch/finally` + `.value = ''`, and restricted `loadPreviewFrame()` to `/` (non-`//`) or `http:`/`https:`. | **Phase 02** |
| **`AUDIT-04`** | **Medium** | Propagated transient DB/KV read I/O errors so `apiEngine` retries hydration automatically, keyed D1/KV caches by security env options, and synced `validateAppConfigPatch()` error messages to dynamic manifest IDs. | **Phase 01** |
| **`AUDIT-05`** | **Medium** | Synced `manage/schema/{entry-page.props.schema,trg-page.props.schema,db-page-configs.schema,MANIFEST}.md` and root `README.md` with exact live types, line numbers, test counts, `page.manifest.json`, and `storageHealthy`. | **Phase 03** |
| **`AUDIT-06`** | **Low** | Updated `manage/docs/{02,03,05}-*.md` Step 4 to document automatic dynamic discovery via `npm run pages:sync` and optional `src/App.Config.ts` default/trigger overrides. | **Phase 03** |

---

## 5. Protected Invariants Verified at Baseline 22
- **Zero Unintended UI / Feature Changes:** All 5 page packages (`ChatsPage`, `InstagramEntryPage`, `WorkspacePage`, `SupportPage`, `WindowsLightPage`), popups, layouts, and `DEMO-01`–`DEMO-05` labels remain intact.
- **No Settings Modal:** Inline runtime/config controls remain strictly inside `WorkspacePage.tsx`.
- **Strict `/manage/` Isolation:** Zero imports from `manage/` inside `src/`, `server.ts`, or `functions/`; excluded from `dist/`, `.wrangler/functions-dist/`, and clean `.zip` exports.
- **Zero Pending Update Phases:** Both `MANAGE-FULL-PARITY-UPDATE` (`2/2`) and `POST-AUDIT-018-HARDENING-UPDATE` (`3/3`) are 100% completed and verified.
