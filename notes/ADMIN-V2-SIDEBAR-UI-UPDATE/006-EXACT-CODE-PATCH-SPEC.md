# `006` — Exact Code Patch Specification (`ADMIN-V2-SIDEBAR-UI-UPDATE`)

- **Locked Baseline:** [`Baseline 40`](../BASELINE/40_POST_ADMIN_V2_UI_UX_UPDATE_BASELINE_FREEZE.md) (`2026-12-04`)
- **Preserved `scripts/adminApp.test.ts` Invariants:** Every phase MUST preserve:
  - `sidebarTsx.includes('id="page-search-input"')` (`scripts/adminApp.test.ts:76`)
  - `sidebarTsx.includes('overflow-x-hidden')` (`scripts/adminApp.test.ts:188`)
  - `sidebarTsx.includes('md:sticky')` (`scripts/adminApp.test.ts:189`)
  - `sidebarTsx.includes('min-w-0 flex-1')` (`scripts/adminApp.test.ts:190`)
  - `sidebarTsx.includes('min-w-0 truncate')` (`scripts/adminApp.test.ts:191`)
  - `!sidebarTsx.includes('(auto-synced)')` (`scripts/adminApp.test.ts:192`)

---

## Phase 01 Patch Spec (`admin/src/components/Sidebar.tsx` ONLY)

### 1. Imports & Total Pages Tracking (`Sidebar.tsx:1-58`)
- **BEFORE:**
  ```tsx
  import {
    Activity,
    Braces,
    Database,
    FileText,
    History,
    SlidersHorizontal,
  } from 'lucide-react';
  ```
- **AFTER:** Add `X` to `lucide-react` imports (`Activity, Braces, Database, FileText, History, SlidersHorizontal, X`) and compute `totalPages = (schema?.entryPageIds?.length ?? 0) + (schema?.trgPageIds?.length ?? 0)`.

