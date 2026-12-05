# `028` — Admin V2 Sidebar UI Forensic Audit Report (Locked to `Baseline 40`)

- **Audit Date:** `2026-12-04T09:32:18-08:00`
- **Locked Baseline:** [`Baseline 40` (`40_POST_ADMIN_V2_UI_UX_UPDATE_BASELINE_FREEZE.md`)](BASELINE/40_POST_ADMIN_V2_UI_UX_UPDATE_BASELINE_FREEZE.md)
- **Strict Audit Scope:** **Admin Panel Sidebar UI only** (`admin/src/components/Sidebar.tsx` + its TopBar trigger attributes in `admin/src/components/TopBar.tsx`) — zero Public App, Backend API, SQL, `/manage/`, or other Admin section edits.
- **Verification Method:** Direct line-by-line source inspection + live headless Chromium (`playwright-cli`) inspection across Desktop Light/Dark (`1440x900`) and Mobile (`390x844`, Drawer Closed & Open).

---

## 1. Verified Healthy Baseline Checks (`PASS`)

| Check | Live Measurement | Proof |
| :--- | :--- | :--- |
| Horizontal & vertical overflow (`<aside>`) | `asideOverflowX: 0`, `asideOverflowY: 0`, `docOverflow: 0` | Desktop `1440x900` & Mobile `390x844` |
| Sticky positioning | `md:sticky md:top-11 md:h-[calc(100vh-2.75rem)]` | `admin/src/components/Sidebar.tsx:77` |
| Design system discipline | `roundedFullCount: 0`, `shadowSmCount: 0`, `"Segoe UI"` (`13px`) | `admin/src/index.css:6-58` |
| Page filter live matching | Filters by `pageId`, `title`, `description`, `group`; renders `"No matching pages"` | `admin/src/components/Sidebar.tsx:47-55, 123-126` |

---

## 2. Exact Forensic Findings (`SBA-01` – `SBA-05`)

### `SBA-01` (`Medium` — 75% Page Title Truncation in `PAGES` List)
- **Exact File & Lines:** `admin/src/components/Sidebar.tsx:77, 138-144`
- **Source Proof:**
  ```tsx
  <aside
    aria-label="Admin Navigation"
    className={`fixed top-11 bottom-0 left-0 z-30 flex w-60 shrink-0 ... p-2.5 ...`}
  >
    ...
    <span className="flex min-w-0 flex-1 items-center gap-2">
      <FileText className="h-3.5 w-3.5 shrink-0 opacity-70" />
      <span className="min-w-0 truncate">{item.title}</span>
    </span>
    <Badge tone={item.group === 'entry' ? 'accent' : 'neutral'}>
      {item.group}
    </Badge>
  ```
- **Live Playwright Proof:** With `w-60` (`240px`), outer `p-2.5` (`20px`), button `px-2.5` (`20px`), icon (`14px`), and `entry`/`trg` `<Badge>`, label space shrinks to `123px–135px`, truncating `3 / 4` installed page titles:
  - `Instagram Direct Mockup` (`scrollW: 143` > `clientW: 123`) -> `"Instagram Direct M..."`
  - `Messenger Help & Support Center` (`scrollW: 193` > `clientW: 135`) -> `"Messenger Help & Su..."`
  - `DemoDesk Light Mockup` (`scrollW: 142` > `clientW: 135`) -> `"DemoDesk Light Moc..."`

---

### `SBA-02` (`High Accessibility` — Closed Mobile Drawer Keyboard Tab-Trap + Missing ARIA & Focus Ring)
- **Exact Files & Lines:**
  - `admin/src/components/Sidebar.tsx:60-65, 75-79, 85-188`
  - `admin/src/components/TopBar.tsx:33-41`
- **Source Proof (`Sidebar.tsx`):**
  ```tsx
  const navBtnClass = (section: AdminSection) =>
    `flex w-full min-w-0 cursor-pointer items-center justify-between gap-2 overflow-hidden rounded-none border-l-2 px-2.5 py-1.5 text-left text-xs transition-colors ...`;
  ...
  <aside
    aria-label="Admin Navigation"
    className={`fixed top-11 bottom-0 left-0 z-30 flex w-60 ... ${
      mobileOpen ? 'translate-x-0' : '-translate-x-full'
    }`}
  >
  ```
- **Source Proof (`TopBar.tsx`):**
  ```tsx
  <Button
    variant="secondary"
    size="xs"
    onClick={onToggleMobileNav}
    aria-label="Toggle navigation"
    className="px-1.5 md:hidden"
  >
  ```
- **Live Playwright Proof (`390x844`, Drawer Closed):**
  - `mobileClosedInfo.asideTabbables: 10` — off-screen `-translate-x-full` drawer remains focusable via Tab and visible in accessibility tree when closed.
  - `mobileClosedInfo.toggleAriaExpanded: null` — `TopBar` hamburger button omits `aria-expanded` & `aria-controls`.
  - `navItemHeights[*].ariaCurrent: null` — active sidebar button omits `aria-current="page"`.
  - `navItemHeights[*].hasFocusVisibleClass: false` — sidebar `<button>` elements have zero `focus-visible` indicator.

---

### `SBA-03` (`Medium Mobile UX` — Cramped `28px` Mobile Tap Height & Missing In-Drawer Close Header)
- **Exact File & Lines:** `admin/src/components/Sidebar.tsx:61, 75-81`
- **Live Playwright Proof (`390x844`):**
  - `minBtnHeight: 28` (`py-1.5`) — comfortable for desktop mouse clicks (`28px`), but tight for touch tapping on mobile screens.
  - Opened drawer shows `SYSTEM` immediately at top with no `md:hidden` header row or internal `X` close button (`Close navigation`).

---

### `SBA-04` (`Low/Medium Visual Noise & Search UX` — Redundant `DATABASE` Badges, Native Search `x`, Missing `PAGES` Count & Loading Copy)
- **Exact File & Lines:** `admin/src/components/Sidebar.tsx:107-127, 165, 176, 187`
- **Source Proof:**
  ```tsx
  <Input
    id="page-search-input"
    type="search"
    compact
    value={searchQuery}
    onChange={(e) => setSearchQuery(e.target.value)}
    placeholder="Filter pages..."
    aria-label="Filter pages"
  />
  ...
  {pageItems.length === 0 ? (
    <div className="px-2.5 py-1.5 text-xs text-[var(--ui-text-muted)]">
      No matching pages
    </div>
  ) : ...}
  ...
  <Badge>DB</Badge> ... <Badge>REV</Badge> ... <Badge>JSON</Badge>
  ```
- **Issues Verified:**
  1. `DATABASE` items already have distinct `Database`, `History`, `Braces` icons; trailing `DB`/`REV`/`JSON` boxes add visual clutter (`SYSTEM` items have no right badge and scan more cleanly).
  2. `type="search"` renders Chromium's unstyled default blue/white `x` icon on Dark mode (`sidebar-audit-filter-dark.png`) and lacks an `Escape`-to-clear keyboard shortcut.
  3. `PAGES` header shows no item count (`4` or `matched/total`), and empty schema state reads `"No matching pages"` even before any search query is entered.

---

### `SBA-05` (`Low Polish` — `4px` Horizontal Edge Mismatch on `#page-search-input`)
- **Exact File & Lines:** `admin/src/components/Sidebar.tsx:111-121`
- **Live Playwright Proof:** `searchRect.width === 215` (`left: 12`, `right: 227`) due to `<div className="min-w-0 px-0.5">`, whereas every nav button has `width: 219` (`left: 10`, `right: 229`), leaving a subtle `2px` edge inset on both sides.
