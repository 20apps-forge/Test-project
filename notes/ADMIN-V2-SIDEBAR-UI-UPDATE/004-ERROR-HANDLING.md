# `004` — Error Handling, Keyboard & Accessibility Guards (`ADMIN-V2-SIDEBAR-UI-UPDATE`)

- **Locked Baseline:** [`Baseline 40`](../BASELINE/40_POST_ADMIN_V2_UI_UX_UPDATE_BASELINE_FREEZE.md) (`2026-12-04`)

---

## 1. Existing Navigation Safeguards Verified at Baseline 40

| Surface | Active Safeguard | Source Proof |
| :--- | :--- | :--- |
| **URL `?section=` Sync (`App.tsx`)** | Unknown or uninstalled `?section=` values safely fall back to `'overview'` after schema load; `setInvalidJsonPaths([])` & `setAlert(null)` clear transient error states when switching sections in `Sidebar`. | `admin/src/App.tsx:54-67, 250-264, 412-417` |
| **Mobile Escape & Backdrop Close (`App.tsx` + `Sidebar.tsx`)** | Pressing `Escape` on keyboard (`document` listener) or clicking the mobile dimmed backdrop closes the mobile drawer cleanly (`setMobileNavOpen(false)`). | `admin/src/App.tsx:161-169`, `admin/src/components/Sidebar.tsx:69-74` |
| **Filter Empty State (`Sidebar.tsx`)** | Safe null fallback (`schema?.manifests \|\| {}`, `entryPageIds \|\| []`, `trgPageIds \|\| []`) and case-insensitive search filter prevent runtime throws when `schema` is `null`. | `admin/src/components/Sidebar.tsx:30-58` |

---

## 2. Planned Sidebar Safeguards (`ADMIN-V2-SIDEBAR-UI-UPDATE`)

| Phase | Planned Safeguard / Guard | Defect Resolved | Status |
| :---: | :--- | :--- | :---: |
| **Phase 01** | **Empty Schema vs Filter Empty-State Distinction + `Escape`/Clear Reset:** Differentiates `"No matching pages"` (active query) from `"No pages loaded"` (`totalPages === 0`), replaces unstyled native `type="search"` `x` with explicit themed Clear button + `Escape` clear handler (calling `e.stopPropagation()` only when clearing text so `Escape` doesn't accidentally toggle unrelated overlays). | `SBA-04` | **Live & Verified (`2026-12-04`)** |
| **Phase 02** | **Closed Mobile Drawer Focus Isolation (`invisible md:visible` + `pointer-events-none md:pointer-events-auto`):** Prevents Tab key / screen readers on `< md` from reaching 10 hidden off-screen elements (`asideTabbables`) when `mobileOpen === false`. | `SBA-02` | **Live & Verified (`2026-12-04`)** |
| **Phase 02** | **ARIA & Focus-Visible Guards:** Adds `aria-expanded={mobileOpen}` + `aria-controls="admin-sidebar"` to TopBar nav toggle, `aria-current="page"` + `focus-visible:outline-1` to Sidebar nav buttons, and an explicit in-drawer `Close navigation` button (`md:hidden`). | `SBA-02`, `SBA-03` | **Live & Verified (`2026-12-04`)** |
