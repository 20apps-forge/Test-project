# 004 — Error Handling & Resilience Registry (`PRODUCTION-BUGFIX-UPDATE`)

**Baseline Anchor:** `Baseline 11` + `010-FULL-CODEBASE-FORENSIC-AUDIT-REPORT.md`

---

## 1. Existing Verified Guards (Active)
- `503 STORAGE_WRITE_FAILED` rollback on all mutating routes (`src/core/apiEngine.ts`)
- `413 PAYLOAD_TOO_LARGE`, `415 UNSUPPORTED_MEDIA_TYPE`, `401 UNAUTHORIZED` (mutating), `429 RATE_LIMITED`, `400 INVALID_APP_CONFIG`
- React `<ErrorBoundary>`, 3-stage `Avatar` fallback, `AbortController` timeouts, and `/manage/` path-traversal `403`.

## 2. New Guards Planned (`Phase 01` – `Phase 02`)
| Guard ID | Phase | Target | Failure Scenario | Planned Guard |
| :--- | :---: | :--- | :--- | :--- |
| **`ERR-PBF-01`** | Phase 01 | `SupportPage.tsx` | Unknown `targetRouteMeta.id` icon lookup | Fallback `PAGE_ICON[targetRouteMeta.id] ?? LifeBuoy` |
| **`ERR-PBF-02`** | Phase 01 | `App.tsx` | Removed `facebook-messenger` page config | Optional chaining `appConfig.pages?.[ENTRY_PAGE_IDS.chats]?.topNav` |
| **`ERR-PBF-03`** | Phase 01 | `apiClient.ts` | `/api/health` returns `storageHealthy: false` | Surface `storageHealthy` in `ApiHealthInfo` & `formatRuntimeDisplay()` |
| **`ERR-PBF-04`** | Phase 02 | `sqlStateStore.ts` | Removed page lingers in D1 `page_configs` | Reconcile `DELETE FROM page_configs WHERE page_id NOT IN (...)` in `writeSnapshotWithD1Batch()` |
| **`ERR-PBF-05`** | Phase 02 | `apiEngine.ts` | Unbounded `rateLimitMap` in long-lived Node | Prune expired window entries periodically |
