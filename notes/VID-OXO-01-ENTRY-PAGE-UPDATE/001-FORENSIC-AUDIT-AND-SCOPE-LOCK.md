# 001 — Source-Verified Forensic Audit & Strict Scope Lock (`VID-OXO-01-ENTRY-PAGE-UPDATE`)

- **Matched Baseline Freeze:** `Baseline 65` (`notes/BASELINE/65_PRE_VID_OXO_01_ENTRY_PAGE_BASELINE_FREEZE.md`)
- **Reference Design Asset:** `public/assets/aistudio/vedio-pages_1a26b014.html` (`386` lines, SHA-256 `1a26b014e3c025e7`)
- **Target Page Slug & Folder:** `pageId: "vid-oxo-01"`, `group: "entry"`, `folderName: "VidOxo01EntryPage"`, `routeIds: ["vid-oxo-01"]`
- **Implementation Status:** **`0 / 3` Phases Implemented (Plan-Only Frozen)**

---

## 1. Source-Verified Forensic Findings (`VID-01` – `VID-05`)

### `VID-01` [High] — Missing `vid-oxo-01` Entry Package & Non-Compliant HTML Reference Primitives
- **Exact Proof in Repository:**
  - `src/pages/entry/` only has `ChatsPage/` (`facebook-messenger`) and `InstagramEntryPage/` (`instagram-direct`), reflected in `src/generated/pages.manifest.gen.ts:462`:
    ```ts
    export const INSTALLED_ENTRY_PAGE_IDS: readonly string[] = ["facebook-messenger","instagram-direct"];
    ```
  - `public/assets/aistudio/vedio-pages_1a26b014.html` cannot be embedded raw because:
    - Lines `7–8` load external CDN FontAwesome (`https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css`), violating the framework `lucide-react` icon mandate.
    - Lines `319–383` use an inline `<script>` + `Math.random()` to generate `24` ephemeral cards, leaving zero Admin/DB control over card titles, channels, views, durations, thumbnails, themes, layout columns, header controls, or click routing.
    - Lines `259–309` & `286` hardcode static links/labels (`SPICEVIDS`, `KI Porn`, `PORN VIDEOS`, `PORNSTARS`, `SEX TREFFEN`).
- **Required Production Solution:**
  - Create a full config-driven React Entry Package (`src/pages/entry/VidOxo01EntryPage/{page.manifest.json,Page.tsx}` + `src/components/entryPages/VidOxo01EntryPage/{page.config.tsx,ui.tsx,sections.tsx,entryPopup.tsx,index.ts}`) using `lucide-react` icons, deterministic default video catalog, clean neutral/creator default labels, and 100% Admin-editable fields for EVERY visual section (`theme`, `layout`, `topBar`, `header`, `navBar`, `videoGrid`, `entryPopup`).

### `VID-02` [Medium] — Generic Manifest & Shape Validator Constraints Must Be Respected for Full Config Freedom
- **Exact Proof in `src/core/pageManifest.ts`:**
  - Lines `293–302` (`validateConfigPatchAgainstShape`) & lines `130–136` (`resolveConfigFromShape`) reject any empty string `""` (`if (typeof rawVal !== 'string' || !rawVal.trim())`). Using empty strings to hide badges, top bars, or promo buttons will return HTTP `400 INVALID_APP_CONFIG`.
  - Lines `269–288` validate every object element inside arrays (`videos`, `topBar.links`, `navBar.items`) strictly against `baseVal[0]`. Therefore, every array in `page.manifest.json` MUST define a complete sample object at index `0` containing all supported properties.
  - Lines `138–143` & `304–313` only check `Number.isFinite(rawVal)` for generic numeric fields — layout counts (`desktopColumns`, `tabletColumns`, `mobileColumns`, `contentWidthPercent`, `maxWidthPx`, `videosPerPage`) and popup delays (`autoShowDelayMs`) require explicit safe range clamping in `page.config.tsx` (`resolveVidOxo01PageConfig`) so extreme numbers cannot break CSS grid rendering or timers.
  - `src/components/pageConfig.test.ts:35-60` strictly enforces that every `page.config.tsx` has **zero `import` statements, zero JSX markup, and zero `window`/`document` refs**.

