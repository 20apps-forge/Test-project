# `005` — Actual Implementation Status Tracker (`PRODUCTION-HARDENING-020-UPDATE`)

- **Baseline Anchor:** `Baseline 25` (`notes/BASELINE/25_PRE_AUDIT_020_HARDENING_BASELINE_FREEZE.md`)
- **Last Verified Update:** Post-Phase 04 (`4 / 4` phases completed — all `17 / 17` findings resolved)

---

## 1. Currently Working Real Features (Verified Live)

| # | Feature | Status | Proof / Primary Entry Point |
| :-: | :--- | :---: | :--- |
| 1 | Shared Web Standard API Engine (Express + Cloudflare Pages Functions) | **WORKING & HARDENED (P01)** | `src/core/apiEngine.ts`, `server.ts`, `functions/api/[[path]].ts` |
| 2 | Multi-DB Persistence (`node:sqlite`, `pg`, Neon HTTP, Cloudflare D1, KV, memory) | **WORKING & D1 100-PARAM SAFE (P01)** | `src/core/db/sqlStateStore.ts`, `nodeDbAdapter.ts`, `functions/api/edgeDbAdapter.ts` |
| 3 | API Auth Token (`API_AUTH_TOKEN` + `REQUIRE_AUTH_FOR_READS`), Brute-Force Limiter & Safe CORS | **WORKING & HARDENED (P01)** | `src/core/apiEngine.ts`, `server.ts` |
| 4 | Live Config Hydration & Validation (`GET/PATCH /api/config`) | **WORKING** | `src/App.Config.ts`, `src/core/pageManifest.ts` |
| 5 | Real Messaging, Read Receipts & Mute Persistence (500-msg cap/chat, sequence & double-send guarded) | **WORKING & HARDENED (P01–P02)** | `src/App.tsx`, `src/core/apiClient.ts`, `src/core/apiEngine.ts` |
| 6 | Full Workspace Tasks CRUD (500-task cap + `linkedChatId` existence check) | **WORKING & HARDENED (P01)** | `src/pages/entry/WorkspacePage/Page.tsx`, `src/core/apiEngine.ts` |
| 7 | Support Center Ticket Submission (prefix-aware `maxLength`, double-submit lock & exact server error) | **WORKING & HARDENED (P02)** | `src/pages/trg/SupportPage/Page.tsx`, `src/core/workspaceStore.ts` |
| 8 | DemoDesk (`windowsLight`) Target Page + Allow/Deny Task Logging + Isolated Escape | **WORKING & HARDENED (P02)** | `src/pages/trg/windowsLight/Page.tsx`, `trgPopup.tsx` |
| 9 | Hybrid USA Girls Profile Engine (`default` / `auto` / `builtin` + `randomuser.me`) | **WORKING** | `src/data/profileGenerator.ts`, `src/core/apiEngine.ts` |
| 10 | Multi-Provider Entry Switching (`ChatsPage` ↔ `InstagramEntryPage` with `Filtered:` indicator & reset) | **WORKING & HARDENED (P02)** | `src/runner/entryRouting.tsx`, `src/pages/entry/*` |
| 11 | URL Routing Overrides, Mobile-Safe Boot Hydration & Browser History Sync (`replaceState` + `popstate`) | **WORKING & HARDENED (P02)** | `src/App.tsx`, `src/core/workspaceStore.ts` |
| 12 | Sidebar Search/Filters, TopNav Accurate `Notifications` Label & In-Chat Search | **WORKING & HARDENED (P02)** | `TopNav.tsx`, `ChatSidebar.tsx`, `ChatArea.tsx` |
| 13 | Workspace Runtime Config Editor & Session Auth Token Manager | **WORKING** | `src/pages/entry/WorkspacePage/Page.tsx` |
| 14 | Auto-Target Routing & Capture-Phase Escape-Isolated Entry/Target Popups | **WORKING & HARDENED (P02)** | `src/App.tsx`, `src/components/{entryPages,trgpages}/*/entryPopup.tsx` & `trgPopup.tsx` |
| 15 | JSON-Manifest Page Package Sync, Dynamic Target Registry & Array Config Validation (`npm run pages:sync`) | **WORKING & HARDENED (P03)** | `scripts/sync-pages.ts`, `src/trgCore/trgRouting.ts`, `src/core/pageManifest.ts` |
| 16 | Dev-Only `/manage/` Browser Page Manager & Clean ZIP Export (Core `workspace-control` Guard, Array Prototype Guard & Deferred Blob Revoke) | **WORKING & HARDENED (P03)** | `manage/app.js`, `manage/zip.js`, `vite.config.ts` |
| 17 | Health Endpoint With Live DB `ping()` (`GET/HEAD /api/health`) | **WORKING** | `src/core/apiEngine.ts` |
| 18 | Dual TypeScript Lint, Prod `tsx` Runtime & 98-Test Automated Suite | **WORKING (P01–P03)** | `package.json`, `16` test files (`98 / 98` passing) |

