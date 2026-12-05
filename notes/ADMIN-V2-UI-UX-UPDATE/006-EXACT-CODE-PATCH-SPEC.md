# `006` — Exact Code Patch Specification (`ADMIN-V2-UI-UX-UPDATE`)

- **Locked Baseline:** [`Baseline 39`](../BASELINE/39_POST_PRODUCTION_HARDENING_026_BASELINE_FREEZE.md) (`2026-12-04`)
- **Target:** 100% deterministic `BEFORE -> AFTER` patch blueprint for **Phases 01–03** (zero guesswork, zero backend/API changes).

---

## Phase 01 — Global Flat Design Tokens, Shared `ui/` Primitives & Responsive Shell Fix

### 1.1 `admin/src/index.css` (`UIUX-04`)
- **BEFORE (`lines 1-13`):**
  ```css
  @import "tailwindcss";
  @custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));
  @layer base {
    html, body {
      font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif;
      font-size: 14px;
      line-height: 1.45;
    }
  }
  ```
- **AFTER:**
  - Set `--radius: 0rem`, single subtle border token (`--ui-border`), soft neutral surface tokens, and calm muted accent token (`--ui-accent` / `--ui-accent-hover` — slate-indigo/calm steel blue, no neon glow) for both `[data-theme="light"]` and `[data-theme="dark"]`.
  - Enforce mandatory font stack: `"Segoe UI", "Segoe UI Web", system-ui, -apple-system, "Helvetica Neue", sans-serif` at compact `13px` / `line-height: 1.4`.
  - Set `color-scheme: light` on `:root` / `[data-theme="light"]` and `color-scheme: dark` on `[data-theme="dark"]` + subtle `6px` flat themed scrollbars (`scrollbar-width: thin`, `::-webkit-scrollbar` matching theme surface/border) to eliminate bright white OS scrollbars in dark mode.

### 1.2 New Shared Primitives — `admin/src/components/ui/` (`UIUX-04`, `UIUX-07`)
Create single-source flat compact primitives (`rounded-none`, `shadow-none`, clean `font-normal`/`font-medium` typography):
- `admin/src/components/ui/Button.tsx` — variants: `primary` (soft muted accent), `secondary` (flat bordered), `ghost`, `danger`; sizes: `xs`, `sm` (`h-7` / `h-8`).
- `admin/src/components/ui/Input.tsx` — flat `h-7` / `h-8` bordered input, crisp focus border (no ring glow).
- `admin/src/components/ui/Select.tsx` — flat bordered select matching `Input`.
- `admin/src/components/ui/Textarea.tsx` — flat bordered multiline textarea (`min-h-[68px]`, `resize-y`).
- `admin/src/components/ui/Toggle.tsx` — compact flat `role="switch"` boolean toggle (`On` / `Off`, zero browser checkbox styling).
- `admin/src/components/ui/Card.tsx` — `Card`, `CardHeader`, `CardBody` (`border`, `bg-[var(--ui-surface)]`, `rounded-none`, zero shadow).
- `admin/src/components/ui/Badge.tsx` — sharp rectangular micro tag (`px-1.5 py-0.5 text-[10px]`, zero `rounded-full` pills).
- `admin/src/components/ui/Table.tsx` — `TableWrap`, `Table`, `Th`, `Td`, `TableEmptyRow` (`px-2.5 py-1.5 text-xs`).
- `admin/src/components/ui/Toast.tsx` — fixed bottom-right (`fixed right-4 bottom-4 z-50 max-w-md`) flat status/error notification displaying exact original API message + dismiss button.
- `admin/src/components/ui/index.ts` — barrel export used across all Admin V2 components.

