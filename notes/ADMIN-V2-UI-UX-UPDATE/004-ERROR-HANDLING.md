# `004` — Error Handling & UX Feedback Registry (`ADMIN-V2-UI-UX-UPDATE`)

- **Locked Baseline:** [`Baseline 39`](../BASELINE/39_POST_PRODUCTION_HARDENING_026_BASELINE_FREEZE.md) (`2026-12-04`)

---

## 1. Currently Implemented & Verified Error Handling Guards (Live at Baseline 39)

| Layer | Active Error Handling & Safeguards | Source Proof |
| :--- | :--- | :--- |
| **Admin API Client (`admin/src/api.ts`)** | Structured `AdminApiError` (`[CODE] message`), `10s` `AbortController` timeout (`408 TIMEOUT`), `NETWORK_ERROR`, `resolveSafeHttpBaseUrl()` `http:`/`https:` scheme check, non-wiping `fetchConfigHistory()` (`null` sentinel on failure), and zero `VITE_*` token leakage. *(Locked untouched in this track.)* | `admin/src/api.ts:1-175` |
| **Admin State & Mutation Guards (`admin/src/App.tsx`)** | `FORBIDDEN_PATH_KEYS` prototype-pollution guard, `sanitizeConfigPatchForApi()` stripping read-only `schemaVersion` & `pageId`, `invalidJsonPaths` blocking **Save Changes** until syntax errors are fixed, `401` reconnect message, `ConfirmBar` for `Reset Defaults` and dirty `Refresh` (`Discard & Refresh` + `refreshing` busy lock). | `admin/src/App.tsx:45-68, 127-303, 417-464` |
| **Form & Live Data Guards** | `numDraft` buffered numeric editing with revert-on-blur, `jsonErr` + `aria-invalid` live JSON syntax check, `ConfirmBar` + `deletingMsgId`/`deletingTaskId` busy locks on message & task Delete, `msgBusy`/`taskBusy`/`profileBusy` submit locks, `chatsSyncKey`/`tasksSyncKey`/`syncNonce` draft pruning, and `LivePreviewPane` cross-origin framing guidance banner. | `admin/src/components/{ConfigSection,LiveDataSection,HistorySection,LivePreviewPane,ConfirmBar}.tsx` |

---

## 2. Planned UI/UX Error-Visibility & Safeguard Enhancements (`ADMIN-V2-UI-UX-UPDATE`)

| Phase | Planned UI/UX Safeguard | Problem Solved |
| :---: | :--- | :--- |
| **Phase 01** | **Fixed Bottom-Right `Toast` (`role="alert"`):** Always visible regardless of vertical scroll position, auto-dismisses `ok` after `4.5s`, persists `error` until dismissed, showing exact original API text. | **Live & Verified (`2026-12-04`)** |
| **Phase 01** | **Safe `?section=` URL Parsing:** Unknown or uninstalled `?section=` values cleanly fall back to `'overview'` after schema load without crashing. | **Live & Verified (`2026-12-04`)** |
| **Phase 02** | **Inline Field Error Message + Structured `triggerTargetMap` Guard:** Preserves `invalidJsonPaths` Save blocking in both structured Key->Target mode (rejecting empty, duplicate, and prototype keys cleanly) and Raw JSON mode, with inline field error text and clean section-switch toast reset. | **Live & Verified (`2026-12-04`)** |
| **Phase 03** | **Explicit Table Empty States & Container/Toolbar Guards:** Adds clear empty-state rows (`TableEmptyRow`) for `Chats`, `Messages` (`No messages in Chat #...`), `Admin Tasks` (`No admin tasks yet...`), and `Config History`, plus `@container` card wrapping & `autoWidth` inline toolbar layout so tables/controls never misalign or truncate. | **Live & Verified (`2026-12-04`)** |

