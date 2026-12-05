# `027` — Admin V2 Visual UI/UX Forensic Audit Report (`2026-12-04`)

- **Audit Target:** Standalone React 19 + Vite 8 + Tailwind CSS v4 Admin Control Center (`admin/src/**`)
- **Matched Baseline:** [`Baseline 39`](./BASELINE/39_POST_PRODUCTION_HARDENING_026_BASELINE_FREEZE.md) (`2026-12-04T08:51:46-08:00` — zero source modifications since freeze)
- **Visual Evidence Inspected:** 5 live rendered screenshots (`public/assets/aistudio/Screenshot_1_b5495405.png` through `Screenshot_5_3735a12f.png`) cross-verified 1:1 against every component in `admin/src/**` and `admin/src/index.css`
- **Audit Mode:** 100% live visual + exact source-code verification (zero guesswork)

---

## 1. Executive Summary

| Metric | Verified Count |
| :--- | :---: |
| **Total Verified UI/UX Defects** | **`7`** (`1 Critical`, `4 High`, `1 Medium-High`, `1 Medium`) |
| **Critical Visual Layout Bugs** | **`1`** (`UIUX-01`: Sidebar horizontal overflow, clipped search input, mid-word truncated page title, off-screen `entry`/`trg` badges) |
| **High Structural & Design-System Issues** | **`4`** (`UIUX-02`–`UIUX-05`: Non-sticky sidebar & Save bar, dead right void on wide screens, mismatched font/radius/pills/bright OS dark scrollbars, verbose noise subtitles & raw camelCase/dot-path jargon) |
| **Medium-High / Medium Ergonomics & Responsive Gaps** | **`2`** (`UIUX-06`–`UIUX-07`: Single-line truncated paragraphs, raw checkbox booleans, raw JSON `triggerTargetMap`, top-scrolled alert banner, mobile TopBar crowding, missing table empty states, duplicated primitive classes across 10 files) |
| **Backend / API / Public App Regressions Found** | **`0`** (100% isolated inside `admin/src/**` UI layer) |

---

## 2. Verified Forensic Findings (Visual Proof + Exact Code Proof)

### `UIUX-01` [CRITICAL] — Sidebar Horizontal Overflow, Clipped Search Input & Off-Screen Page Badges
- **Visual Proof:**
  - `Screenshot_2_327603f7.png` (bottom-left): Renders a visible **horizontal scrollbar** inside the left sidebar.
  - `Screenshot_1`–`Screenshot_5`: `"Filter pages..."` right border is cut off; `"Messenger Help & Support Center"` is clipped mid-word (`Messenger Help & Support Cent`); the `entry` / `trg` badges on all 4 pages are completely pushed off the right boundary (barely 2px visible on `Messenger Web UI`).
- **Exact Source Code Proof (`admin/src/components/Sidebar.tsx:66-127`):**
  ```tsx
  <aside
    aria-label="Admin Navigation"
    className={`fixed top-12 bottom-0 left-0 z-25 flex w-60 shrink-0 flex-col gap-5 overflow-y-auto border-r ...`}
  >
    ...
    <div className="grid gap-1.5">
      <input id="page-search-input" className="w-full rounded-md border ..." />
      <div className="grid gap-0.5">
        {pageItems.map((item) => (
          <button className={navBtnClass(sectionKey)}>
            <span className="truncate">{item.title}</span>
            <span className="rounded border ...">{item.group}</span>
          </button>
        ))}
      </div>
    </div>
  ```
- **Root Cause:** CSS Grid items (`grid gap-1.5` & `grid gap-0.5`) default to `minmax(auto, 1fr)` (`min-width: auto`), and `<button>` lacks `min-w-0 overflow-hidden` while the badge lacks `shrink-0` and `<aside>` lacks `overflow-x-hidden`. The long title `"Messenger Help & Support Center"` + badge widens the implicit grid track past `216px` (`w-60` minus `p-3`), stretching both the button list AND the sibling `w-full` search input past the sidebar edge.

---

### `UIUX-02` [HIGH] — Sidebar & Primary Action Bar (`Save Changes` / `Reset Defaults`) Scroll Off-Screen
- **Visual Proof:**
  - `Screenshot_5_3735a12f.png`: After scrolling down `Global App Config`, both the top of the left sidebar (`SYSTEM`, `Overview & DB Health`, `Global App Config`) AND the entire `Global App Config` header (`Reset Defaults` + `Save Changes`) disappear off the top of the viewport.
