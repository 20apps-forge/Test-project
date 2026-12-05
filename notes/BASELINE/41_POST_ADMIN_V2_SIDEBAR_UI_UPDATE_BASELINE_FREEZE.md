# Baseline 41 — Post-`ADMIN-V2-SIDEBAR-UI-UPDATE` Verified Production Freeze (`2026-12-04`)

- **Baseline ID:** `Baseline 41`
- **Timestamp:** `2026-12-04T10:51:08-08:00`
- **Status:** **Active Verified Production Baseline Freeze**
- **Supersedes:** `Baseline 40` (`notes/BASELINE/40_POST_ADMIN_V2_UI_UX_UPDATE_BASELINE_FREEZE.md`)
- **Completed Track Frozen:** [`notes/ADMIN-V2-SIDEBAR-UI-UPDATE/`](../ADMIN-V2-SIDEBAR-UI-UPDATE/README.md) (`2 / 2` Phases Completed — all `SBA-01`–`SBA-05` desktop readability, flush filter alignment, clear/empty-state UX, mobile drawer accessibility, and touch target findings resolved and Playwright-verified)
- **Origin Audit Report:** [`notes/028-ADMIN-V2-SIDEBAR-UI-FORENSIC-AUDIT-REPORT.md`](../028-ADMIN-V2-SIDEBAR-UI-FORENSIC-AUDIT-REPORT.md)

---

## 1. Live Command Verification Snapshot at Freeze Time

Every verification gate below passed after the final Phase 02 edits prior to freezing `Baseline 41`:

| Command | Exit Status | Verified Live Result |
| :--- | :---: | :--- |
| `npm run pages:sync` | `0` (PASS) | `Generated registries for 2 entry + 2 trg pages.` (`facebook-messenger`, `instagram-direct`, `support-center`, `windows-light-page`) |
| `npm run lint` (`lint:app` + `lint:functions` + `lint:admin`) | `0` (PASS) | `0` TypeScript errors across root `src/`, `functions/`, and `admin/` |
| `npm test` | `0` (PASS) | **`114 / 114` tests PASS** (`0` fail, `0` skipped, including `ADMIN-V2-SIDEBAR-UI-UPDATE Phases 01-02 (SBA-01..05)` in `scripts/adminApp.test.ts`) |
| `npm run build` / `compile_applet` | `0` (PASS) | Public Vite app build -> `dist/` PASS |
| `npm run build:admin` | `0` (PASS) | Standalone React 19 + Tailwind CSS v4 Admin V2 build -> `admin/dist/` PASS |
| `npm run cf:build` | `0` (PASS) | Cloudflare Pages + Wrangler Worker compile PASS |
| `node --check manage/app.js manage/zip.js` | `0` (PASS) | Syntax clean (`0` errors) |
| `npm audit --omit=dev` (root) | `0` (PASS) | `found 0 vulnerabilities` |
| `npm --prefix admin audit --omit=dev` | `0` (PASS) | `found 0 vulnerabilities` |
| Playwright Chromium Desktop & Mobile QA | `0` (PASS) | Desktop (`1440x900` Light/Dark: `asideWidth: 256`, `searchW === navW === 235`, `Instagram Direct Mockup` & `DemoDesk Light Mockup` untruncated, `hasFocusVisible: true`); Mobile (`390x844` Light/Dark: closed `asideVisibility: "hidden"`, `visibleControlsInsideAside: 0`, `ariaExpanded: "false"`, `ariaControls: "admin-sidebar"`; open `hasCloseBtn: true`, `minNavBtnHeight: 32`, `docOverflow: 0`, `0` console/page errors) |

---

## 2. Verified State Across All Layers

| Layer / Area | Frozen Verified State at `Baseline 41` | Track / Reference |
| :--- | :--- | :--- |
| **Admin V2 Sidebar Desktop UI & Filter UX** | `w-64` (`256px`) rail + `px-2 gap-1.5` spacing eliminating page title truncation for `Instagram Direct Mockup` & `DemoDesk Light Mockup` (`SBA-01`); flush `235px` `#page-search-input` removing `px-0.5` offset (`SBA-05`); clean `type="text"` filter with themed inline `Clear page filter` (`X`) button + `Escape` reset, live `Pages` count (`4` / `2/4`), `'No pages loaded'` vs `'No matching pages'` copy, and removal of redundant `DB`/`REV`/`JSON` boxes (`SBA-04`). | `ADMIN-V2-SIDEBAR-UI-UPDATE` `Phase 01` |
| **Admin V2 Sidebar Mobile Drawer & Accessibility** | `<aside id="admin-sidebar">` isolated with `invisible pointer-events-none md:visible md:pointer-events-auto` when closed on `< md` (`SBA-02`); `aria-current="page"` + `focus-visible:outline-1` outlines on all nav buttons; `TopBar.tsx` + `App.tsx` wired with `mobileOpen`, `aria-expanded={mobileOpen}`, and `aria-controls="admin-sidebar"`; mobile `py-2 md:py-1.5` (`32px`) tap targets, `pb-4` scroll clearance, and `md:hidden` `Navigation` + `Close navigation` (`X`) drawer header (`SBA-03`). | `ADMIN-V2-SIDEBAR-UI-UPDATE` `Phase 02` |
| **Admin V2 Global Design, Forms & Data Views** | All `Baseline 40` (`ADMIN-V2-UI-UX-UPDATE` `3/3`) flat `--radius: 0rem` `"Segoe UI"` UI/UX updates, shared `ui/` primitives, `ConfigSection` ergonomic forms, `@container` `OverviewSection`, `autoWidth` inline `LiveDataSection` toolbars, and `TableEmptyRow` states preserved intact. | `Baseline 40` (Preserved) |
| **Edge Security, SQL (`db0`), Public App & `/manage/`** | All `Baseline 39` production-hardened invariants (`AUDIT26-01`–`AUDIT26-16`, `DOC26-01`–`DOC26-08`, `DEMO26-01`–`DEMO26-06`) preserved **100% untouched** (`admin/src/{api.ts,types.ts}`, `src/**`, `server.ts`, `functions/**`, `manage/**` unchanged). | `Baseline 39` / `Baseline 40` (Preserved) |

---

## 3. Freeze Contract

`Baseline 41` is now the active authoritative production baseline. Any future feature, bugfix, or UI update track must:
1. Lock its scope explicitly against `Baseline 41` inside `notes/` before modifying source code.
2. Preserve all verified security, persistence, Admin V2 UI/UX, Sidebar accessibility, `/manage/`, and read-only public app guarantees captured above.
3. Pass the full verification gate (`npm run pages:sync && npm run lint && npm test && npm run build && npm run build:admin && npm run cf:build && npm audit --omit=dev && npm --prefix admin audit --omit=dev`).
