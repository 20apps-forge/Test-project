# 002 — A–Z Phase Roadmap (`VID-OXO-01-ENTRY-PAGE-UPDATE`)

- **Baseline Freeze:** `Baseline 65` (`notes/BASELINE/65_PRE_VID_OXO_01_ENTRY_PAGE_BASELINE_FREEZE.md`)
- **Total Phases:** **3** (Ordered, zero-breakage, strictly Scope-Locked)
- **Total Findings Addressed:** **5 / 5** (`VID-01` – `VID-05`)

---

## Phase Overview Table

| Phase | Name | Findings | Primary Layer | Status |
| :---: | :--- | :--- | :--- | :---: |
| **Phase 01** | `vid-oxo-01` Config Contract, Manifest & Full-Config Video Entry UI | `VID-01`, `VID-02`, `VID-03` | `src/components/entryPages/VidOxo01EntryPage/` + `src/pages/entry/VidOxo01EntryPage/` + `pages:sync` | **Pending** |
| **Phase 02** | Admin Numeric Hint Parity & Comprehensive Automated Tests | `VID-03`, `VID-04` | `admin/src/components/ConfigSection.tsx` + `*.test.ts` + `admin/dist/*` | **Pending** |
| **Phase 03** | Live Responsive Browser Audit, Admin Live-Edit Proof & Docs Sync | `VID-05` | Playwright (`1440`/`1024`/`768`/`390` + Admin) + `docs/` + `project/` + `MEMORY.md` | **Pending** |

---

## Phase 01 — `vid-oxo-01` Config Contract, Manifest & Full-Config Video Entry UI

### Objectives & Exact Deliverables
1. **Pure-JSON Config Module (`src/components/entryPages/VidOxo01EntryPage/page.config.tsx`):**
   - Pure JSON-serializable TypeScript with **0 imports, 0 JSX, 0 `window`/`document` refs** (passes `src/components/pageConfig.test.ts` pattern).
   - Export `VidOxo01PageConfig` & `VID_OXO_01_PAGE_CONFIG` with full config freedom sections (`pageId: 'vid-oxo-01'`, `theme`, `layout`, `topBar`, `header`, `navBar`, `videoGrid`, `entryPopup`).
   - Export `resolveVidOxo01PageConfig()` clamping numeric layout bounds (`desktopColumns: 1..6`, `tabletColumns: 1..6`, `mobileColumns: 1..4`, `contentWidthPercent: 50..100`, `maxWidthPx: 600..2400`, `videosPerPage: 1..100`, `entryPopup.autoShowDelayMs: 0..120000`) and deep-resolving array items (`topBar.links`, `navBar.items`, `videoGrid.videos`).
2. **Manifest Package (`src/pages/entry/VidOxo01EntryPage/page.manifest.json`):**
   - Exact manifest passing `validatePageManifest()` (`schemaVersion: 1`, `pageId: "vid-oxo-01"`, `group: "entry"`, `folderName: "VidOxo01EntryPage"`, `routeIds: ["vid-oxo-01"]`) with 1:1 default `config` matching `VID_OXO_01_PAGE_CONFIG` (including 12–24 rich deterministic demo cards and zero empty strings).
3. **Isolated UI Kit (`src/components/entryPages/VidOxo01EntryPage/{ui.tsx,sections.tsx,entryPopup.tsx,index.ts}`):**
   - `lucide-react` icons only (zero FontAwesome CDN `<i class="fa-*">`).
   - `TopThinBar`, `MainHeader` (hamburger mobile menu drawer toggle, gender switch dropdown, favorites heart filter toggle, split two-tone brand box, live search bar, promo pill CTA button, upload/profile trigger icons), `CategoryNavBar` (horizontal scroll on <=1024px, clickable category filter + optional trigger), `VideoGrid` + `VideoCard` (`16/9` thumbnail with `onError` safe fallback, hover scale, duration pill, 2-line clamped title, owner + verified checkmark, views label + suffix).
   - `VidOxoEntryPopup` honoring all Global + Per-Page popup controls (`resolvePopupDismissPolicy`, `backdropBlur`, capture-phase `Escape`).
4. **Page Entry Component (`src/pages/entry/VidOxo01EntryPage/Page.tsx`) + `npm run pages:sync`:**
   - Named export `VidOxo01EntryPage` + `VID_OXO_01_ENTRY_PAGE_ID = 'vid-oxo-01'` + `export default VidOxo01EntryPage`.
   - Export `resolveTimedEntryPopupSettings`, `readSessionPopupDismissed`, `markSessionPopupDismissed`, `VID_OXO_01_POPUP_SESSION_KEY` matching `ChatsPage` & `InstagramEntryPage` 1:1.
   - Run `npm run pages:sync` to regenerate `src/generated/pages.{manifest,ui}.gen.ts` (`3 entry + 2 trg`).

