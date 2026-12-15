# `ADMIN-V2-SIDEBAR-GROUP-DROPDOWN-UPDATE` — UI Scope Lock & Architecture Plan

- **Locked From:** [`Baseline 56`](../BASELINE/56_POST_CLOUDFLARE_D1_HEALTH_AND_MEMORY_BASELINE_FREEZE.md)
- **Date:** `2026-12-15`
- **Track Objective:** Upgrade the standalone Admin Control Center V2 sidebar (`admin/src/components/Sidebar.tsx`) so all pages and sections are cleanly separated into domain-related groups with compact collapsible dropdown submenus opened by clicking each main group nav button.

---

## 1. Strict UI Scope Lock (Allowed & Forbidden Surfaces)

### Allowed File Changes
1. **`/admin/src/components/Sidebar.tsx`** — Refactor flat page/section rendering into strictly domain-grouped collapsible dropdown navs (`System`, `Entry Pages`, `Target Pages`, `Database`) with clean, compact styling, tree indentation, ARIA `aria-expanded` / `aria-controls` support, active-group highlight, and search auto-expansion.
2. **`/admin/dist/*`** — Rebuilt Admin V2 bundle (`npm run build:admin`) for `/admin/` dev serving.
3. **`/scripts/adminApp.test.ts`** — Add regression assertions covering groupwise page separation, dropdown submenu toggle behavior, ARIA attributes, search auto-expand, and zero-pill compactness.
4. **Governance & Persistent Memory Sync:** `/notes/003-PHASE-COMPLETION-LOG.md`, `/notes/004-ERROR-HANDLING.md`, `/notes/005-ACTUAL-IMPLEMENTATION-STATUS.md`, `/notes/MANIFEST.md`, `/project/changelog/phase-and-update-logs.md`, `/MEMORY.md`.

### Strictly Out-of-Scope (Zero Edits Permitted)
- **Zero edits** to `/src/**`, `/functions/**`, `/server.ts`, `/manage/**`, `/scripts/sync-pages.ts`, `/scripts/cf-*.ts`, or other `/admin/src/**` modules outside `Sidebar.tsx`.

---

## 2. Domain-Exact Professional Grouping Specification

| Main Group Nav | Related Submenu Items | Grouping Criteria |
| :--- | :--- | :--- |
| **System** (`system`) | `Overview & DB Health` (`overview`), `Global App Config` (`global`) | Runtime health telemetry and global site/routing/popup/profile configuration |
| **Entry Pages** (`entry`) | `ChatsPage` (`facebook-messenger`), `InstagramEntryPage` (`instagram-direct`), plus any future `group === 'entry'` manifest | Strictly entry-point messaging mockup pages from `schema.entryPageIds` |
| **Target Pages** (`trg`) | `SupportPage` (`support-center`), `windowsLight` (`windows-light-page`), plus any future `group === 'trg'` manifest | Strictly destination target pages from `schema.trgPageIds` |
| **Database** (`database`) | `Live Data` (`live-data`), `Config History` (`history`), `JSON Inspector` (`json-inspector`) | Persisted data CRUD, revision snapshots/rollback, and raw JSON inspection |

### Interaction & Compactness Rules
- Clicking any main group name nav button toggles its dropdown submenu open/closed (`aria-expanded`, `aria-controls`).
- On initial load, only the group containing `activeSection` starts expanded; all other groups remain cleanly collapsed so the sidebar stays compact and uncluttered.
- Navigating to a section externally (or via `?section=` URL reload) automatically expands the group containing `activeSection`.
- Typing in `#page-search-input` (`Filter pages...`) filters page groups by `folderName`, `pageId`, `meta.title`, `meta.description`, or `group` and automatically reveals matching page groups without needing manual clicks.
- Clicking a group header when collapsed does NOT change the active view—only toggles the dropdown submenu; clicking a submenu page/item opens that page/view.
