# `002` — 2-Phase A–Z Implementation Roadmap (`ADMIN-V2-SIDEBAR-UI-UPDATE`)

- **Locked Baseline:** [`Baseline 40`](../BASELINE/40_POST_ADMIN_V2_UI_UX_UPDATE_BASELINE_FREEZE.md) (`2026-12-04`)
- **Design Rules Preserved:** `"Segoe UI"` stack, `--radius: 0rem`, zero box-shadow, zero `rounded-full`, existing single subtle border & steel-blue accent tokens, Light & Dark dual themes, zero unrelated changes outside Sidebar Scope Lock.

---

## Step-by-Step Roadmap

### Phase 01 — Desktop Sidebar Readability, Visual Noise Cleanup & Search Ergonomics (`SBA-01`, `SBA-04`, `SBA-05`)
1. **Widen & tighten inner horizontal budget (`SBA-01`):**
   - Change `<aside>` width from `w-60` (`240px`) -> `w-64` (`256px`) and button padding `px-2.5 gap-2` -> `px-2 gap-1.5` (with section label padding `px-2` to align cleanly). This expands available page title width from `123px–135px` to `~156px–164px` so `Instagram Direct Mockup` and `DemoDesk Light Mockup` display untruncated while keeping `<main>` spacious on Desktop and Live Split Preview.
2. **Flush search input & theme-consistent clear UX (`SBA-04`, `SBA-05`):**
   - Remove `px-0.5` wrapper around `#page-search-input` so input borders sit 100% flush with nav rows.
   - Change `type="search"` -> `type="text"` with a crisp inline `<X>` clear button (`aria-label="Clear page filter"`) shown when `searchQuery.trim().length > 0`, plus `onKeyDown` clearing on `Escape`.
   - Show subtle live count beside `Pages` (`Pages (4)` or `2 / 4` when filtering), distinguish `"No matching pages"` (when filtering) vs `"No pages loaded"` (when empty schema), and remove redundant `DB`, `REV`, `JSON` badges from `Database` nav buttons (`Live Data`, `Config History`, `JSON Inspector` already have semantic icons).
3. **Verification Gate:**
   - Preserve every existing assertion in `scripts/adminApp.test.ts` (`overflow-x-hidden`, `md:sticky`, `min-w-0 flex-1`, `min-w-0 truncate`, `id="page-search-input"`, `'No matching pages'`).
   - Run `npm run lint`, `npm test`, `npm run build:admin`, `npm run cf:build`, and inspect Desktop Light/Dark in Playwright (`asideOverflowX: 0`, `Instagram Direct Mockup` & `DemoDesk Light Mockup` untruncated).

### Phase 02 — Mobile Drawer Accessibility, Touch Targets, Drawer Header & Test Guards (`SBA-02`, `SBA-03`)
1. **Fix closed mobile drawer focus-trap & ARIA attributes (`SBA-02`):**
   - Add `id="admin-sidebar"` to `<aside>` and toggle `invisible md:visible` + `pointer-events-none md:pointer-events-auto` when `!mobileOpen` (keeping `translate-x-0` vs `-translate-x-full` transition intact and removing off-screen elements from Tab/AT reachability on mobile when closed).
   - Add `aria-current={activeSection === section ? 'page' : undefined}` and crisp keyboard focus outline `focus-visible:outline-1 focus-visible:outline-[var(--ui-accent)] focus-visible:-outline-offset-1` to `navBtnClass()`.
   - Add `aria-expanded={mobileOpen}` and `aria-controls="admin-sidebar"` on the `Toggle navigation` button in `admin/src/components/TopBar.tsx`.
2. **Mobile tap comfort & in-drawer Close header (`SBA-03`):**
   - Upgrade nav button vertical padding to `py-2 md:py-1.5` (`~32px–34px` touch target on mobile, compact `28px` on desktop) and add `pb-4` bottom scroll breathing room on `<aside>`.
   - Add a compact `md:hidden` header strip at the top of `<aside>` (`Navigation` label + `Button` with `<X>` icon calling `onCloseMobile`, `aria-label="Close navigation"`).
3. **Regression Tests & Final Playwright Browser Verification:**
   - Add `ADMIN-V2-SIDEBAR-UI-UPDATE Phases 01-02 (SBA-01..05)` tests in `scripts/adminApp.test.ts`.
   - Run full verification gate (`npm run pages:sync`, `npm run lint`, `npm test`, `npm run build`, `npm run build:admin`, `npm run cf:build`) + Playwright Chromium Desktop (`1440x900` Light/Dark, Live Split Preview, keyboard Tab focus) & Mobile (`390x844` Drawer Closed `tabbables` unreachable + Drawer Open close button & tap heights).
