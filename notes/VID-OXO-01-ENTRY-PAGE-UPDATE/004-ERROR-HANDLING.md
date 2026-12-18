# 004 — Error Handling Specification (`VID-OXO-01-ENTRY-PAGE-UPDATE`)

- **Baseline Freeze:** `Baseline 65`
- **Track Scope:** `VID-01` – `VID-05`

---

## 1. Existing Active Error Guards Leveraged Automatically

| Guard Layer | Location | Behavior Active at Baseline 65 |
| :--- | :--- | :--- |
| **Manifest Codegen Guard** | `scripts/sync-pages.ts` & `src/core/pageManifest.ts:397-523` | Validates `schemaVersion`, `pageId` slug, `folderName`, unique `routeIds`, `meta`, `assets`, and rejects `__proto__`/`constructor`/`prototype` keys before writing `src/generated/pages.*.gen.ts`. |
| **Shape-Based API Patch Validator** | `src/App.Config.ts:1373-1381` -> `validateConfigPatchAgainstShape` | Validates incoming `PATCH /api/admin/config` payloads for any manifest-installed page against its manifest defaults, rejecting unknown keys, empty strings, non-finite numbers, and type mismatches with HTTP `400 INVALID_APP_CONFIG`. |
| **Runtime Config Merger** | `src/App.Config.ts:370-374` -> `resolveConfigFromShape` | Safely falls back to manifest defaults if DB/R2/KV contains corrupt or mismatched values without crashing React rendering. |
| **Page Component Error Boundary** | `src/components/shared/ErrorBoundary.tsx` | Isolates unexpected render exceptions inside any Entry Page without taking down the root SPA. |
| **Routing & Preview Fallback** | `src/runner/entryRouting.tsx` & `admin/src/components/LivePreviewPane.tsx` | Falls back safely to installed entry page manifests and valid preview routes if a URL parameter or route target is malformed. |

---

## 2. New Error Guards Planned for `VID-OXO-01-ENTRY-PAGE-UPDATE`

| Guard ID | Target File | Planned Error Guard / Fallback Behavior | Target Phase | Status |
| :--- | :--- | :--- | :---: | :---: |
| `ERR-VID-01` | `src/components/entryPages/VidOxo01EntryPage/page.config.tsx` | Clamp all numeric layout/count settings safely (`desktopColumns: 1..6`, `tabletColumns: 1..6`, `mobileColumns: 1..4`, `contentWidthPercent: 50..100`, `maxWidthPx: 600..2400`, `videosPerPage: 1..100`, `entryPopup.autoShowDelayMs: 0..120000`) and fall back gracefully on `NaN`/`Infinity` or non-plain objects. | Phase 01 | **Active** |
| `ERR-VID-02` | `src/components/entryPages/VidOxo01EntryPage/page.config.tsx` | Deep-validate/sanitize array entries (`topBar.links`, `navBar.items`, `videoGrid.videos`): non-array overrides revert to `base`, while partial/malformed items safely fill missing fields from sample defaults (`base[0]`) without crashing. | Phase 01 | **Active** |
| `ERR-VID-03` | `src/pages/entry/VidOxo01EntryPage/Page.tsx` | Guard `window.sessionStorage` access (`readSessionPopupDismissed` / `markSessionPopupDismissed`) inside `try/catch` for restricted/private browsers (`ERR-POP-03` parity). | Phase 01 | **Active** |
| `ERR-VID-04` | `src/components/entryPages/VidOxo01EntryPage/ui.tsx` | Safe thumbnail `<img onError>` fallback: if any Admin-configured or `picsum.photos` thumbnail URL fails to load, switch cleanly to a dark placeholder surface with zero broken image icons or layout shift (`16/9` preserved). | Phase 01 | **Active** |
| `ERR-VID-05` | `src/components/entryPages/VidOxo01EntryPage/sections.tsx` & `Page.tsx` | Safe empty-filter / empty-catalog UI state: when search, category filter, Favorites toggle, or `videos: []` yields 0 cards, show the config-driven `emptySearchMessage` + `resetFiltersLabel` button instead of an empty void. | Phase 01 | **Active** |
| `ERR-VID-06` | `admin/src/components/ConfigSection.tsx` | Prevent misleading `ms.` numeric validation error hints on non-delay page config fields (`columns` `1..6`, `contentWidthPercent` `50..100`, `maxWidthPx` `600..2400`, `videosPerPage` `1..100`, generic integer `0..120000`), avoiding invalid error messages during Admin form edits. | Phase 02 | **Active** |