---

## 2. Demo-Only / Simulated Controls (Intentionally Preserved & Honestly Labeled)

| ID | Control | Current Status |
| :--- | :--- | :--- |
| `DEMO-01` | `TopNav` decorative tabs (`Video`, `Friends`, `Marketplace`, `Gaming`) | **DEMO-ONLY (Labeled)** — Visual highlight tabs only |
| `DEMO-02` | Voice & Video Call buttons (`ChatsPage` + `InstagramEntryPage`) | **DEMO-ONLY (Labeled)** — Logs simulated call message into API |
| `DEMO-03` | Composer Voice/Photo/Sticker/GIF/Emoji buttons | **DEMO-ONLY (Labeled)** — Inserts placeholder text into draft/thread |
| `DEMO-04` | `windowsLight` DemoDesk mockup page | **DEMO-ONLY (Labeled)** — Mockup UI; Allow/Deny creates real Workspace tasks |
| `DEMO-05` | `SupportPage` static topic overview cards | **DEMO-ONLY (Labeled)** — Informational cards above live ticket form |
| `DEMO-06` | `ChatInfoPanel` `Customize chat` static accent label | **DEMO-ONLY (Labeled)** — Static `Classic Blue` label + Workspace shortcut |

---

## 3. Hardening Progress (`PRODUCTION-HARDENING-020-UPDATE` — `17 / 17` Resolved — COMPLETE)

| Phase | Findings | Status | Added After Completion |
| :---: | :--- | :---: | :--- |
| **Phase 01** | `AUDIT20-01`, `02`, `03`, `04`, `05`, `07`, `08`, `14` | **COMPLETED** | Auth brute-force 429 limiter, fail-closed pre-mutation sync, atomic D1 parameter-free deletes + 500-item caps, runtime `tsx` dependency, same-origin CORS default with auth token, strict `415` on missing `Content-Type`, `linkedChatId` existence check, Express `Permissions-Policy` & error-handler headers (`92/92` tests). |
| **Phase 02** | `AUDIT20-06`, `09`, `10`, `11`, `13`, `15` | **COMPLETED** | `preserveMobileView` boot/popstate inbox protection, capture-phase `Escape` isolation across all 5 page-local popups + global `defaultPrevented` guard, `chatThreadSeqRef` & `sendingMessageRef`/`submittingRef` concurrency locks, prefix-aware `SupportPage` `maxLength` & exact server error reporting, clean `TopNav` `'Notifications'` label, `InstagramEntryPage` `Filtered:` + `Show all` reset bar (`93/93` tests + Playwright verified). |
| **Phase 03** | `AUDIT20-12`, `16` | **COMPLETED** | Dynamic `buildTargetRegistry(INSTALLED_TRG_MANIFESTS)` excluding uninstalled built-in target routes, `PROTECTED_CORE_PAGE_IDS` (`workspace-control`) delete guard in `confirmDeletePage` & `doDeletePage`, deep prototype-key & element-type array config hardening in `pageManifest.ts` & `manage/app.js`, deferred `URL.revokeObjectURL` (`1000ms`) on ZIP export (`98/98` tests + `0` `/manage/` leaks). |
| **Phase 04** | `AUDIT20-17` (9 `docs/` parity items) | **COMPLETED** | Synced `docs/api/functions.md`, `docs/reference/configuration.md`, `docs/development/{testing,release-process}.md`, `docs/coverage-and-qa-report.md`, and `docs/architecture/codebase-structure.md` to 100% live code parity (`0` broken links, `98/98` tests, `0` prod audit CVEs, zero source edits). |