### 1.3 `admin/src/components/Sidebar.tsx` (`UIUX-01`, `UIUX-02`, `UIUX-05`)
- **BEFORE (`lines 68, 92-127`):** `w-60 ... overflow-y-auto ... md:static`, CSS `grid gap-1.5` & `grid gap-0.5` without `min-w-0`, `<span className="truncate">` without `min-w-0 flex-1`, badge without `shrink-0`, `(auto-synced)` subtitle noise.
- **AFTER:**
  - `<aside className="fixed top-11 bottom-0 left-0 z-30 flex w-60 shrink-0 flex-col gap-4 overflow-x-hidden overflow-y-auto border-r ... md:sticky md:top-11 md:h-[calc(100vh-2.75rem)] md:translate-x-0 ...">`.
  - Replace all `grid` group containers with `flex min-w-0 flex-col gap-1`.
  - Keep `id="page-search-input"` using shared `<Input>` (`w-full min-w-0`).
  - Page buttons use `flex w-full min-w-0 items-center justify-between gap-2 overflow-hidden`: `<span className="min-w-0 flex-1 truncate" title={item.title}>{item.title}</span>` + `<Badge className="shrink-0">{item.group}</Badge>`.
  - Remove `(auto-synced)` noise text from `Pages` heading.

### 1.4 `admin/src/components/TopBar.tsx` (`UIUX-04`, `UIUX-07`)
- **BEFORE (`lines 30-110`):** `h-12`, `rounded-full` pills for `memory (healthy)` and `Unsaved edits`, no `min-w-0` protection on narrow mobile widths.
- **AFTER:**
  - Compact `h-11` flat header with `min-w-0 gap-2`, sharp flat `<Badge>` status indicator (compact dot + storage mode, truncated safely on `< sm`), sharp flat `Unsaved` indicator when `dirty`, and shared `<Button variant="ghost" size="xs">` controls for Preview, Theme, Refresh, Disconnect.

### 1.5 `admin/src/App.tsx`, `AuthGate.tsx`, `ConfirmBar.tsx` (`UIUX-02`, `UIUX-03`, `UIUX-05`, `UIUX-06`, `UIUX-07`)
- **Shell & Layout (`App.tsx:340-441`):**
  - Outer body container: `flex min-h-0 flex-1 flex-col md:flex-row` (removes risky `flex-wrap` wrapping).
  - `<main>` fills cleanly (`min-w-0 flex-1`) with centered inner canvas when Preview is closed (`mx-auto w-full max-w-5xl` when `!previewOpen`, full-width compact when `previewOpen`) — eliminating the dead right void (`UIUX-03`).
  - Section header + `Reset Defaults` + `Save Changes` bar becomes `sticky top-11 z-20` with flat bottom border & background so save controls never scroll out of reach (`UIUX-02`).
  - Remove verbose `sectionSubtitle` paragraphs (`UIUX-05`) while keeping clean section title.
  - Sync `activeSection` with URL query `?section=<id>` via `window.history.replaceState` on change and initialize safely from `URLSearchParams` (falling back to `'overview'` if invalid) (`UIUX-07`).
  - Replace top in-flow alert `div` with fixed `<Toast>` (`UIUX-06`).
  - Preserve ALL existing `App.tsx` invariants (`data-theme`, `FORBIDDEN_PATH_KEYS`, `sanitizeConfigPatchForApi`, `invalidJsonPaths`, `disabled={saving || invalidJsonPaths.length > 0}`, `if (history !== null)`, `confirmRefreshOpen`, `'Discard & Refresh'`).
- **`AuthGate.tsx` & `ConfirmBar.tsx`:** Rebuild with shared `<Card>`, `<Input>`, `<Button>`, `<Badge>` — zero `rounded-xl`, zero `shadow-sm`, zero subtitle noise.

---

## Phase 02 — Noise-Free Smart Config Forms & Ergonomic Controls

### 2.1 `admin/src/components/ConfigSection.tsx` & `admin/src/App.tsx` (`UIUX-05`, `UIUX-06`)
- **Human-Readable Labels (`UIUX-05`):**
  - Add `formatConfigLabel(rawKey: string): string` (maps known abbreviations like `Id` -> `ID`, `Url` -> `URL`, `Trg` -> `Target`, `Ms` -> `(ms)`, `Aria` -> `ARIA` and splits camelCase/kebab-case cleanly, e.g., `activeEntryPageId` -> `Active Entry Page`, `autoTrgRoutingDelayMs` -> `Auto Target Delay (ms)`, `topBannerPopup` -> `Top Banner Popup`, `paragraph1` -> `Paragraph 1`).
  - Remove the noisy 2-line raw dot-path subtitle under every field AND the duplicate right-aligned dot-path in card headers; attach `title={fullPath.join('.')}` to each label so power users still see exact config keys on hover.
