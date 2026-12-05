# `002` — A–Z Phased Implementation Roadmap (`ADMIN-V2-UI-UX-UPDATE`)

- **Locked Baseline:** [`Baseline 39`](../BASELINE/39_POST_PRODUCTION_HARDENING_026_BASELINE_FREEZE.md) (`2026-12-04`)
- **Total Phases:** **`3` Scope-Locked Phases** (sequential approval required before each phase)

---

## Phase Execution Order

### Phase 01 — Global Flat Design System, Shared `ui/` Primitives & Responsive Shell Fix
- **Targets:** `UIUX-01`, `UIUX-02`, `UIUX-03`, `UIUX-04` (tokens/shell), `UIUX-05` (header/sidebar noise), `UIUX-06` (fixed Toast), `UIUX-07` (mobile TopBar + `?section=` URL sync + shared `ui/`)
- **Concrete Deliverables:**
  1. Update `admin/src/index.css`: `"Segoe UI", "Segoe UI Web", system-ui, -apple-system, "Helvetica Neue", sans-serif` compact `13px` base, flat `--radius: 0px`, 1 subtle border token + 1 calm accent token (Light & Dark), `color-scheme: light/dark`, and thin themed scrollbars (eliminating bright white dark-mode scrollbars).
  2. Create single-source shared primitives in `admin/src/components/ui/`: `Button`, `Input`, `Select`, `Textarea`, `Toggle`, `Card`, `Badge`, `Table`, `Toast`, and barrel `index.ts` (zero border radius, zero box-shadow, zero `rounded-full` pills, clean smooth weights).
  3. Fix `Sidebar.tsx`: replace overflowing `grid` wrappers with `flex flex-col min-w-0`, add `overflow-x-hidden` + `md:sticky md:top-11 md:h-[calc(100vh-2.75rem)]`, add `min-w-0 flex-1 truncate` + `shrink-0` badges, and remove `(auto-synced)` noise.
  4. Refine `TopBar.tsx`: compact `h-11` flat bar with `min-w-0` mobile responsiveness, sharp flat status indicator (no pill), and clean compact icon/label controls.
  5. Refine `App.tsx`: remove verbose page subtitles, make the section header + `Reset Defaults` / `Save Changes` bar `sticky top-11 z-20`, center `<main>` (`mx-auto w-full max-w-5xl`) when `previewOpen === false` (eliminating wide-screen dead void), persist `activeSection` via URL `?section=...` (preserving section on reload without leaking auth tokens), and convert static top alerts into a fixed bottom-right `Toast`.
  6. Unify `AuthGate.tsx` & `ConfirmBar.tsx` onto shared `ui/` primitives (zero shadows, zero extra radii, zero subtitle noise).
- **Phase 01 Verification Gate:** `npm run lint`, `npm test` (`112/112` PASS), `npm run build`, `npm run build:admin`, `npm run cf:build`, plus re-audit against Phase 01 Scope Lock.

---

### Phase 02 — Noise-Free Smart Config Forms & Ergonomic Controls
- **Targets:** `UIUX-05` (ConfigSection), `UIUX-06` (smart controls)
- **Concrete Deliverables:**
  1. Add `formatFieldLabel(key)` in `ConfigSection.tsx` converting raw camelCase (`activeEntryPageId`, `autoTrgRoutingDelayMs`, `topBannerPopup`, `paragraph1`) into crisp human labels (`Active Entry Page`, `Auto Target Delay (ms)`, `Top Banner Popup`, `Paragraph 1`) while keeping the exact dot-path quietly in `title={pathStr}` tooltip (removing all 2-line raw dot-path clutter under fields and card headers).
  2. Stop rendering a wasted full-width card for read-only `pageId` (`topScalars` filter when `key === 'pageId'`); surface `pageId` cleanly as a tiny inline tag beside the page title in `App.tsx`.
  3. Automatically render multi-line `<Textarea rows={3}>` for long strings (`value.length > 72`) or copy keys (`paragraph`, `description`, `subtitle`, `message`, `body`, `notice`, `summary`) so `DemoDesk Light Mockup` paragraphs are fully readable and editable without horizontal truncation.
  4. Replace raw browser `<input type="checkbox">` + `true`/`false` text with flat shared `<Toggle>` (`On` / `Off`).
  5. Upgrade `triggerTargetMap` (and any flat `Record<string, string>` map object) to a clean structured **Key -> Target Route** row editor (with Target dropdown from `schema.trgRouteIds`, add/remove row, and a compact `Raw JSON` toggle keeping live `onJsonErrorChange` / `invalidJsonPaths` Save blocking 100% intact).
  6. Tighten row density (`px-3 py-2`, `sm:grid-cols-[200px_1fr]`) so 40%+ more settings fit comfortably per viewport.
- **Phase 02 Verification Gate:** `npm run lint`, `npm test` (`112/112` PASS), `npm run build`, `npm run build:admin`, `npm run cf:build`, plus re-audit against Phase 02 Scope Lock.

---

### Phase 03 — Compact Data Views, Live Preview Polish, Test Guards & Playwright Browser Audit
- **Targets:** `UIUX-04` (remaining component unification), `UIUX-07` (table ergonomics, empty states, responsive polish)
- **Concrete Deliverables:**
  1. Unify `OverviewSection.tsx`, `LiveDataSection.tsx`, `HistorySection.tsx`, `JsonInspectorSection.tsx`, and `LivePreviewPane.tsx` onto shared `admin/src/components/ui/` primitives (`Card`, `Button`, `Input`, `Select`, `Textarea`, `Badge`, `Table`) — zero `rounded-lg`/`rounded-md`/`shadow-sm` leftovers.
  2. Add clean empty-state rows to `LiveDataSection` Messages & Admin Tasks tables, tighten cell padding and sticky/compact responsive controls for narrow mobile viewports, and ensure dark-mode scrollbars look seamless everywhere.
  3. Add dedicated `ADMIN-V2-UI-UX-UPDATE` assertions to `scripts/adminApp.test.ts` verifying shared `ui/` primitives, `Segoe UI` font stack, `color-scheme` scrollbar rules, sidebar `overflow-x-hidden` + `min-w-0`, sticky sidebar & action bar, fixed `Toast`, human label formatter, `Toggle` switch, and empty states.
  4. Run live headless Chromium Playwright visual & DOM verification on `http://localhost:3000/admin/` at **Desktop (`1440x900`)** and **Mobile (`390x844`)** in **both Dark & Light themes** confirming:
     - `sidebar.scrollWidth <= sidebar.clientWidth` (`0px` horizontal overflow!)
     - Sticky Sidebar & sticky Save bar remain visible after scrolling down
     - Centered main canvas with balanced spacing
     - Paragraphs render in `<textarea>`, booleans render as `<Toggle>`, `triggerTargetMap` edits cleanly, and Toast appears visibly on Save/Refresh
     - `0` console errors and `0` page errors.
- **Phase 03 Verification Gate:** Full `pages:sync`, `lint`, `test`, `build`, `build:admin`, `cf:build`, `audit`, and Playwright Desktop/Mobile visual inspection.