- **Exact Source Code Proof (`admin/src/components/Sidebar.tsx:68` & `admin/src/App.tsx:340, 399-440`):**
  ```tsx
  // Sidebar.tsx:68 — uses md:static instead of sticky viewport-height pane
  className={`fixed top-12 bottom-0 left-0 z-25 flex w-60 shrink-0 flex-col gap-5 overflow-y-auto ... md:static md:translate-x-0 ...`}

  // App.tsx:399-440 — section header + Save/Reset buttons are non-sticky flow blocks
  <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b ... pb-3.5">
  ```
- **Root Cause:** Unlike `LivePreviewPane.tsx:35` (`xl:sticky xl:top-12 xl:h-[calc(100vh-3rem)]`), `Sidebar` is `md:static` inside a `min-h-screen` document shell, and the config header/action bar is non-sticky. Admins must scroll all the way back to the top on long forms (`Global App Config`, `DemoDesk Light Mockup`) just to click **Save Changes** or switch top navigation sections.

---

### `UIUX-03` [HIGH] — Asymmetric Left-Pinned Main Canvas Leaving Dead Right Void on Wide Screens
- **Visual Proof:**
  - `Screenshot_4_d56864f9.png` & `Screenshot_5_3735a12f.png`: On wide desktop viewports with Live Preview closed, the right ~30% of the viewport is dead empty black space while cards stay pinned flush-left and truncate long text values inside inputs.
- **Exact Source Code Proof (`admin/src/App.tsx:364, 377`):**
  ```tsx
  <div className="flex min-h-0 flex-1 flex-wrap xl:flex-nowrap">
    <Sidebar ... />
    <main className="min-w-0 flex-1 px-4 py-5 pb-12 sm:px-6 xl:max-w-[980px]">
  ```
- **Root Cause:** `main` applies `xl:max-w-[980px]` directly on the flex child with no centering (`mx-auto`), pinning the entire content column left and leaving an awkward empty void on the right when `previewOpen === false`. Additionally, `flex-wrap` on the outer shell risks wrapping `<main>` below `<aside>` on intermediate tablet widths (`md`–`lg`).

---

### `UIUX-04` [HIGH] — Design System Violations: Font Stack, Mixed Border Radii/Pills, Shadows, Harsh Accent & Bright White Dark-Mode Scrollbars
- **Visual Proof:**
  - `Screenshot_1`–`Screenshot_5`: Mixes `rounded-full` pills (`memory (healthy)`), `rounded-lg` cards, `rounded-md` buttons/inputs, `rounded` badges, saturated glowing `bg-blue-600` primary buttons, and **glaring bright white native OS scrollbars** on `triggerTargetMap` (`Screenshot_1`, `Screenshot_5`) and the dark viewport edge.
- **Exact Source Code Proof:**
  - `admin/src/index.css:5-12`: Uses `-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif` (`14px`) instead of the required `"Segoe UI", "Segoe UI Web", system-ui, -apple-system, "Helvetica Neue", sans-serif` compact stack, and sets **no `color-scheme: dark` / `color-scheme: light`** or scrollbar theming.
  - `admin/src/components/TopBar.tsx:44, 60`: Uses `rounded-full` pill badges (`memory (healthy)`, `Unsaved edits`).
  - `admin/src/components/AuthGate.tsx:30` & `LivePreviewPane.tsx:100`: Uses `rounded-xl` / `rounded-lg` + `shadow-sm`.
  - `admin/src/components/ConfigSection.tsx:227`, `OverviewSection.tsx:35`, `LiveDataSection.tsx:215`, `HistorySection.tsx:30`, `JsonInspectorSection.tsx:55`, `ConfirmBar.tsx:22`: Mix `rounded-lg`, `rounded-md`, `rounded`, `font-bold`, and high-saturation `bg-blue-600`.

---

### `UIUX-05` [HIGH] — Extra Intro Noise Text, Raw camelCase Keys, Wrapping Dot-Paths & Wasted `pageId` Card
- **Visual Proof:**
  - `Screenshot_1`–`Screenshot_5`: Every page header shows verbose introductory subtitle prose; Sidebar shows `(auto-synced)`; every card header repeats the full dot-path on the right (`pages.windows-light-page.topBannerPopup`); every field row renders raw camelCase (`activeEntryPageId`, `closeAriaLabel`) plus a 1–2 line raw dot-path underneath (`pages.windows-light-page.topBannerPopup.closeAriaLabel` wraps onto 2 lines in `Screenshot_3`).
  - `Screenshot_2`, `Screenshot_3`, `Screenshot_4`: Read-only `pageId` (`support-center`, `windows-light-page`) wastes an entire full-width card (`support-center Config`, `windows-light-page Config`) with a full-width input box even though `sanitizeConfigPatchForApi` strips `pageId` on save.
