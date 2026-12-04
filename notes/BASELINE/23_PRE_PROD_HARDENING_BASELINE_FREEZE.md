# Baseline 23 — Pre-`PRODUCTION-HARDENING-019-UPDATE` Baseline Freeze

> **Status:** **ACTIVE AUTHORITATIVE CONTINUATION BASELINE (PRE-UPDATE FREEZE)**  
> **Freeze Timestamp:** `2026-12-03T18:40:00-08:00`  
> **Supersedes:** [`22_POST_AUDIT_018_HARDENING_VERIFIED_BASELINE_FREEZE.md`](./22_POST_AUDIT_018_HARDENING_VERIFIED_BASELINE_FREEZE.md)  
> **Locked Source Audit:** [`notes/019-FULL-PROJECT-PRODUCTION-FORENSIC-AUDIT-REPORT.md`](../019-FULL-PROJECT-PRODUCTION-FORENSIC-AUDIT-REPORT.md) (`14` verified findings: `PROD-01`–`PROD-14` + `DEMO-06`)  
> **Locked Update Track:** [`notes/PRODUCTION-HARDENING-019-UPDATE/`](../PRODUCTION-HARDENING-019-UPDATE/README.md) (`0 / 4` Phases Completed — Ready for Phase 01 Approval)

---

## 1. Purpose of Baseline 23
Baseline 23 freezes the exact, live-verified repository state prior to starting **`PRODUCTION-HARDENING-019-UPDATE`** (`Phase 01`–`Phase 04`). Every finding (`PROD-01`–`PROD-14` + `DEMO-06`) in `notes/019-FULL-PROJECT-PRODUCTION-FORENSIC-AUDIT-REPORT.md` has been matched 1:1 against the live source files fingerprinted below so all 4 Scope-Locked phases execute cleanly with zero regressions and zero unintended UI/architecture drift.

---

## 2. Live Verification Proof (Executed `2026-12-03T18:39–18:40`)

| Verification Check | Exact Command | Verified Live Result |
| :--- | :--- | :--- |
| **Page Registry Sync + Core Tests** | `npm test` (`pretest` runs `npm run pages:sync`) | **PASS** — **`73 / 73` tests passing** (`0` fail, `0` skipped, `4315.73ms`) across `14` test files |
| **Standalone `/manage/` Sandbox Suite** | `npx tsx --test scripts/manageApp.test.ts` | **PASS** — **`7 / 7` tests passing** (`0` fail, `0` skipped, `284.89ms`) |
| **TypeScript Lint (App + Functions)** | `npm run lint` (`tsc --noEmit` + `tsc -p functions/tsconfig.json --noEmit`) | **PASS** — **`0` TypeScript errors** |
| **Code Changes Since Baseline 22** | Live SHA-256 fingerprint match | **ZERO** source code edits (only `019` audit report added in `notes/`) |

---

## 3. Cryptographic Fingerprints of Scope-Locked Target Files (SHA-256 `16`-hex Prefix)

| File Path | SHA-256 Prefix | Mapped Audit Findings | Target Phase |
| :--- | :--- | :--- | :---: |
| `src/core/apiEngine.ts` | `03b4c4fca032f666` | `PROD-02`, `PROD-04`, `PROD-05` | Phase 01 & Phase 02 |
| `src/core/db/sqlStateStore.ts` | `2e2525502137d6e9` | `PROD-03`, `PROD-06` | Phase 01 |
| `src/core/db/nodeDbAdapter.ts` | `3da70664d610b34b` | `PROD-06` | Phase 01 |
| `functions/api/edgeDbAdapter.ts` | `6de663c5d7535c31` | `PROD-06` | Phase 01 |
| `src/App.Config.ts` | `a602b0ddf8a05e6f` | `PROD-08` | Phase 01 |
| `server.ts` | `fc73a1b00311b223` | `PROD-04`, `PROD-05`, `PROD-09` | Phase 02 |
| `functions/api/[[path]].ts` | `914cde07be1e991c` | `PROD-05` | Phase 02 |
| `public/_headers` | `151e093310784098` | `PROD-10` | Phase 02 |
| `manage/zip.js` | `ec612020cd45d7c8` | `PROD-10` | Phase 02 |
| `src/App.tsx` | `fcf1249abfda693d` | `PROD-01`, `PROD-07` | Phase 03 |
| `src/pages/entry/WorkspacePage/Page.tsx` | `b9ee1c936e65aaba` | `PROD-07` | Phase 03 |
| `src/pages/trg/windowsLight/Page.tsx` | `dccd736594ead485` | `PROD-07` | Phase 03 |
| `src/core/apiClient.ts` | `3b32afedfa6664e0` | `PROD-14` | Phase 03 |
| `src/components/entryPages/ChatsPage/sections/ChatInfoPanel.tsx` | `9cbaf9cd8ea8882c` | `PROD-14`, `DEMO-06` | Phase 03 |
| `package.json` | `3106b66579b8fb09` | `PROD-13` | Phase 04 |
| `notes/019-FULL-PROJECT-PRODUCTION-FORENSIC-AUDIT-REPORT.md` | `0c93fae284929760` | Authoritative forensic proof source | Frozen |

---

## 4. Protected Invariants Frozen at Baseline 23
- **No Settings Modal:** All runtime/config/profile/task controls stay inline inside `src/pages/entry/WorkspacePage/Page.tsx`.
- **Zero Visual Redesign:** Existing Messenger 3-column layout (`ChatsPage`), Instagram 2-column layout (`InstagramEntryPage`), `WorkspacePage`, `SupportPage`, and `WindowsLightPage` designs remain strictly preserved.
- **Strict `/manage/` Isolation:** Zero runtime imports from `manage/` inside `src/`, `server.ts`, or `functions/`; excluded from `dist/`, `.wrangler/functions-dist/`, and clean `.zip` exports.
- **Edge Worker Purity:** Zero `node:` or `react` imports inside `.wrangler/functions-dist/index.js`.
- **Zero Breaking API Contract Changes:** All 15 HTTP/Edge endpoints maintain backwards-compatible response shapes.
