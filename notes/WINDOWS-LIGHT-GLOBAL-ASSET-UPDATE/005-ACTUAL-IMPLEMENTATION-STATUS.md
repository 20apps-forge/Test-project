# `005-ACTUAL-IMPLEMENTATION-STATUS.md` — `WINDOWS-LIGHT-GLOBAL-ASSET-UPDATE`

## Verified Working Runtime Behavior (`2026-12-04`)
1. **`windowsLight` Local Background Asset (`bg.png`):**
   - Downloaded directly from `https://res.cloudinary.com/qunqg4us/image/upload/f_auto/q_auto/f24.png` (`94,857` bytes, `1906x946` PNG) to `src/globalAsset/trgpages/windowsLight/photos/bg.png`.
   - Registered in `GLOBAL_ASSET_REGISTRY.trgpages.windowsLight.photos.bg` and `src/pages/trg/windowsLight/page.manifest.json`.
   - `WindowsLightPage` (`src/pages/trg/windowsLight/Page.tsx`) resolves `bg.png` from `globalAsset` (`data-bg-source="globalAsset-builtin"`).
2. **`windowsLight` Brand Logo (`logo.png` & `icon.svg`) & Favicon:**
   - Stored in `src/globalAsset/trgpages/windowsLight/photos/logo.png` and `src/globalAsset/trgpages/windowsLight/photos/icon.svg` and registered in `GLOBAL_ASSET_REGISTRY.trgpages.windowsLight.photos`.
   - `WindowsLightPage` sets `<link rel="icon">` to `/src/globalAsset/trgpages/windowsLight/photos/icon.svg` on mount and restores the previous favicon on unmount.
   - `TopBannerTrgPopup`, `MainDialogTrgPopup` (header & footer), and `FloatingCardNoticeModel` load their brand/logo icons from `GLOBAL_ASSET_REGISTRY.trgpages.windowsLight.photos`.
3. **`windowsLight` Popup Icons (`device.svg`, `shield.svg`, `lock.svg`, `close.svg`, `reopen.svg`):**
   - Stored in `src/globalAsset/trgpages/windowsLight/photos/` and registered in `GLOBAL_ASSET_REGISTRY.trgpages.windowsLight.photos`.
   - Every icon in `TopBannerTrgPopup`, `MainDialogTrgPopup`, `FloatingCardNoticeModel`, and `WindowsLightPage` is loaded via `<img>` from `globalAsset` (`0` `lucide-react` imports in `windowsLight`).
4. **Target Pages (`trgpages`) Navigation Button Removal:**
   - `BottomBarNoticeModel` & `WindowsLightPage` render only the status notice text with `0` back or cross-target (`General Support`) routing buttons.
   - `SupportPage` renders the read-only support overview without a `"Back to Entry"` button or cross-page route switcher tabs.
5. **Bottom-Right `FloatingCardNoticeModel` Fixed Across All Screen Sizes:**
   - `FloatingCardNoticeModel` remains `fixed bottom-[46px] right-3 sm:bottom-[50px] sm:right-4 w-[196px] sm:w-[228px]` with centered `flex-col items-center text-center` layout and `absolute top-1.5 right-1.5` close button across all viewport widths (`1440px`, `900px` split preview, and `390px` mobile).
