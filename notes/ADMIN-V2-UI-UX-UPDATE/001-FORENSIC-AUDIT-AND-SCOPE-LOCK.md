# `001` — Forensic Audit Summary & Strict UI/UX Scope Lock (`ADMIN-V2-UI-UX-UPDATE`)

- **Locked Pre-Update Baseline:** [`Baseline 39`](../BASELINE/39_POST_PRODUCTION_HARDENING_026_BASELINE_FREEZE.md) (`2026-12-04`)
- **Origin Audit Report:** [`027-ADMIN-V2-UI-UX-FORENSIC-AUDIT-REPORT.md`](../027-ADMIN-V2-UI-UX-FORENSIC-AUDIT-REPORT.md)
- **Strict Boundary Rule:** This entire track is **100% locked to Admin Panel UI/UX (`admin/src/**` + `scripts/adminApp.test.ts`)**. Zero modifications are allowed to `src/**`, `server.ts`, `functions/**`, `manage/**`, `admin/src/api.ts`, `admin/src/types.ts`, `admin/package.json`, or any API/database contract.

---

## 1. Exact Forensic Finding Registry (`UIUX-01`–`UIUX-07`)

| ID | Severity | Source Proof | Defect Summary | Target Phase |
| :--- | :---: | :--- | :--- | :---: |
| `UIUX-01` | **CRITICAL** | `admin/src/components/Sidebar.tsx:68, 92, 105, 112-122` | CSS Grid without `min-w-0` causes horizontal scrollbar in sidebar, clips `"Filter pages..."` input border, truncates `"Messenger Help & Support Center"` mid-word, and pushes `entry`/`trg` badges off-screen. | **Phase 01** |
| `UIUX-02` | **HIGH** | `admin/src/components/Sidebar.tsx:68`, `admin/src/App.tsx:340, 399-440` | Sidebar (`md:static`) and section header + `Reset Defaults` / `Save Changes` bar scroll off-screen on long forms. | **Phase 01** |
| `UIUX-03` | **HIGH** | `admin/src/App.tsx:364, 377` | `main` (`xl:max-w-[980px]` without `mx-auto`) pins left on wide monitors leaving ~30% dead right void when Live Preview is closed; `flex-wrap` risks unintended stacking on `md`–`lg`. | **Phase 01** |
| `UIUX-04` | **HIGH** | `admin/src/index.css:5-12`, `TopBar.tsx:44, 60`, `AuthGate.tsx:30`, `LivePreviewPane.tsx:100`, all component cards/buttons | Non-compliant font stack (`Inter`/`Roboto` instead of `Segoe UI` stack), mixed border radii (`rounded-full`/`xl`/`lg`/`md`), `shadow-sm`, harsh glowing `bg-blue-600`, and missing `color-scheme` causing glaring white OS scrollbars in dark mode. | **Phase 01** & **Phase 03** |
| `UIUX-05` | **HIGH** | `admin/src/App.tsx:310-335, 402`, `Sidebar.tsx:94`, `ConfigSection.tsx:229-248, 266-272` | Verbose intro subtitle noise, `(auto-synced)` clutter, raw camelCase labels (`activeEntryPageId`), 2-line wrapped dot-paths under every field, and an entire full-width card wasted on read-only `pageId`. | **Phase 01** & **Phase 02** |
| `UIUX-06` | **MEDIUM-HIGH** | `admin/src/components/ConfigSection.tsx:97-111, 137-191`, `admin/src/App.tsx:378-397` | Multi-sentence copy (`paragraph1`, `paragraph2`) clipped in single-line `<input>`, raw checkbox booleans, tiny raw JSON `triggerTargetMap`, and in-flow top alert banner hidden when scrolled down. | **Phase 01** (Toast) & **Phase 02** (Controls) |
| `UIUX-07` | **MEDIUM** | `TopBar.tsx:30-109`, `LiveDataSection.tsx:263-652`, `HistorySection.tsx:30-74`, `App.tsx:85`, all 10 components | Mobile TopBar crowding (`360px`–`420px`), missing empty states in Messages/Tasks tables, `activeSection` resets to `'overview'` on refresh instead of persisting via `?section=`, and 40+ copy-pasted primitive classes across 10 files instead of shared `admin/src/components/ui/`. | **Phase 01** & **Phase 03** |

---

## 2. Exact Phase-by-Phase Scope Locks

### Phase 01 Scope Lock — Global Flat Design System, Shared `ui/` Primitives & Responsive Shell Fix
- **Locked Findings:** `UIUX-01`, `UIUX-02`, `UIUX-03`, `UIUX-04` (tokens/shell), `UIUX-05` (header/sidebar noise), `UIUX-06` (fixed Toast), `UIUX-07` (TopBar mobile + `?section=` URL sync + shared `ui/`)
- **Allowed Files:**
  - `admin/src/index.css`
  - `admin/src/components/ui/index.ts` & `admin/src/components/ui/{Button,Input,Select,Textarea,Toggle,Card,Badge,Table,Toast}.tsx` *(new single-source shared primitives)*
  - `admin/src/App.tsx` *(layout shell, sticky section/action bar, `?section=` URL sync, fixed Toast, zero API/state contract changes)*
  - `admin/src/components/TopBar.tsx`
  - `admin/src/components/Sidebar.tsx`
  - `admin/src/components/AuthGate.tsx`
  - `admin/src/components/ConfirmBar.tsx`
