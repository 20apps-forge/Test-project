# `004-ERROR-HANDLING.md` — `WINDOWS-LIGHT-GLOBAL-ASSET-UPDATE`

## Error & Resilience Guards
1. **Favicon Unmount Restoration (`src/pages/trg/windowsLight/Page.tsx`):**
   - Captures previous `<link rel="icon">` `href` and `type` attributes before setting the `windowsLight` logo icon and restores them cleanly on component unmount.
2. **Built-in `globalAsset` Background + Fallback Guard (`src/pages/trg/windowsLight/Page.tsx` & `backgroundResolver.ts`):**
   - Seeds `LOCAL_BG_MODULES` with `GLOBAL_ASSET_REGISTRY.trgpages.windowsLight.photos.bg` alongside Vite's `import.meta.glob` so `resolveWindowsLightBackground` deterministically resolves `source: 'globalAsset-builtin'` in both browser and Node test runtimes while retaining `WINDOWS_LIGHT_FALLBACK_BG_URL` when `{}` is passed explicitly.
3. **Optional Navigation Callback Compatibility (`WindowsLightPageProps`, `BottomBarNoticeModelProps`, `SupportPageProps`):**
   - Keeps `onBackToEntry?: () => void` and `onSelectTrgPage?: (id: TrgPageId) => void` optional on component interfaces so `TrgPageRenderer` and callers remain type-safe after removing all back and cross-page routing buttons from `trgpages`.
