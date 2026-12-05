# Advanced Usage & Extension Guide

How to extend the modular Entry / Runner / Target architecture while adhering to the page-isolation contract in `/AGENTS.md`.

---

## 1. Architectural Invariant: Page Component Isolation

- Never import UI primitives across pages (for example, `SupportPage` must not import from `src/components/entryPages/ChatsPage/`).
- Each page owns its own `<Page>/{layout,sections,ui}/` folder under `src/components/entryPages/` or `src/components/trgpages/`.
- Only `src/components/shared/` (`ErrorBoundary`, `MainLayout`) is shared across page boundaries.
- Target pages (`windowsLight`, `SupportPage`) and alternate entry pages (`InstagramEntryPage`) render without the Facebook `TopNav` (`showChatsTopNav` in `src/App.tsx`).

---

## 2. Adding a New Trigger-to-Target Route

To map a new UI interaction trigger to an existing `TrgRouteId`:

1. Add the trigger key and route target inside `ROUTING_CONFIG.triggerTargetMap` in `src/App.Config.ts`. Valid target values are restricted to `TRG_ROUTE_IDS`: `'support-help' | 'support-privacy' | 'support-account' | 'windows-light'`.
2. Call `onOpenEntryPopup('your-trigger-key')` from an Entry Page component.
3. `src/App.tsx` passes `'your-trigger-key'` through `resolveTargetByTrigger(sourceTrigger, appConfig.routing)`:
   - If `popup.enabled` is `true`, `EntryPopup` opens with that destination preselected.
   - If `popup.enabled` is `false`, `App.tsx` dispatches `SET_TRG_PAGE` and switches immediately to `activeView: 'support'`.

---

## 3. Adding a New Target Page (`src/pages/trg/`)

Follow the manifest-driven package registration chain (`npm run pages:sync`):

1. Create `src/pages/trg/<YourPage>/page.manifest.json` (`group: "trg"`, unique `pageId` and `routeIds`, `meta`, `assets`, and default `config`) and `src/pages/trg/<YourPage>/Page.tsx` (with both named export and `export default`).
2. Optionally create an isolated component kit under `src/components/trgpages/<YourPage>/{ui,sections,trgPopup.tsx,page.config.tsx,index.ts}` and re-export it from `src/components/trgpages/index.ts`.
3. Optionally register static media under `src/globalAsset/trgpages/<YourPage>/{photos,videos,audio}/` and `GLOBAL_ASSET_REGISTRY.trgpages` in `src/globalAsset/index.ts`.
4. Run `npm run pages:sync` to regenerate `src/generated/pages.manifest.gen.ts` and `src/generated/pages.ui.gen.ts` (`TRG_PAGE_REGISTRY` and `TrgPageRenderer` automatically discover and render the new target page without manual switch/case edits).

---

## 4. Customizing `windowsLight` Popups & Notice Models

`src/components/trgpages/windowsLight/` exposes two independent popup primitives and two notice models:
- **Popups (`trgPopup.tsx`):** `TopBannerTrgPopup` (`top-banner-popup`) and `MainDialogTrgPopup` (`main-dialog-popup`).
- **Notice Models (`sections/NoticeModels.tsx`):** `FloatingCardNoticeModel` (`floating-card-notice`, fixed `bottom-11 right-3 z-40` across all viewports) and `BottomBarNoticeModel` (`bottom-bar-notice`, `fixed bottom-0` read-only status strip).

All four components are controlled purely via props (`isOpen`, callbacks, `actionFeedback`, `overlapBanner`) inside `src/trgpages/windowsLight.tsx`, with interactive reopen recovery when both popups are closed.