- **Allowed Ledger Files:** `notes/ADMIN-V2-UI-UX-UPDATE/{003,004,005}-*.md`, `project/changelog/phase-and-update-logs.md`
- **STRICTLY UNCHANGED:** `admin/src/api.ts`, `admin/src/types.ts`, `admin/src/components/{ConfigSection,OverviewSection,LiveDataSection,HistorySection,JsonInspectorSection,LivePreviewPane}.tsx`, `src/**`, `server.ts`, `functions/**`, `manage/**`.

### Phase 02 Scope Lock — Noise-Free Smart Config Forms & Ergonomic Controls
- **Locked Findings:** `UIUX-05` (human labels, inline `pageId`, zero field dot-path clutter), `UIUX-06` (auto-textarea for long strings, flat `Toggle` for booleans, structured `triggerTargetMap` row editor)
- **Allowed Files:**
  - `admin/src/components/ConfigSection.tsx`
  - `admin/src/App.tsx` *(only to pass compact inline `pageId` tag to the sticky section header when editing a page)*
- **Allowed Ledger Files:** `notes/ADMIN-V2-UI-UX-UPDATE/{003,004,005}-*.md`, `project/changelog/phase-and-update-logs.md`
- **STRICTLY UNCHANGED:** `admin/src/api.ts`, `admin/src/types.ts`, `admin/src/components/{TopBar,Sidebar,AuthGate,ConfirmBar,OverviewSection,LiveDataSection,HistorySection,JsonInspectorSection,LivePreviewPane}.tsx`, `src/**`, `server.ts`, `functions/**`, `manage/**`.

### Phase 03 Scope Lock — Compact Data Views, Preview Polish, Test Guards & Playwright Browser Audit
- **Locked Findings:** `UIUX-04` (remaining flat unification), `UIUX-07` (table density, empty states, responsive LiveData/History/Preview polish)
- **Allowed Files:**
  - `admin/src/components/OverviewSection.tsx`
  - `admin/src/components/LiveDataSection.tsx`
  - `admin/src/components/HistorySection.tsx`
  - `admin/src/components/JsonInspectorSection.tsx`
  - `admin/src/components/LivePreviewPane.tsx`
  - `scripts/adminApp.test.ts` *(append Phase 01–03 UI/UX regression assertions while keeping every existing assertion passing)*
- **Allowed Ledger Files:** `notes/ADMIN-V2-UI-UX-UPDATE/{003,004,005}-*.md`, `project/changelog/phase-and-update-logs.md`
- **STRICTLY UNCHANGED:** `admin/src/api.ts`, `admin/src/types.ts`, `admin/src/components/{TopBar,Sidebar,ConfigSection,AuthGate,ConfirmBar}.tsx`, `src/**`, `server.ts`, `functions/**`, `manage/**`.

---

## 3. Preserved Functional & Test Invariants (Must NEVER Break)
All existing `scripts/adminApp.test.ts` contracts remain 100% preserved across all 3 phases:
- `admin/src/index.css`: `@import "tailwindcss";` and `@custom-variant dark`
- `admin/src/components/Sidebar.tsx`: `id="page-search-input"`
- `admin/src/App.tsx`: `data-theme`, `FORBIDDEN_PATH_KEYS`, `sanitizeConfigPatchForApi`, `invalidJsonPaths`, `disabled={saving || invalidJsonPaths.length > 0}`, `if (history !== null)`, `confirmRefreshOpen`, `'Discard & Refresh'`
- `admin/src/components/ConfigSection.tsx`: `useEffect`, `numDraft`, `basePath.length < 3`, `onJsonErrorChange`
- `admin/src/components/LiveDataSection.tsx`: `'Apply Profiles'`, `hasBlueDot`, `linkedChatId`, `msgBusy`, `taskBusy`, `chatsSyncKey`, `import { ConfirmBar } from './ConfirmBar'`, `pendingDeleteMsg`, `deletingMsgId`, `pendingDeleteTask`, `deletingTaskId`, `tasksSyncKey`
- `admin/src/components/LivePreviewPane.tsx`: `'1440px'`, `'390px'`, `resolveSafeHttpBaseUrl`, `isCrossOrigin`, `ADMIN_FRAME_ANCESTORS`, `public/_headers`
- `admin/src/components/OverviewSection.tsx`: `'Offline / Unknown'`
- `admin/src/components/JsonInspectorSection.tsx`: `draftConfig ? JSON.stringify(draftConfig, null, 2) : '{}'`
