# `001-FORENSIC-AUDIT-AND-SCOPE-LOCK.md` — `windowsLight` GlobalAsset Media & Target Navigation Removal

## 1. Baseline & Forensic Findings (`Baseline 45`)
1. **`WL-ASSET-01` — Background Image in `src/globalAsset/trgpages/windowsLight/photos/bg.png`:**
   - Currently `src/globalAsset/trgpages/windowsLight/photos/` only contains `.gitkeep`, and `GLOBAL_ASSET_REGISTRY.trgpages.windowsLight.photos` is `{}`.
   - As a result, `WindowsLightPage` (`src/pages/trg/windowsLight/Page.tsx`) falls back to the remote URL `https://res.cloudinary.com/qunqg4us/image/upload/f_auto/q_auto/f24.png` (`data-bg-source="remote-fallback"`).
   - **Plan:** Download `https://res.cloudinary.com/qunqg4us/image/upload/f_auto/q_auto/f24.png` directly to `src/globalAsset/trgpages/windowsLight/photos/bg.png`, register `bg` in `GLOBAL_ASSET_REGISTRY.trgpages.windowsLight.photos` and `src/pages/trg/windowsLight/page.manifest.json`, and ensure `WindowsLightPage` resolves `bg.png` from `globalAsset` (`data-bg-source="globalAsset-builtin"`).

2. **`WL-ASSET-02` — Brand Logo (`logo.png` & `icon.svg`) & Page Favicon:**
   - Currently `WindowsLightPage` does not set `<link rel="icon">` when active (unlike `ChatsPage`), and uses `lucide-react` `<Layers />` in `MainDialogTrgPopup` footer and `FloatingCardNoticeModel`.
   - **Plan:** Generate `src/globalAsset/trgpages/windowsLight/photos/logo.png` and `src/globalAsset/trgpages/windowsLight/photos/icon.svg`, register them in `GLOBAL_ASSET_REGISTRY.trgpages.windowsLight.photos` (`logo`, `icon`), set `<link rel="icon">` in `WindowsLightPage` `useEffect` (with clean unmount restoration), and load the brand icon from `globalAsset` inside `MainDialogTrgPopup` (header & footer) and `FloatingCardNoticeModel`.

3. **`WL-ASSET-03` — Popup Icons Loaded from `src/globalAsset/trgpages/windowsLight/photos/`:**
   - Currently `MainDialogTrgPopup` (`src/components/trgpages/windowsLight/trgPopup.tsx`), `TopBannerTrgPopup`, `FloatingCardNoticeModel` (`src/components/trgpages/windowsLight/sections/NoticeModels.tsx`), and `WindowsLightPage` (`src/pages/trg/windowsLight/Page.tsx`) render `lucide-react` icons (`Monitor`, `SlidersHorizontal`, `CheckCircle2`, `Layers`, `X`, `RotateCcw`).
   - **Plan:** Add `device.svg`, `shield.svg`, `lock.svg`, `close.svg`, and `reopen.svg` inside `src/globalAsset/trgpages/windowsLight/photos/`, register them in `GLOBAL_ASSET_REGISTRY.trgpages.windowsLight.photos` and `src/pages/trg/windowsLight/page.manifest.json`, and render all popup/card icons via `<img>` from `GLOBAL_ASSET_REGISTRY.trgpages.windowsLight.photos`.

4. **`TRG-NAV-01` — Remove Back & Cross-Page Routing Buttons from `trgpages`:**
   - Currently `BottomBarNoticeModel` (`src/components/trgpages/windowsLight/sections/NoticeModels.tsx`) renders a `"General Support"` cross-target routing button (`secondaryTargetLabel` / `onSelectSecondaryTarget`) and a `"Back"` button (`onBackToEntry`), and `SupportPage` (`src/pages/trg/SupportPage/Page.tsx`) renders a `"Back to Entry"` button and target route switcher tabs (`TRG_PAGE_LIST`).
   - **Plan:** Remove the `"General Support"` and `"Back"` buttons from `BottomBarNoticeModel` & `WindowsLightPage`, and remove the `"Back to Entry"` button and cross-page switcher tabs from `SupportPage/Page.tsx` while keeping `onBackToEntry` / `onSelectTrgPage` props optional for `TrgPageRenderer` type compatibility and preserving `page.config.tsx` / `page.manifest.json` config fields so existing config schema tests remain 100% intact.

5. **`WL-LAYOUT-01` — Keep `FloatingCardNoticeModel` Fixed at Bottom-Right Across All Screen Sizes:**
   - Currently `FloatingCardNoticeModel` (`src/components/trgpages/windowsLight/sections/NoticeModels.tsx`) uses `relative w-full max-w-[460px] lg:fixed lg:bottom-[50px] lg:right-4 lg:w-[228px]` and switches from centered `flex-col` to a full-width horizontal row below the main popup whenever the viewport width is `< 1024px` (`lg`).
   - **Plan:** Make `FloatingCardNoticeModel` always `fixed bottom-[46px] right-3 sm:bottom-[50px] sm:right-4 w-[196px] sm:w-[228px]` with centered `flex-col items-center text-center` layout and `absolute top-1.5 right-1.5` close button on all screen sizes so its design never breaks or drops below the main popup.

---

## 2. Strict Scope Lock
- **In-Scope Files Only:**
  - `src/globalAsset/trgpages/windowsLight/photos/{bg.png,logo.png,icon.svg,device.svg,shield.svg,lock.svg,close.svg,reopen.svg}`
  - `src/globalAsset/index.ts` & `src/globalAsset/globalAsset.test.ts`
  - `src/pages/trg/windowsLight/Page.tsx` & `src/pages/trg/windowsLight/page.manifest.json`
  - `src/components/trgpages/windowsLight/trgPopup.tsx`
  - `src/components/trgpages/windowsLight/sections/NoticeModels.tsx`
  - `src/components/trgpages/windowsLight/windowsLight.test.ts`
  - `src/pages/trg/SupportPage/Page.tsx`
  - `src/generated/pages.manifest.gen.ts` (via `npm run pages:sync`)
  - Documentation & notes sync (`notes/`, `project/`, `docs/`)
- **Out-of-Scope (Must Remain Untouched):**
  - `src/pages/entry/**`, `src/components/entryPages/**`, `admin/**`, `manage/**`, `server.ts`, `functions/**`.
