# 006 — Exact Code Patch Specification (`POPUP-SETTINGS-HYBRID-UPDATE`)

- **Locked Baseline:** `Baseline 58` (`notes/BASELINE/58_POST_CONFIG_SEPARATION_UX_BASELINE_FREEZE.md`)
- **Rule:** Every `BEFORE` snippet below is verified directly against the live `Baseline 58` source files on disk.

---

## Phase 01 — Schema, Pure-JSON Mergers, Mixed-Type Validators & Manifest Parity

### 1.1 `/src/App.Config.ts` (`PopupConfig`, `POPUP_CONFIG`, `resolveGlobalAppConfig`, `validateAppConfigPatch`)
- **Lines `108–114` & `181–187` (`BEFORE -> AFTER`):**
  ```ts
  // BEFORE
  export interface PopupConfig {
    enabled: boolean;
    autoShowOnEntry: boolean;
    autoShowDelayMs: number;
    continueLabel: string;
    showTargetSelector: boolean;
  }

  // AFTER
  export interface PopupConfig {
    enabled: boolean;
    autoShowOnEntry: boolean;
    autoShowDelayMs: number;
    continueLabel: string;
    cancelLabel: string;
    showTargetSelector: boolean;
    closeOnBackdropClick: boolean;
    backdropBlur: boolean;
    showCloseIcon: boolean;
    showOncePerSession: boolean;
  }

  export const POPUP_CONFIG: PopupConfig = {
    enabled: true,
    autoShowOnEntry: true,
    autoShowDelayMs: 2500,
    continueLabel: 'Continue',
    cancelLabel: 'Cancel',
    showTargetSelector: true,
    closeOnBackdropClick: false,
    backdropBlur: true,
    showCloseIcon: true,
    showOncePerSession: false,
  };
  ```
- **Lines `462–486` (`resolveGlobalAppConfig`) & `546–552` (`ALLOWED_POPUP_KEYS`) & `690–741` (`validateAppConfigPatch`):**
  - Add safe hydration and strict boolean / non-empty trimmed string checks for `cancelLabel`, `closeOnBackdropClick`, `backdropBlur`, `showCloseIcon`, and `showOncePerSession`.
- **Lines `1036–1049` (`validateAppPagesPatch` for `TRG_PAGE_IDS.windowsLight`):**
  - Replace text-only `validateSimpleSectionsPage(...)` with dedicated `validateWindowsLightPagePatch(rawPage, pageId)` that enforces `FORBIDDEN_MAP_KEYS` on `Object.keys(rawPage)`, validates `topBannerPopup` (`enabled: boolean` + non-empty strings), `mainDialogPopup` (`enabled: boolean`, `autoShowDelayMs: 0..120000` truncated integer, `confirmActionFeedback: boolean`, + non-empty strings), `floatingCardNotice` (`enabled: boolean` + non-empty strings), `bottomBarNotice` (text-only), and `emptyState` (`showReopenButton: boolean` + non-empty strings).

### 1.2 `/src/components/trgpages/windowsLight/page.config.tsx` & `/src/pages/trg/windowsLight/page.manifest.json`
- Add the following pure-JSON fields (with matching defaults in `page.manifest.json` and regenerated `src/generated/pages.manifest.gen.ts` via `npm run pages:sync`):
  - `topBannerPopup.enabled: boolean` (default `true`)
  - `mainDialogPopup.enabled: boolean` (default `true`)
  - `mainDialogPopup.autoShowDelayMs: number` (default `0`, `0..120000`)
  - `mainDialogPopup.confirmActionFeedback: boolean` (default `true`)
  - `floatingCardNotice.enabled: boolean` (default `true`)
  - `emptyState.showReopenButton: boolean` (default `true`)
- Update `resolveWindowsLightPageConfig()` with pure-JSON mixed-type section merger helper(s) validating booleans, integer `0..120000` delay truncation, and trimmed non-empty strings.

---

## Phase 02 — Global `EntryPopup` & Entry Pages Shared UX Behavior Wiring

### 2.1 `/src/runner/entryPopup.tsx`
- Extend `EntryPopupFeatureConfig` & `buildEntryPopupConfig()` to expose `cancelLabel`, `closeOnBackdropClick`, `backdropBlur`, and `showCloseIcon` (defaulting safely from `GLOBAL_APP_CONFIG.popup`).
- In `<EntryPopup />`:
  - Backdrop `<div>` applies `${config.backdropBlur ? 'backdrop-blur-[2px]' : ''}` and `onClick={(e) => { if (config.closeOnBackdropClick && e.target === e.currentTarget) onClose(); }}`.
  - Render top-right `<X />` button conditionally when `config.showCloseIcon` is `true`.
  - Render `{config.cancelLabel}` instead of hardcoded `"Cancel"` (always visible so dismissal is never blocked).

### 2.2 `/src/components/entryPages/{ChatsPage,InstagramEntryPage}/entryPopup.tsx`
- Add optional props `closeOnBackdropClick?: boolean` (default `false`), `backdropBlur?: boolean` (default `true` for ChatsPage / `false` or `popupConfig.backdropBlur` when passed), and `showCloseIcon?: boolean` (default `true`, for `ChatsEntryPopup`).
- Backdrop click triggers `onIgnore()` ONLY when `closeOnBackdropClick && event.target === event.currentTarget`.
- Keep `Escape` keydown listener and bottom `Ignore` button permanently active.