- **Exact Source Code Proof:**
  - `admin/src/App.tsx:310-335, 401-404`: Hardcoded verbose `sectionSubtitle` paragraphs rendered under every page heading.
  - `admin/src/components/Sidebar.tsx:94`: `<span className="font-mono font-normal lowercase">(auto-synced)</span>`.
  - `admin/src/components/ConfigSection.tsx:229-248, 266-272`: Renders raw `key` + `fullPath.join('.')` on every row and creates a dedicated card for top-level scalar `pageId`.

---

### `UIUX-06` [MEDIUM-HIGH] — Control Ergonomics: Truncated Paragraph Inputs, Raw Checkboxes, Raw JSON Map & Scroll-Hidden Alerts
- **Visual Proof:**
  - `Screenshot_3_cd026016.png` & `Screenshot_4_d56864f9.png`: Multi-sentence strings (`paragraph1`, `paragraph2`) are truncated inside single-line `<input type="text">` (`...sed do eiusmod tempor i`).
  - `Screenshot_5_3735a12f.png`: `allowUrlOverride` and `autoTrgRouting` render raw native browser checkboxes beside monospace `true`/`false`.
  - `Screenshot_1_b5495405.png` & `Screenshot_5_3735a12f.png`: `triggerTargetMap` renders as a tiny 4-line raw JSON `<textarea>` prone to syntax mistakes.
  - `Screenshot_5_3735a12f.png`: Top-of-page `<div role="alert">` (`App.tsx:378-397`) scrolls out of view when editing lower form sections, hiding save/error feedback.
- **Exact Source Code Proof:**
  - `admin/src/components/ConfigSection.tsx:97-111` (raw checkbox), `137-150` (always `<input type="text">` regardless of text length/key), `152-191` (raw JSON `<textarea>` for key-value maps like `triggerTargetMap`).
  - `admin/src/App.tsx:378-397` (static in-flow alert banner at top of `<main>` instead of fixed viewport Toast).

---

### `UIUX-07` [MEDIUM] — Mobile Density, Missing Table Empty States, Missing URL Section Persistence & Duplicated UI Classes
- **Exact Source Code Proof:**
  - `admin/src/components/TopBar.tsx:30-109`: Single `h-12` flex row without `min-w-0` protection; on narrow `360px`–`420px` mobile screens, `ADMIN V2` + `memory (healthy)` + `Unsaved edits` + menu + 4 icon buttons crowd horizontally.
  - `admin/src/components/LiveDataSection.tsx:427-452, 539-649`: `Messages` and `Admin Tasks` tables render no empty-state row when `items.length === 0` or `tasks.length === 0`.
  - `admin/src/App.tsx:85`: `activeSection` initializes statically to `'overview'` without URL query/hash sync (`?section=...`), so refreshing a page does not preserve the selected admin section.
  - Across all 10 files in `admin/src/components/*.tsx`: Button, input, select, card, badge, and table utility strings are copy-pasted 40+ times instead of being driven from a single shared `admin/src/components/ui/` component layer.

---

## 3. Recommended Phased Resolution Track

All 7 findings map cleanly into **3 strict UI/UX Scope-Locked Phases** tracked inside [`notes/ADMIN-V2-UI-UX-UPDATE/`](./ADMIN-V2-UI-UX-UPDATE/README.md):
- **Phase 01 (`UIUX-01`, `UIUX-02`, `UIUX-03`, `UIUX-04`, `UIUX-07`):** Global flat design tokens (`admin/src/index.css`), shared `admin/src/components/ui/` primitives (Button, Input, Select, Textarea, Toggle, Card, Badge, Table, Toast), bug-free sticky Sidebar, responsive TopBar, centered balanced Main shell + sticky Save bar, URL `?section=` sync, AuthGate & ConfirmBar unification.
- **Phase 02 (`UIUX-05`, `UIUX-06`):** Noise-free `ConfigSection.tsx` with human-readable labels + hover dot-path tooltips, compact inline `pageId` badge (eliminating wasted `pageId` card), auto-multiline `<Textarea>` for long text/paragraphs, flat `Toggle` switches for booleans, and structured **Trigger -> Target** visual row editor for `triggerTargetMap` (preserving full JSON validation & `invalidJsonPaths` Save blocking).
- **Phase 03 (`UIUX-04`, `UIUX-07`):** Compact `OverviewSection`, `LiveDataSection` (empty states + mobile-friendly tables/controls), `HistorySection`, `JsonInspectorSection`, and `LivePreviewPane` unified on shared `ui/` primitives, `scripts/adminApp.test.ts` UI regression tests, and live headless Chromium Playwright verification across Desktop (`1440x900`) & Mobile (`390x844`) in both Light & Dark themes.
