# Advanced Usage & Extension Guide

How to extend the modular Entry / Runner / Target architecture while adhering to the page-isolation contract in `/AGENTS.md`.

---

## 1. Architectural Invariant: Page Component Isolation

- Never import UI primitives across pages (for example, `SupportPage` must not import from `src/components/entryPages/ChatsPage/`).
- Each page owns its own `<Page>/{layout,sections,ui}/` folder under `src/components/entryPages/` or `src/components/trgpages/`.
- Only `src/components/shared/` (`ErrorBoundary`) is shared across page boundaries.
- Target pages (`windowsLight`, `SupportPage`) and alternate entry pages (`InstagramEntryPage`, `WorkspacePage`) render without the Facebook `TopNav` (`showChatsTopNav` in `src/App.tsx`).

---

## 2. Adding a New Trigger-to-Target Route

To map a new UI interaction trigger to an existing `TrgRouteId`:

1. Add the trigger key and route target inside `ROUTING_CONFIG.triggerTargetMap` in `src/App.Config.ts`. Valid target values are restricted to `TRG_ROUTE_IDS`: `'support-help' | 'support-privacy' | 'support-account' | 'windows-light'`.
2. Call `onOpenEntryPopup('your-trigger-key')` from an Entry Page component.
3. `src/App.tsx` passes `'your-trigger-key'` through `resolveTargetByTrigger(sourceTrigger, appConfig.routing)`:
   - If `popup.enabled` is `true`, `EntryPopup` opens with that destination preselected.
   - If `popup.enabled` is `false`, `App.tsx` dispatches `SET_TRG_PAGE` and switches immediately to `activeView: 'support'`.

---

## 3. Adding a New Target Page (`src/trgpages/`)

Follow the exact registration chain used by `WindowsLightPage`:

1. Add a component page ID to `TRG_PAGE_IDS` and route ID(s) to `TRG_ROUTE_IDS` in `src/App.Config.ts`.
2. Add the page metadata entry to `TRG_PAGE_REGISTRY` in `src/trgCore/trgRouting.ts`.
3. Create an isolated component kit under `src/components/trgpages/<YourPage>/{ui,sections,trgPopup.tsx,index.ts}` and re-export it from `src/components/trgpages/index.ts`.
4. Create the page container in `src/trgpages/<YourPage>.tsx`, export `<YOUR>_TRG_PAGE_ID`, and re-export from `src/trgpages/index.ts`.
5. Register the asset bucket under `src/globalAsset/trgpages/<YourPage>/{photos,videos,audio}/` and `GLOBAL_ASSET_REGISTRY.trgpages` in `src/globalAsset/index.ts`.
6. Add a `case` branch for `<YOUR>_TRG_PAGE_ID` inside `TrgPageRenderer` (`src/trgCore/TrgPageRenderer.tsx`).

---

## 4. Customizing `windowsLight` Popups & Notice Models

`src/components/trgpages/windowsLight/` exposes two independent popup primitives and two notice models:
- **Popups (`trgPopup.tsx`):** `TopBannerTrgPopup` (`top-banner-popup`) and `MainDialogTrgPopup` (`main-dialog-popup`).
- **Notice Models (`sections/NoticeModels.tsx`):** `FloatingCardNoticeModel` (`floating-card-notice`, inline below `lg`, `fixed bottom-12 right-3` at `lg+`) and `BottomBarNoticeModel` (`bottom-bar-notice`, `fixed bottom-0` status strip).

All four components are controlled purely via props (`isOpen`, callbacks, `actionFeedback`, `overlapBanner`) inside `src/trgpages/windowsLight.tsx`, with interactive reopen recovery when both popups are closed.