### 2.3 `/src/pages/entry/{ChatsPage,InstagramEntryPage}/Page.tsx`
- Export small pure/safe session helpers (or reuse inside each page): `readSessionPopupDismissed(storageKey)` / `markSessionPopupDismissed(storageKey)` wrapped in `try { ... } catch` (`ERR-POP-03`).
- When `popupConfig.showOncePerSession` is `true`:
  - Skip auto-show timer if `readSessionPopupDismissed(storageKey)` is already `'1'`.
  - Call `markSessionPopupDismissed(storageKey)` inside `handleIgnoreTimedPopup` & `handleAcceptTimedPopup`.
- Forward `closeOnBackdropClick={popupConfig.closeOnBackdropClick}`, `backdropBlur={popupConfig.backdropBlur}`, and `showCloseIcon={popupConfig.showCloseIcon}` to `<ChatsEntryPopup />` / `<InstagramEntryPopup />`.

---

## Phase 03 — Target Page `windowsLight` Per-Popup Controls & Shared `showCloseIcon` Wiring

### 3.1 `/src/App.tsx` & `/src/trgCore/TrgPageRenderer.tsx`
- Pass `popupConfig={appConfig.popup}` from `src/App.tsx:596` into `<TrgPageRenderer />`, and forward `popupConfig={props.popupConfig}` onto `<PageComponent ... />` in `src/trgCore/TrgPageRenderer.tsx:77–84`.

### 3.2 `/src/pages/trg/windowsLight/Page.tsx`
- Accept optional `popupConfig?: PopupConfig` on `WindowsLightPageProps` (default `GLOBAL_APP_CONFIG.popup`).
- Export `resolveWindowsLightPopupDefaults(pageConfig)` helper returning safe booleans & clamped non-negative `mainDialogDelayMs`.
- Initialize/sync:
  - `isTopBannerOpen` from `pageConfig.topBannerPopup.enabled`
  - `isFloatingNoticeOpen` from `pageConfig.floatingCardNotice.enabled`
  - `isMainDialogOpen`: immediately `true` if `enabled && delayMs === 0`, or opened via cleaned-up `window.setTimeout(..., delayMs)` if `enabled && delayMs > 0`, else `false`.
- In `handleDecision(decision)`: only display `actionFeedback` when `pageConfig.mainDialogPopup.confirmActionFeedback` is `true` (otherwise clear feedback).
- In `handleReopenAll()`: reopen only popups whose `enabled` flag is `true`.
- In empty-state card: render the `Reopen` button only when `pageConfig.emptyState.showReopenButton && (topBannerEnabled || mainDialogEnabled || floatingEnabled)`.
- Pass `showCloseIcon={popupConfig.showCloseIcon}` to `<TopBannerTrgPopup />`, `<MainDialogTrgPopup />`, and `<FloatingCardNoticeModel />` (note: `MainDialogTrgPopup` always keeps `Escape` & `Decline` active; `TopBannerTrgPopup` & `FloatingCardNoticeModel` keep close button controllable via `showCloseIcon` since `windowsLight` is a non-blocking visual mockup).

### 3.3 `/src/components/trgpages/windowsLight/{trgPopup.tsx,sections/NoticeModels.tsx}`
- Add optional `showCloseIcon?: boolean` (default `true`) prop on `TopBannerTrgPopup`, `MainDialogTrgPopup`, and `FloatingCardNoticeModel`.

---

## Phase 04 — Admin Control Center V2 Global Popup Sync, Tests, Docs & `Baseline 59` Freeze

### 4.1 `/admin/src/App.tsx`
- **Lines `404–417` (`globalTargetObj.popup`):**
  ```tsx
  popup: {
    enabled:
      typeof draftConfig.popup?.enabled === 'boolean'
        ? draftConfig.popup.enabled
        : true,
    continueLabel:
      typeof draftConfig.popup?.continueLabel === 'string'
        ? draftConfig.popup.continueLabel
        : 'Continue',
    cancelLabel:
      typeof draftConfig.popup?.cancelLabel === 'string'
        ? draftConfig.popup.cancelLabel
        : 'Cancel',
    showTargetSelector:
      typeof draftConfig.popup?.showTargetSelector === 'boolean'
        ? draftConfig.popup.showTargetSelector
        : true,
    closeOnBackdropClick:
      typeof draftConfig.popup?.closeOnBackdropClick === 'boolean'
        ? draftConfig.popup.closeOnBackdropClick
        : false,
    backdropBlur:
      typeof draftConfig.popup?.backdropBlur === 'boolean'
        ? draftConfig.popup.backdropBlur
        : true,
    showCloseIcon:
      typeof draftConfig.popup?.showCloseIcon === 'boolean'
        ? draftConfig.popup.showCloseIcon
        : true,
    showOncePerSession:
      typeof draftConfig.popup?.showOncePerSession === 'boolean'
        ? draftConfig.popup.showOncePerSession
        : false,
  }
  ```
- **Lines `519–523` (Scoped Save PATCH for `activeSection === 'global'`):** Include all 8 fields above (still excluding legacy `autoShowOnEntry` & `autoShowDelayMs`).
- **Lines `577` (`sectionLabels.popup`):** Update label to `'Shared Popup & Redirect Runner'`.
- Rebuild `admin/dist/*` via `npm run build:admin`, add regression tests in `scripts/adminApp.test.ts`, synchronize `docs/`, `project/`, `notes/`, and `/MEMORY.md`, and freeze **`Baseline 59`**.