### `VID-03` [Medium] — Mandatory Entry Page Popup, Routing & Dismiss Policy Parity
- **Exact Proof in `src/pages/entry/ChatsPage/Page.tsx:25-82` & `InstagramEntryPage/Page.tsx:28-85,129-193`:**
  - Existing Entry Pages integrate tightly with Global Config:
    - `resolveTimedEntryPopupSettings()` enforces `popupConfig.enabled && (entryPopup?.enabled ?? true)` (`SYNC-01`).
    - `onAcceptTimedEntryPopup` routes directly to `appConfig.routing.activeTrgPageId` (`SYNC-03`), while card/header/nav triggers invoke `onOpenEntryPopup(trigger)` (`triggerTargetMap`).
    - `resolvePopupDismissPolicy(popupConfig)` enforces `lockPopup`, `closeOnBackdropClick`, `showCloseIcon`, `showIgnoreButton`, `allowEscapeClose`, plus `backdropBlur` and `showOncePerSession` (`sessionStorage` guarded with `try/catch`).
  - `src/App.tsx:556` mounts `<TopNav />` only when `state.activeEntryPageId === ENTRY_PAGE_IDS.chats`, giving `vid-oxo-01` full-viewport layout freedom automatically once `VidOxo01EntryPage` is registered.
  - `admin/src/components/Sidebar.tsx:88` displays `manifest.folderName` (`VidOxo01EntryPage`), and `admin/src/components/LivePreviewPane.tsx:40-44` automatically resolves `page:vid-oxo-01` -> `?entry=vid-oxo-01`.

### `VID-04` [Medium] — Admin `ConfigSection.tsx` Numeric Hint Mislabels Non-Delay `pages.*` Numbers as `ms.`
- **Exact Proof in `admin/src/components/ConfigSection.tsx:122-129`:**
  ```ts
  if (leafKey.endsWith('DelayMs') || pathStr.startsWith('pages.')) {
    return {
      min: 0,
      max: 120000,
      integer: true,
      hint: 'Enter an integer between 0 and 120000 ms.',
    };
  }
  ```
  - Every numeric field under `pages.vid-oxo-01.*` (`desktopColumns`, `tabletColumns`, `mobileColumns`, `contentWidthPercent`, `maxWidthPx`, `videosPerPage`) triggers the `0 and 120000 ms.` hint even though only `*DelayMs` fields are milliseconds!
  - Adding clean field-aware rules for `desktopColumns`/`tabletColumns`/`mobileColumns` (`1..6`), `contentWidthPercent` (`50..100`), `maxWidthPx` (`600..2400`), `videosPerPage` (`1..100`), and generic non-Delay integers (`0..120000` without misleading `ms.`) keeps `pages.*` editing crisp and intuitive across Admin V2.

### `VID-05` [Low] — Automated Test Coverage, Responsive Browser Audit & Documentation Sync
- **Exact Proof:**
  - `src/components/pageConfig.test.ts` covers only 4 page configs; `src/runner/entryRouting.test.ts` covers only `ChatsPage` & `InstagramEntryPage`; `scripts/adminApp.test.ts` has no test asserting non-`DelayMs` page numeric rules or `vid-oxo-01` preview resolution.
  - `docs/` and `MEMORY.md` currently document `2 entry + 2 trg` pages (`4` total); once `vid-oxo-01` is implemented and live-verified, they must reflect `3 entry + 2 trg` (`5` total) with exact verified test counts.

---

## 2. Strict Per-Phase Scope Lock Matrix

| Phase | Target Findings | **Allowed Files (Write Scope)** | **Explicitly Forbidden (Zero-Touch)** |
| :--- | :---: | :--- | :--- |
| **Phase 01** | `VID-01`, `VID-02`, `VID-03` *(page side)* | `src/components/entryPages/VidOxo01EntryPage/{page.config.tsx,ui.tsx,sections.tsx,entryPopup.tsx,index.ts}`, `src/pages/entry/VidOxo01EntryPage/{page.manifest.json,Page.tsx}`, `src/generated/pages.{manifest,ui}.gen.ts` *(via `npm run pages:sync`)*, `notes/VID-OXO-01-ENTRY-PAGE-UPDATE/{003,004,005}.md`, `project/**`, `/MEMORY.md` | `admin/**`, `manage/**`, `server.ts`, `functions/**`, `migrations/**`, `src/App.Config.ts`, `src/App.tsx`, `ChatsPage/**`, `InstagramEntryPage/**`, `SupportPage/**`, `windowsLight/**` |
| **Phase 02** | `VID-03` *(test parity)*, `VID-04` | `admin/src/components/ConfigSection.tsx`, `admin/dist/*` *(via `npm run build:admin`)*, `src/components/pageConfig.test.ts`, `src/runner/entryRouting.test.ts`, `scripts/adminApp.test.ts`, `notes/VID-OXO-01-ENTRY-PAGE-UPDATE/{003,004,005}.md`, `project/**`, `/MEMORY.md` | `src/pages/**`, `src/components/entryPages/VidOxo01EntryPage/**`, `manage/**`, `server.ts`, `functions/**`, `migrations/**`, `src/App.Config.ts` |
| **Phase 03** | `VID-05` | Verification only + `docs/**`, `project/**`, `notes/VID-OXO-01-ENTRY-PAGE-UPDATE/{003,004,005}.md`, `notes/MANIFEST.md`, `/MEMORY.md` *(test expansion only if live browser audit reveals a scoped defect inside Phase 01–02 files)* | `src/App.Config.ts`, `manage/**`, `server.ts`, `functions/**`, `migrations/**`, existing `ChatsPage` / `InstagramEntryPage` / `SupportPage` / `windowsLight` |
