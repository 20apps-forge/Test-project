# 001 — Forensic Audit & Scope Lock Report (`PRODUCTION-BUGFIX-UPDATE`)

**Audit Date:** `2026-12-04`  
**Authoritative Baseline:** [`../BASELINE/11_JSON_PAGE_MANAGER_VERIFIED_BASELINE_FREEZE.md`](../BASELINE/11_JSON_PAGE_MANAGER_VERIFIED_BASELINE_FREEZE.md)  
**Source Audit Reference:** [`../010-FULL-CODEBASE-FORENSIC-AUDIT-REPORT.md`](../010-FULL-CODEBASE-FORENSIC-AUDIT-REPORT.md)

---

## 1. Baseline & Audit Alignment
Every finding in `010-FULL-CODEBASE-FORENSIC-AUDIT-REPORT.md` (`10` code/backend bugs `BUG-01`–`BUG-10` and `5` demo-only simulated UI behaviors `DEMO-01`–`DEMO-05`) is verified against the `Baseline 11` source tree:
- **Critical (`2`):** `BUG-01` (`InstagramEntryPage` ignores `disableAutoPopup`), `BUG-02` (`SupportPage` `PAGE_ICON` crashes on new target routes).
- **High (`4`):** `BUG-03` (D1 `writeSnapshotWithD1Batch` missing stale `page_configs` cleanup), `BUG-04` (`App.tsx` unsafe `topNav` access + static `CHAT_LIST` URL validation), `BUG-05` (`apiClient.ts` omits `storageHealthy`), `BUG-06` (Edge multi-isolate cache staleness & non-atomic `nextId`).
- **Medium/Low (`4`):** `BUG-07` (`GET /api/*` unauthenticated when `API_AUTH_TOKEN` set), `BUG-08` (unbounded `rateLimitMap`), `BUG-09` (`src/pages/*` re-exporting legacy folders), `BUG-10` (local test/lint gate execution).
- **Demo-Only (`5`):** `DEMO-01` (Call buttons send text), `DEMO-02` (Composer media buttons append text tokens), `DEMO-03` (`TopNav` center tabs), `DEMO-04` (`WindowsLightPage` mockup), `DEMO-05` (`SupportPage` static topics).

---

## 2. Per-Phase Scope Lock Matrix

| Phase | Scope Lock (ONLY These Files May Be Created/Modified) | Out-of-Scope (Strictly Untouched) |
| :--- | :--- | :--- |
| **Phase 01** | `src/entryPages/InstagramEntryPage.tsx`, `src/trgpages/SupportPage.tsx`, `src/App.tsx`, `src/core/apiClient.ts`, `src/core/workspaceStore.test.ts` | `src/core/apiEngine.ts`, `src/core/db/*`, `server.ts`, `functions/`, `manage/` |
| **Phase 02** | `src/core/db/sqlStateStore.ts`, `src/core/db/sqlStateStore.test.ts`, `src/core/apiEngine.ts`, `functions/api/cloudflareApi.test.ts`, `server.test.ts` | `src/pages/**`, `src/entryPages/**`, `src/trgpages/**`, `manage/` |
| **Phase 03** | `src/pages/{entry,trg}/**`, `src/entryPages/**`, `src/trgpages/**`, `src/components/**`, `scripts/sync-pages.ts` | `server.ts`, `functions/`, `src/core/db/*`, `manage/` |
| **Phase 04** | `src/components/entryPages/ChatsPage/{sections/ChatArea.tsx,sections/ChatComposer.tsx,layout/TopNav.tsx}`, `src/entryPages/InstagramEntryPage.tsx`, `README.md`, `docs/**`, `project/**`, `notes/**` | `src/core/db/*`, `functions/`, `server.ts` |
