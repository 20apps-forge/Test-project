# `001` — Forensic Audit Index & Strict Scope Lock (`ADMIN-V2-SIDEBAR-UI-UPDATE`)

- **Locked Baseline:** [`Baseline 40`](../BASELINE/40_POST_ADMIN_V2_UI_UX_UPDATE_BASELINE_FREEZE.md) (`2026-12-04`)
- **Full Audit Evidence:** [`028-ADMIN-V2-SIDEBAR-UI-FORENSIC-AUDIT-REPORT.md`](../028-ADMIN-V2-SIDEBAR-UI-FORENSIC-AUDIT-REPORT.md)

---

## 1. Audit Findings Summary (`SBA-01` – `SBA-05`)

| ID | Severity | File & Lines | Verified Defect | Target Phase |
| :--- | :---: | :--- | :--- | :---: |
| **`SBA-01`** | Medium | `admin/src/components/Sidebar.tsx:77, 138-144` | `w-60` (`240px`) + `p-2.5` + `px-2.5` + `Badge` leaves only `123px–135px` for page labels, truncating `3/4` page titles (`Instagram Direct M...`, `Messenger Help & Su...`, `DemoDesk Light Moc...`). | **Phase 01** |
| **`SBA-02`** | High (A11y) | `admin/src/components/Sidebar.tsx:60-79, 85-188`, `TopBar.tsx:33-41` | Closed mobile drawer keeps `10` focusable elements in Tab order (`-translate-x-full` without `invisible md:visible` / `aria-hidden`), `TopBar` lacks `aria-expanded` + `aria-controls="admin-sidebar"`, nav buttons lack `aria-current="page"` and `focus-visible` outlines. | **Phase 02** |
| **`SBA-03`** | Medium (Mobile UX) | `admin/src/components/Sidebar.tsx:61, 75-81` | Mobile nav buttons are `28px` tall (`py-1.5`) and open mobile drawer lacks an internal `md:hidden` header + `X` close button. | **Phase 02** |
| **`SBA-04`** | Low/Medium | `admin/src/components/Sidebar.tsx:107-127, 165, 176, 187` | Redundant `DB`/`REV`/`JSON` badges clutter `DATABASE` rows; unstyled `type="search"` native `x` clashes with dark mode & lacks `Escape`-to-clear; `PAGES` omits count; `"No matching pages"` shows even before schema loads with empty search. | **Phase 01** |
| **`SBA-05`** | Low (Polish) | `admin/src/components/Sidebar.tsx:111-121` | Wrapper `px-0.5` makes `#page-search-input` `4px` narrower (`215px`) than nav rows (`219px`), misaligning left/right borders. | **Phase 01** |

---

## 2. Strict Per-Phase Scope Lock

### Phase 01 — Desktop Sidebar Readability, Visual Noise Cleanup & Search Ergonomics (`SBA-01`, `SBA-04`, `SBA-05`)
- **ALLOWED CODE FILES:**
  - `admin/src/components/Sidebar.tsx`
- **ALLOWED DOC FILES (Post-Verify):**
  - `notes/ADMIN-V2-SIDEBAR-UI-UPDATE/{003,004,005}-*.md`
  - `project/changelog/phase-and-update-logs.md`
- **STRICTLY UNCHANGED IN PHASE 01:**
  - `admin/src/components/TopBar.tsx`, `admin/src/App.tsx`, `admin/src/{api.ts,types.ts,index.css}`, `admin/src/components/ui/**`, `ConfigSection.tsx`, `OverviewSection.tsx`, `LiveDataSection.tsx`, `HistorySection.tsx`, `JsonInspectorSection.tsx`, `LivePreviewPane.tsx`, `AuthGate.tsx`, `ConfirmBar.tsx`, `scripts/adminApp.test.ts`, `src/**`, `server.ts`, `functions/**`, `manage/**`.

### Phase 02 — Mobile Drawer Accessibility, Touch Targets, Drawer Header & Test Guards (`SBA-02`, `SBA-03`)
- **ALLOWED CODE FILES:**
  - `admin/src/components/Sidebar.tsx`
  - `admin/src/components/TopBar.tsx` *(limited strictly to optional `mobileOpen` prop + `aria-expanded={Boolean(mobileOpen)}` & `aria-controls="admin-sidebar"` on the mobile nav toggle `<Button>`)*
  - `admin/src/App.tsx` *(limited strictly to passing `mobileOpen={mobileNavOpen}` into `<TopBar />`)*
  - `scripts/adminApp.test.ts` *(append `ADMIN-V2-SIDEBAR-UI-UPDATE` assertions)*
- **ALLOWED DOC FILES (Post-Verify):**
  - `notes/ADMIN-V2-SIDEBAR-UI-UPDATE/{003,004,005}-*.md`
  - `notes/MANIFEST.md`
  - `project/changelog/phase-and-update-logs.md`
- **STRICTLY UNCHANGED IN PHASE 02:**
  - `admin/src/{api.ts,types.ts,index.css}`, `admin/src/components/ui/**`, `ConfigSection.tsx`, `OverviewSection.tsx`, `LiveDataSection.tsx`, `HistorySection.tsx`, `JsonInspectorSection.tsx`, `LivePreviewPane.tsx`, `AuthGate.tsx`, `ConfirmBar.tsx`, `src/**`, `server.ts`, `functions/**`, `manage/**`.
