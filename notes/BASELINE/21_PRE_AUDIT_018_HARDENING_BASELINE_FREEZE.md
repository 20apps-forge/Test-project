# Baseline 21 — Pre-`POST-AUDIT-018-HARDENING-UPDATE` Verified Baseline Freeze

> **Status:** **ACTIVE AUTHORITATIVE PRE-UPDATE BASELINE**  
> **Freeze Timestamp:** `2026-12-03T18:07:00-08:00`  
> **Supersedes:** [`20_MANAGE_FULL_PARITY_VERIFIED_BASELINE_FREEZE.md`](./20_MANAGE_FULL_PARITY_VERIFIED_BASELINE_FREEZE.md)  
> **Matched Forensic Audit:** [`notes/018-POST-BASELINE-20-FULL-FORENSIC-AUDIT-REPORT.md`](../018-POST-BASELINE-20-FULL-FORENSIC-AUDIT-REPORT.md) (`AUDIT-01`–`AUDIT-06`)  
> **Target Update Track:** [`notes/POST-AUDIT-018-HARDENING-UPDATE/`](../POST-AUDIT-018-HARDENING-UPDATE/README.md) (`Phase 01` – `Phase 03`, **`0 / 3` Completed**)

---

## 1. Purpose of Baseline 21
Baseline 21 freezes the exact, live-verified repository state immediately prior to executing **`POST-AUDIT-018-HARDENING-UPDATE` (`Phase 01` – `Phase 03`)**, matched 1:1 against [`notes/018-POST-BASELINE-20-FULL-FORENSIC-AUDIT-REPORT.md`](../018-POST-BASELINE-20-FULL-FORENSIC-AUDIT-REPORT.md).

Zero source files (`src/`, `functions/`, `server.ts`, `scripts/`, `manage/`) have been modified between Baseline 20 and Baseline 21. Every line number and code block in `notes/POST-AUDIT-018-HARDENING-UPDATE/` is locked directly against this snapshot.

---

## 2. Live Verification Gate Proof (Executed `2026-12-03T18:06–18:07`)

| Verification Check | Exact Command | Verified Live Result |
| :--- | :--- | :--- |
| **Page Registry Codegen** | `npm run pages:sync` | **PASS** — `[pages:sync] Generated registries for 3 entry + 2 trg pages.` |
| **Automated Test Suite** | `npm test` | **PASS** — **`70 / 70` tests passing** (`0` fail, `0` skipped) across **`14` test files** (`3513.35ms`) |
| **TypeScript Lint (App + Functions)** | `npm run lint` (`tsc --noEmit` + `tsc -p functions/tsconfig.json --noEmit`) | **PASS** — **`0` TypeScript errors** |
| **Production Vite Client Build** | `npm run build` | **PASS** — `1729` modules transformed in `604ms` |
| **Cloudflare Pages + Worker Build** | `npm run cf:build` | **PASS** — `vite build` (`647ms`) + `wrangler pages functions build` (`Compiled Worker successfully`) |
| **Standalone `/manage/` JS Syntax** | `node --check manage/app.js && node --check manage/zip.js` | **PASS** — Exit code `0` |

---

## 3. Baseline-to-Audit 018 Finding Lock (`6` Findings: `3` High, `2` Medium, `1` Low)

| ID | Severity | Locked Source File(s) & Exact Lines at Baseline 21 | Assigned Phase |
| :--- | :--- | :--- | :--- |
| **`AUDIT-01`** | **High** | `src/core/pageManifest.ts` (L238–328), `manage/app.js` (L104–138, L621–636) vs `manage/schema/page.manifest.schema.json` (L7, L25, L36, L42, L45, L51, L57–59, L64) | **Phase 01** (core) & **Phase 02** (`/manage/`) |
| **`AUDIT-02`** | **High** | `src/trgCore/trgRouting.ts` (L140 snapshot before L167–181 dynamic `INSTALLED_TRG_MANIFESTS` merge) | **Phase 01** |
| **`AUDIT-03`** | **High** | `manage/app.js` (L171–226, L486, L515, L552–557, L569–573, L635, L647, L686–713), `manage/index.html` (L102) | **Phase 02** |
| **`AUDIT-04`** | **Medium** | `src/core/apiEngine.ts` (L361–368), `src/core/db/sqlStateStore.ts` (L374–376), `functions/api/kvStateStore.ts` (L54–56), `functions/api/[[path]].ts` (L41, L43, L111–121, L158–169), `src/App.Config.ts` (L529–546) | **Phase 01** |
| **`AUDIT-05`** | **Medium** | `manage/schema/entry-page.props.schema.md` (L28, L43), `manage/schema/trg-page.props.schema.md` (L28), `manage/schema/db-page-configs.schema.md` (L3), `manage/schema/MANIFEST.md` (L11), `README.md` (L17, L23, L80, L93) | **Phase 03** |
| **`AUDIT-06`** | **Low** | `manage/docs/02-CREATE-ENTRY-PAGE-GUIDE.md` (L69–72), `manage/docs/03-CREATE-TRG-PAGE-GUIDE.md` (L79–82), `manage/docs/05-AI-AGENT-WORKFLOW-AND-CHECKLIST.md` (L22–24) | **Phase 03** |

---

## 4. Protected Invariants (Must Remain Unchanged Across Phases 01–03)
- **All UI layouts, visuals, and existing features** (`ChatsPage`, `InstagramEntryPage`, `WorkspacePage`, `SupportPage`, `WindowsLightPage`, `EntryPopup`, `TrgPopup`, `TopNav`) MUST remain untouched.
- **No Settings Modal:** Inline controls inside `WorkspacePage.tsx` remain unchanged.
- **Strict `/manage/` Isolation:** Zero imports from `manage/` inside `src/`, `server.ts`, or `functions/`; `manage/` stays excluded from `dist/`, `.wrangler/functions-dist/`, and exported `.zip` archives.
- **Explicit Demo Controls (`DEMO-01`–`DEMO-05`):** Remain clearly labeled with `(Demo)` tooltips and untouched.
- **Verification Gate After Every Phase:** `npm run pages:sync && npm test && npm run lint && npm run build && npm run cf:build && node --check manage/app.js && node --check manage/zip.js`.
