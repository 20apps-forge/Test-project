# Baseline 26 — Post-`PRODUCTION-HARDENING-020-UPDATE` Full Verified Baseline Freeze

> **Status:** **ACTIVE AUTHORITATIVE CONTINUATION BASELINE**  
> **Freeze Timestamp:** `2026-12-04T01:17:00-08:00`  
> **Supersedes:** [`25_PRE_AUDIT_020_HARDENING_BASELINE_FREEZE.md`](./25_PRE_AUDIT_020_HARDENING_BASELINE_FREEZE.md)  
> **Completed Update Track:** [`notes/PRODUCTION-HARDENING-020-UPDATE/`](../PRODUCTION-HARDENING-020-UPDATE/README.md) (`4 / 4` Phases Completed — all `17 / 17` findings `AUDIT20-01`–`AUDIT20-17` resolved & verified)  
> **Source Forensic Report:** [`notes/020-POST-BASELINE-24-FULL-PRODUCTION-FORENSIC-AUDIT-REPORT.md`](../020-POST-BASELINE-24-FULL-PRODUCTION-FORENSIC-AUDIT-REPORT.md)

---

## 1. Purpose of Baseline 26
Baseline 26 freezes the exact, fully verified production-hardened repository state immediately following completion of all 4 Scope-Locked phases of **`PRODUCTION-HARDENING-020-UPDATE`**:
- **Phase 01 (`AUDIT20-01`, `02`, `03`, `04`, `05`, `07`, `08`, `14`):** Pre-auth per-IP brute-force limiter (`429 RATE_LIMITED`), fail-closed `syncFromPersistence(true, true)` (`503 STORAGE_WRITE_FAILED`) preventing stale overwrites on DB load outages, parameter-free leading `DELETE FROM <table>` statements in `writeSnapshotWithD1Batch()` (eliminating D1's `100`-param ceiling) + `500`-item message/task caps with rollback, `tsx` moved into production `dependencies`, same-origin CORS default when `API_AUTH_TOKEN` is set without `CORS_ALLOWED_ORIGIN`, missing `Content-Type` `415` enforcement via `express.raw({ type: () => true, limit: '100kb' })`, `linkedChatId` existence validation (`400 INVALID_LINKED_CHAT_ID`), and Express `Permissions-Policy` + `Cache-Control: no-store` on `413`/`500` responses.
- **Phase 02 (`AUDIT20-06`, `09`, `10`, `11`, `13`, `15`):** `preserveMobileView: true` on boot/`popstate` `SELECT_CHAT` so mobile users land on the inbox list (`mobileShowThread: false`) with unread indicators preserved, capture-phase `Escape` isolation across all 5 page-local popups + global `event.defaultPrevented` guard, per-chat `chatThreadSeqRef` + `sendingMessageRef`/`submittingRef` concurrency locks, prefix-aware `SupportPage` subject `maxLength` (`173` on Help & Troubleshooting) + `2000`-char details cap + exact server error display, clean `TopNav` `'Notifications'` label (`notificationsCount = 0` default, dynamic unread badge), and `InstagramEntryPage` compact `Filtered:` + `Show all` reset bar.
- **Phase 03 (`AUDIT20-12`, `16`):** Dynamic `buildTargetRegistry(INSTALLED_TRG_MANIFESTS)` in `src/trgCore/trgRouting.ts` so uninstalled built-in targets drop out of `TRG_PAGE_REGISTRY`/`TRG_PAGE_LIST` (preserving `mergeInstalledTargetManifests`), `PROTECTED_CORE_PAGE_IDS` (`workspace-control`) delete guard in `manage/app.js`, recursive `hasForbiddenKeyDeep()` + element-type validation on array configs in `src/core/pageManifest.ts` and `manage/app.js`, and deferred `1000ms` `URL.revokeObjectURL` in `exportCleanZip()`.
- **Phase 04 (`AUDIT20-17`):** Docs-only 100% parity sync across `docs/api/functions.md`, `docs/reference/configuration.md`, `docs/development/{testing,release-process}.md`, `docs/coverage-and-qa-report.md`, and `docs/architecture/codebase-structure.md` (`9` verified doc items aligned to live code).

---

## 2. Live Verification Proof (Executed `2026-12-04T01:15–01:17`)

| Verification Check | Exact Command | Verified Live Result |
| :--- | :--- | :--- |
| **`/manage/` JS Syntax Check** | `node --check manage/app.js && node --check manage/zip.js` | **PASS** — exit `0` |
| **Page Registry Sync** | `npm run pages:sync` | **PASS** — `Generated registries for 3 entry + 2 trg pages.` |
| **Unified Automated Test Suite** | `npm test` (`src/**/*.test.ts`, `server.test.ts`, `functions/**/*.test.ts`, `scripts/manageApp.test.ts`) | **PASS** — **`98 / 98` tests passing** (`0` fail, `0` skipped, `6463.05ms`) across **`16` test files** |
| **TypeScript Lint (App + Functions)** | `npm run lint` (`tsc --noEmit` + `tsc -p functions/tsconfig.json --noEmit`) | **PASS** — **`0` TypeScript errors** |
| **Production Client Build** | `npm run build` (`vite build`) | **PASS** — `986ms`, `22` files in `dist/`, `dist/manage` **absent** |
| **Cloudflare Pages Functions Build** | `npm run cf:build` (`vite build && wrangler pages functions build`) | **PASS** — `784ms`, Compiled Worker `389,129 B`, **`0` `node:` imports**, **`0` `react` imports** |
| **Production Dependency Audit** | `npm audit --omit=dev` | **PASS** — **`0` vulnerabilities** |
| **Strict `/manage/` Isolation** | Runtime import scan across `src/`, `server.ts`, `functions/` + `dist/manage` check | **PASS** — **`0` runtime imports**, excluded from `dist/` & `.wrangler/functions-dist/` |
| **Markdown Link Integrity** | Full workspace relative link audit (`250` pre-freeze / `251` post-freeze `.md` files) | **PASS** — **`0` broken relative links** |
| **Live Browser Verification** | `playwright-cli` against `http://localhost:3000` (desktop `1440x900` `/`, mobile `390x844` `/` inbox boot, `?view=support&trg=windows-light`, `?view=support&trg=support-help`) | **PASS** — `overflowX: 0`, mobile `sidebarVisible: true`, `hasInputMax173: true`, **`0` console errors**, **`0` console warnings** |
| **Pre-Freeze Repository Inventory** | Workspace walk (excluding `node_modules`, `dist`, `.wrangler`, `.git`, `.playwright-cli`, `.aistudio`) | **`431` tracked files (`4,179,184 B`)**, **`250` Markdown files** (`251` after freezing Baseline 26) |

---

## 3. Cryptographic Fingerprints of Core Hardened Files (SHA-256 `12`-hex Prefix)

| File Path | SHA-256 Prefix | Hardened Phase(s) |
| :--- | :--- | :---: |
| `package.json` | `e768a9c79d21` | Phase 01 (`AUDIT20-04`) |
| `server.ts` | `f28438e9f08b` | Phase 01 (`AUDIT20-07`, `14`) |
| `src/App.tsx` | `bb20fc02d4fd` | Phase 02 (`AUDIT20-06`, `09`, `10`, `11`, `15`) |
| `src/core/apiEngine.ts` | `c0d81623282e` | Phase 01 (`AUDIT20-01`, `02`, `03`, `05`, `07`, `08`) |
| `src/core/db/sqlStateStore.ts` | `79cc96130e00` | Phase 01 (`AUDIT20-03`) |
| `src/core/workspaceStore.ts` | `8486f6382ad0` | Phase 02 (`AUDIT20-06`, `11`) |
| `src/core/pageManifest.ts` | `1e90fd913d52` | Phase 03 (`AUDIT20-16`) |
| `src/trgCore/trgRouting.ts` | `167a5bfe1123` | Phase 03 (`AUDIT20-12`) |
| `src/pages/trg/SupportPage/Page.tsx` | `0bceea772626` | Phase 02 (`AUDIT20-10`, `11`) |
| `src/pages/entry/InstagramEntryPage/Page.tsx` | `c092b9479af7` | Phase 02 (`AUDIT20-15`) |
| `manage/app.js` | `8136cb5f5ba8` | Phase 03 (`AUDIT20-12`, `16`) |

---

## 4. Protected Invariants Frozen at Baseline 26
1. **No Settings Modal:** All operational, task, profile, token, and `App.Config` controls remain inline inside `src/pages/entry/WorkspacePage/Page.tsx`.
2. **Visual & Responsive Parity Preserved:** Existing 3-column `ChatsPage`, 2-column `InstagramEntryPage`, `WorkspacePage`, `SupportPage`, and `WindowsLightPage` designs remain intact with zero regressions across desktop (`1440x900`) and mobile (`390x844`).
3. **Strict `/manage/` Isolation:** Zero runtime imports from `manage/` inside `src/`, `server.ts`, or `functions/`; strictly excluded from `dist/`, `.wrangler/functions-dist/`, and clean `.zip` exports.
4. **Cloudflare Edge Purity:** Zero `node:` or `react` imports inside `.wrangler/functions-dist/index.js`.
5. **Zero Unresolved Audit Findings:** All `17 / 17` findings (`AUDIT20-01`–`AUDIT20-17`) from `notes/020-POST-BASELINE-24-FULL-PRODUCTION-FORENSIC-AUDIT-REPORT.md` are closed and verified, and `npm audit --omit=dev` reports `0` vulnerabilities.