### 2. Width, Button Horizontal Padding, Flush Filter, Clear Button & Clean Database Rows (`Sidebar.tsx:60-190`)
- **BEFORE (`Sidebar.tsx:60-65, 77`):**
  ```tsx
  const navBtnClass = (section: AdminSection) =>
    `flex w-full min-w-0 cursor-pointer items-center justify-between gap-2 overflow-hidden rounded-none border-l-2 px-2.5 py-1.5 text-left text-xs transition-colors ${
  ...
  className={`fixed top-11 bottom-0 left-0 z-30 flex w-60 shrink-0 flex-col gap-4 overflow-x-hidden overflow-y-auto border-r border-[var(--ui-border)] bg-[var(--ui-surface)] p-2.5 transition-transform md:sticky md:top-11 md:h-[calc(100vh-2.75rem)] md:translate-x-0 ${
  ```
- **AFTER (Phase 01):**
  ```tsx
  const navBtnClass = (section: AdminSection) =>
    `flex w-full min-w-0 cursor-pointer items-center justify-between gap-1.5 overflow-hidden rounded-none border-l-2 px-2 py-1.5 text-left text-xs transition-colors ${
  ...
  className={`fixed top-11 bottom-0 left-0 z-30 flex w-64 shrink-0 flex-col gap-4 overflow-x-hidden overflow-y-auto border-r border-[var(--ui-border)] bg-[var(--ui-surface)] p-2.5 transition-transform md:sticky md:top-11 md:h-[calc(100vh-2.75rem)] md:translate-x-0 ${
  ```
- **BEFORE (`Sidebar.tsx:107-127`):**
  ```tsx
  <div className="px-2.5 text-[10px] font-medium tracking-wider text-[var(--ui-text-muted)] uppercase">
    Pages
  </div>
  <div className="min-w-0 px-0.5">
    <Input
      id="page-search-input"
      type="search"
      compact
      value={searchQuery}
      onChange={(e) => setSearchQuery(e.target.value)}
      placeholder="Filter pages..."
      aria-label="Filter pages"
    />
  </div>
  ...
  {pageItems.length === 0 ? (
    <div className="px-2.5 py-1.5 text-xs text-[var(--ui-text-muted)]">
      No matching pages
    </div>
  ) : ...}
  ```
- **AFTER (Phase 01):**
  ```tsx
  <div className="flex items-center justify-between px-2 text-[10px] font-medium tracking-wider text-[var(--ui-text-muted)] uppercase">
    <span>Pages</span>
    <span className="font-mono font-normal">
      {searchQuery.trim() ? `${pageItems.length}/${totalPages}` : totalPages}
    </span>
  </div>
  <div className="relative min-w-0">
    <Input
      id="page-search-input"
      type="text"
      compact
      value={searchQuery}
      onChange={(e) => setSearchQuery(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && searchQuery) {
          e.stopPropagation();
          setSearchQuery('');
        }
      }}
      placeholder="Filter pages..."
      aria-label="Filter pages"
      className={searchQuery ? 'pr-7' : ''}
    />
    {searchQuery && (
      <button
        type="button"
        onClick={() => setSearchQuery('')}
        aria-label="Clear page filter"
        className="absolute top-1/2 right-1.5 -translate-y-1/2 cursor-pointer p-0.5 text-[var(--ui-text-muted)] hover:text-[var(--ui-text)]"
      >
        <X className="h-3 w-3" />
      </button>
    )}
  </div>
  ...
  {pageItems.length === 0 ? (
    <div className="px-2 py-1.5 text-xs text-[var(--ui-text-muted)]">
      {totalPages === 0 ? 'No pages loaded' : 'No matching pages'}
    </div>
  ) : ...}
  ```
- **AND (`Sidebar.tsx:82, 138, 153-189`):** Update `System` and `Database` section headers to `px-2`, page button inner span from `gap-2` -> `gap-1.5`, and remove `<Badge>DB</Badge>`, `<Badge>REV</Badge>`, `<Badge>JSON</Badge>` from the `Database` nav buttons so they match `System`'s clean icon+label style.

---

## Phase 02 Patch Spec (`Sidebar.tsx`, `TopBar.tsx`, `scripts/adminApp.test.ts`)

### 1. `admin/src/components/TopBar.tsx:33-41`
- **BEFORE:**
  ```tsx
  <Button
    variant="secondary"
    size="xs"
    onClick={onToggleMobileNav}
    aria-label="Toggle navigation"
    className="px-1.5 md:hidden"
  >
  ```
- **AFTER:** Pass `mobileOpen`? Note: `TopBarProps` ALREADY receives `dirty`, `previewOpen`, `theme`; pass optional or existing? Wait: check `App.tsx:384-405`! Does `TopBar` already receive `mobileNavOpen`? Look at `App.tsx:384-390`: `TopBarProps` does NOT currently receive `mobileNavOpen`! So Phase 02 can either add optional `mobileNavOpen?: boolean` in `TopBar.tsx` + pass `mobileNavOpen={mobileNavOpen}` in `App.tsx:389` (updating Phase 02 Scope Lock if needed — let's note cleanly right here!) OR wait: `App.tsx` passes props to `TopBar`! Good catch checking `TopBarProps` & `App.tsx` line 384 BEFORE writing Phase 02! Let's record `admin/src/App.tsx` (1-line prop `mobileNavOpen={mobileNavOpen}`) explicitly or keep `aria-controls="admin-sidebar"` in `TopBar.tsx` + `mobileNavOpen={mobileNavOpen}` in `App.tsx`! Let's document that exact 1-line `App.tsx` pass-through right here so there is zero ambiguity during Phase 02.

### 2. `admin/src/components/Sidebar.tsx:60-85`
- **AFTER (`SBA-02`, `SBA-03`):**
  - `navBtnClass`: `py-2 md:py-1.5` + `focus-visible:outline-1 focus-visible:outline-[var(--ui-accent)] focus-visible:-outline-offset-1`
  - Every nav `<button>`: add `aria-current={activeSection === <section> ? 'page' : undefined}`
  - `<aside>`: add `id="admin-sidebar"`, `pb-4`, and `mobileOpen ? 'translate-x-0 visible pointer-events-auto' : '-translate-x-full invisible pointer-events-none md:visible md:pointer-events-auto'`
  - Top of `<aside>`:
    ```tsx
    <div className="flex items-center justify-between border-b border-[var(--ui-border)] pb-2 md:hidden">
      <span className="text-[11px] font-medium tracking-wider text-[var(--ui-text-muted)] uppercase">
        Navigation
      </span>
      <button
        type="button"
        onClick={onCloseMobile}
        aria-label="Close navigation"
        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center border border-[var(--ui-border)] text-[var(--ui-text-muted)] hover:bg-[var(--ui-surface-subtle)] hover:text-[var(--ui-text)]"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
    ```

### 3. `scripts/adminApp.test.ts`
- Append unit assertions verifying `w-64`, `Clear page filter`, `No pages loaded`, `invisible`, `aria-current`, `focus-visible`, `Close navigation`, `aria-controls="admin-sidebar"`, and removal of redundant `DB`/`REV`/`JSON` sidebar badges.