### Phase 01 Verification Gate
- `npm run pages:sync` -> `Generated registries for 3 entry + 2 trg pages.`
- `npm run lint` (`app`, `functions`, `admin`) -> `0` TS errors.
- `npm test` -> all existing `157` tests pass (`0` regressions).
- `npm run build` + `npm run cf:build` -> pass cleanly.
- Update `003`, `004`, `005`, `project/changelog/phase-and-update-logs.md`, and `/MEMORY.md`.

---

## Phase 02 — Admin Numeric Hint Parity & Comprehensive Automated Tests

### Objectives & Exact Deliverables
1. **`VID-04` Fix in `admin/src/components/ConfigSection.tsx` (`getNumericRule`):**
   - Preserve exact `DelayMs` rule (`0..120000 ms.`), `site.defaultChatId`, and `profiles.apiTimeoutMs`.
   - Add dedicated bounds + non-ms hints for layout/count keys (`desktopColumns`/`tabletColumns` `1..6`, `mobileColumns` `1..4`, `contentWidthPercent` `50..100`, `maxWidthPx` `600..2400`, `videosPerPage` `1..100`), and change generic fallback on non-`DelayMs` `pages.*` numbers from `"Enter an integer between 0 and 120000 ms."` to `"Enter an integer between 0 and 120000."`.
   - Rebuild `admin/dist/*` via `npm run build:admin`.
2. **Automated Regression Tests (`VID-01`–`VID-04`):**
   - **`src/components/pageConfig.test.ts`:** Add `VidOxo01EntryPage/page.config.tsx` to pure-JSON zero-import/zero-JSX check, verify manifest 1:1 parity, clamping bounds, array item merge/fallback, and zero empty strings.
   - **`src/runner/entryRouting.test.ts`:** Verify `resolveEntryPageId('vid-oxo-01') === 'vid-oxo-01'`, `getEntryPageMeta('vid-oxo-01')`, `resolveTimedEntryPopupSettings` (`SYNC-01` master gate + clamping), and sessionStorage helpers (`ERR-VID-03`).
   - **`scripts/adminApp.test.ts`:** Verify `ConfigSection.tsx` numeric rules distinguish `*DelayMs` vs layout counts (`columns`, `Percent`, `maxWidthPx`, `videosPerPage`), verify `LivePreviewPane` auto-resolves `page:vid-oxo-01` -> `entry=vid-oxo-01`, and verify rebuilt `admin/dist/*` bundle parity.

### Phase 02 Verification Gate
- `npm run pages:sync && npm test && npm run lint && npm run cf:build:all` -> 100% pass (`>157` tests PASS, `0` TS errors, clean `dist/`, `.wrangler/functions-dist/`, `admin/dist/`, `manage/`).
- Update `003`, `004`, `005`, `project/changelog/phase-and-update-logs.md`, and `/MEMORY.md`.

---

## Phase 03 — Live Responsive Browser Audit, Admin Live-Edit Proof & Docs Sync

### Objectives & Exact Deliverables
1. **Live HTTP + Headless Chromium Playwright Audit (`http://localhost:3000`):**
   - Verify `GET /api/admin/schema` includes `'vid-oxo-01'` in `entryPageIds` & `manifests['vid-oxo-01']`, and Schema/Admin/Public leaf keys have **`0` drift**.
   - Verify `/?entry=vid-oxo-01` across all 4 breakpoints (`1440×900` 4-col, `1024×768` 3-col, `768×1024` 2-col, `390×844` 1-col):
     - `0` console errors, `0` console warnings, `0px` horizontal overflow (`scrollWidth <= innerWidth`).
     - Interactive checks: search query filtering, category nav filter, Favorites toggle, timed entry popup + `Escape` close + Accept routing to active target page.
   - Verify `/admin/` live (`1440×900` & `390×844`, Light & Dark):
     - Sidebar `Entry Pages` shows `VidOxo01EntryPage` cleanly.
     - Clicking `VidOxo01EntryPage` auto-loads `/?entry=vid-oxo-01` inside `LivePreviewPane`.
     - Editing `vid-oxo-01` theme/header/columns/videos via Admin UI saves (`200 OK`) and reflects live on `/?entry=vid-oxo-01`, then clean restore via `POST /api/admin/config/reset`.
2. **Documentation & Freeze Sync (`VID-05`):**
   - Update affected `docs/` guides (`docs/reference/configuration.md`, `docs/development/testing.md`, etc.), `project/`, `notes/VID-OXO-01-ENTRY-PAGE-UPDATE/{003,004,005}.md`, `notes/MANIFEST.md`, and `/MEMORY.md`.
   - Run final `npm run pages:sync && npm test && npm run lint && npm run cf:build:all` + `compile_applet` + `lint_applet`.