- **Eliminate Wasted `pageId` Card (`UIUX-05`):**
  - In `ConfigSection.tsx`, when `basePath[0] === 'pages'`, exclude read-only `pageId` from `topScalars` so no redundant 1-row `support-center Config` / `windows-light-page Config` card is rendered.
  - In `App.tsx`, display the page's `pageId` as a compact inline `<Badge>` right beside the page title in the sticky header.
- **Smart Multiline Textarea (`UIUX-06`):**
  - In `SettingControl` for `typeof value === 'string'`, render shared `<Textarea rows={3}>` automatically when `value.length > 72` or the key matches `/paragraph|description|subtitle|message|body|notice|summary|copy|text/i` (excluding short `label`/`title`/`prefix`/`aria` keys).
- **Flat Boolean Toggle (`UIUX-06`):**
  - Replace `<input type="checkbox">` + `true`/`false` with shared `<Toggle checked={value} onChange={(next) => onUpdatePath(pathParts, next)} />`.
- **Structured `triggerTargetMap` Row Editor (`UIUX-06`):**
  - When a field is a plain string-to-string record (`pathStr === 'routing.triggerTargetMap'` or flat `Record<string, string>`), render compact **Trigger Key -> Target Route** rows (with `<Select>` populated from `schema.trgRouteIds` when available, `+ Add` row, and `×` remove) PLUS a tiny `JSON` toggle button to switch to raw JSON editing anytime — preserving `useEffect`, `numDraft`, `basePath.length < 3`, and `onJsonErrorChange` / `invalidJsonPaths` Save blocking 100%.

---

## Phase 03 — Compact Data Views, Preview Polish, Test Guards & Playwright Browser Audit

### 3.1 `OverviewSection.tsx`, `LiveDataSection.tsx`, `HistorySection.tsx`, `JsonInspectorSection.tsx`, `LivePreviewPane.tsx` (`UIUX-04`, `UIUX-07`)
- **`OverviewSection.tsx`:** Compact flat 2-col/4-col metric grid using shared `<Card>` (preserving `'Offline / Unknown'`).
- **`LiveDataSection.tsx`:** Flat segmented tabs, compact `Apply Profiles` bar, shared `<Table>`/`<Input>`/`<Select>`/`<Button>`/`<Badge>`, explicit `<TableEmptyRow>` for empty `Messages` and `Admin Tasks`, tighter mobile-safe inputs/actions, preserving every existing test symbol (`'Apply Profiles'`, `hasBlueDot`, `linkedChatId`, `msgBusy`, `taskBusy`, `chatsSyncKey`, `ConfirmBar`, `pendingDeleteMsg`, `deletingMsgId`, `pendingDeleteTask`, `deletingTaskId`, `tasksSyncKey`).
- **`HistorySection.tsx` & `JsonInspectorSection.tsx`:** Unified flat `<Table>`, `<Button>`, `<Textarea>` (preserving `draftConfig ? JSON.stringify(draftConfig, null, 2) : '{}'`).
- **`LivePreviewPane.tsx`:** Flat viewport bar, zero `shadow-sm` / `rounded-lg`, synced `top-11 h-[calc(100vh-2.75rem)]`, preserving `'1440px'`, `'390px'`, `resolveSafeHttpBaseUrl`, `isCrossOrigin`, `ADMIN_FRAME_ANCESTORS`, `public/_headers`.

### 3.2 `scripts/adminApp.test.ts` & Live Playwright Verification
- Append `ADMIN-V2-UI-UX-UPDATE` test verifying shared `admin/src/components/ui/` primitives, `"Segoe UI"` font stack, `color-scheme` dark/light scrollbar rules, sidebar `overflow-x-hidden` + `min-w-0` + `md:sticky`, sticky Save bar, fixed `Toast`, human label formatter, flat `Toggle`, and table empty states.
- Verify live in headless Chromium Playwright (`1440x900` Desktop & `390x844` Mobile, Light & Dark themes) confirming `0px` horizontal overflow in sidebar/body and `0` console errors.
