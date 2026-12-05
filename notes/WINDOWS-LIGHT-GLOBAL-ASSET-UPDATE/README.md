# `notes/WINDOWS-LIGHT-GLOBAL-ASSET-UPDATE/` — `windowsLight` GlobalAsset Media & Target Navigation Removal Track

## Why This Folder Exists
Holds the Baseline 45-locked Scope Lock, implementation plan, completion log, error-handling notes, and actual status for:
1. Downloading the `windowsLight` background image (`bg.png`) from `WINDOWS_LIGHT_FALLBACK_BG_URL` (`https://res.cloudinary.com/qunqg4us/image/upload/f_auto/q_auto/f24.png`) into `src/globalAsset/trgpages/windowsLight/photos/bg.png` and loading it via `GLOBAL_ASSET_REGISTRY` and `resolveWindowsLightBackground`.
2. Creating brand logo and popup icon assets (`logo.png`, `icon.svg`, `device.svg`, `shield.svg`, `lock.svg`, `close.svg`, `reopen.svg`) inside `src/globalAsset/trgpages/windowsLight/photos/` and loading them across the `windowsLight` page favicon (`<link rel="icon">`), `MainDialogTrgPopup`, `TopBannerTrgPopup`, and `FloatingCardNoticeModel`.
3. Removing back buttons and cross-page routing buttons/URLs (such as the `"General Support"` / `"Back"` buttons in `BottomBarNoticeModel` and the `"Back to Entry"` / target switcher tabs in `SupportPage`) from `trgpages`.

## When To Use This Folder
- Before modifying `src/globalAsset/`, `src/pages/trg/windowsLight/`, `src/components/trgpages/windowsLight/`, or `src/pages/trg/SupportPage/`.
- After verifying `npm run pages:sync`, `npm test`, `npm run lint`, `npm run build`, and Playwright UI checks.
