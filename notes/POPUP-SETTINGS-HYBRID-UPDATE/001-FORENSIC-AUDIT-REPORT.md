# 001 — Forensic Audit Report & Exact Scope Locks (`POPUP-SETTINGS-HYBRID-UPDATE`)

- **Audit Date:** `2026-12-15`
- **Locked Starting Baseline:** [`../BASELINE/58_POST_CONFIG_SEPARATION_UX_BASELINE_FREEZE.md`](../BASELINE/58_POST_CONFIG_SEPARATION_UX_BASELINE_FREEZE.md) (**`Baseline 58`** — `650` workspace files, `134/134` tests PASS across `16` suites, `0` TS errors across `app`/`functions`/`admin`, `cf:build:all` PASS, `0` drift on disk)
- **Audit Method:** 100% direct source-code inspection across `src/App.Config.ts`, `src/runner/entryPopup.tsx`, `src/pages/entry/{ChatsPage,InstagramEntryPage}/Page.tsx`, `src/components/entryPages/{ChatsPage,InstagramEntryPage}/entryPopup.tsx`, `src/App.tsx`, `src/trgCore/TrgPageRenderer.tsx`, `src/pages/trg/windowsLight/{Page.tsx,page.manifest.json}`, `src/components/trgpages/windowsLight/{page.config.tsx,trgPopup.tsx,sections/NoticeModels.tsx}`, and `admin/src/App.tsx`.

---

## 1. Executive Architectural Summary (Hybrid Popup Settings Contract)

Following **`CONFIG-SEPARATION-UX-UPDATE`** (`Baseline 58`), per-entry timed popup scheduling (`enabled`, `autoShowOnEntry`, `autoShowDelayMs`) is cleanly isolated per Entry Page, and `Global App Config` is separated from `Chat & Profile Defaults`.

To provide **compact, safe, accessible popup customization** across both Entry and Target pages without re-introducing global/page confusion or browser-trapping anti-patterns, this update implements a **Hybrid Model**:
1. **Global Shared Popup Behavior Defaults (`GLOBAL_APP_CONFIG.popup`):** Universal UX settings that apply consistently across popups (`cancelLabel`, `closeOnBackdropClick`, `backdropBlur`, `showCloseIcon`, `showOncePerSession`), while always preserving clear user dismissal (`Ignore` / `Cancel` / `Decline` buttons and `Escape` key).
2. **Per-Page Target Popup Controls (`pages['windows-light-page']`):** Target-specific controls that exist only on `windowsLight` (`topBannerPopup.enabled`, `mainDialogPopup.enabled`, `mainDialogPopup.autoShowDelayMs`, `mainDialogPopup.confirmActionFeedback`, `floatingCardNotice.enabled`, `emptyState.showReopenButton`).

---

## 2. Verified Forensic Findings (`POP-01` – `POP-04`)

### Finding `POP-01`: `PopupConfig` & `EntryPopup` Lack Universal Shared Popup UX Defaults
- **Severity:** Enhancement / Config Completeness (`Global Schema`)
- **Verified Files & Line Proof (`Baseline 58`):**
  - `src/App.Config.ts:108–114` (`PopupConfig`), `181–187` (`POPUP_CONFIG`), `462–486` (`resolveGlobalAppConfig`), `546–552` (`ALLOWED_POPUP_KEYS`), `690–741` (`validateAppConfigPatch`)
  - `src/runner/entryPopup.tsx:16–23`, `47–56`, `105–180`
- **Verified `BEFORE` Proof (`src/App.Config.ts:108–114`, `181–187`):**
  ```ts
  export interface PopupConfig {
    enabled: boolean;
    autoShowOnEntry: boolean;
    autoShowDelayMs: number;
    continueLabel: string;
    showTargetSelector: boolean;
  }

  export const POPUP_CONFIG: PopupConfig = {
    enabled: true,
    autoShowOnEntry: true,
    autoShowDelayMs: 2500,
    continueLabel: 'Continue',
    showTargetSelector: true,
  };
  ```
- **Verified `BEFORE` Proof (`src/runner/entryPopup.tsx:174–180`):**
  ```tsx
  <button
    type="button"
    onClick={onClose}
    className="px-4 py-2 rounded-full bg-white border border-gray-200 hover:bg-gray-100 text-xs font-semibold text-gray-700 cursor-pointer transition-colors"
  >
    Cancel
  </button>
  ```
- **Root Gap:** `"Cancel"` is hardcoded, and universal popup presentation/dismissal preferences (`closeOnBackdropClick`, `backdropBlur`, `showCloseIcon`, `showOncePerSession`) cannot be configured once globally.

---

### Finding `POP-02`: Entry Pages & Entry Popups Do Not Consume Shared Global Popup UX Flags
- **Severity:** Runtime Parity (`Entry Pages Layer`)
- **Verified Files & Line Proof (`Baseline 58`):**
  - `src/components/entryPages/ChatsPage/entryPopup.tsx:5–17`, `38–58`
  - `src/components/entryPages/InstagramEntryPage/entryPopup.tsx:7–19`, `35–42`
  - `src/pages/entry/ChatsPage/Page.tsx:138–177`, `231–236`
  - `src/pages/entry/InstagramEntryPage/Page.tsx:94–131`, `375–380`
- **Verified `BEFORE` Proof (`src/components/entryPages/ChatsPage/entryPopup.tsx:39–57`):**
  ```tsx
  <div
    role="dialog"
    aria-modal="true"
    aria-labelledby="chats-entry-popup-logo"
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4"
  >
    ...
      <button type="button" onClick={onIgnore} aria-label={config.closeAriaLabel} ...>
        <X className="w-4 h-4" />
      </button>
  ```
- **Verified `BEFORE` Proof (`src/pages/entry/ChatsPage/Page.tsx:231–236`):**
  ```tsx
  <ChatsEntryPopup
    isOpen={isTimedPopupOpen}
    config={pageConfig.entryPopup}
    onAccept={handleAcceptTimedPopup}
    onIgnore={handleIgnoreTimedPopup}
  />
  ```
- **Root Gap:**
  1. `ChatsEntryPopup` & `InstagramEntryPopup` do not receive global `closeOnBackdropClick`, `backdropBlur`, or `showCloseIcon` props.
  2. Neither `ChatsPage` nor `InstagramEntryPage` checks `popupConfig.showOncePerSession` via a safe `sessionStorage` guard, so reloading/remounting within the same tab session always re-triggers timed entry popups even if the operator enabled once-per-session behavior.
  3. Notice: `Escape` key and the explicit `Ignore` button MUST always remain enabled regardless of `showCloseIcon` so users always retain clean dismissal.

---

### Finding `POP-03`: `windowsLight` Target Page Has Zero Per-Popup Visibility, Delay, Feedback, or Reopen Config Controls
- **Severity:** Target Page Config Completeness (`windowsLight` Layer)
- **Verified Files & Line Proof (`Baseline 58`):**
  - `src/components/trgpages/windowsLight/page.config.tsx:9–99`, `105–158` (`mergeTextSection` only)
  - `src/pages/trg/windowsLight/page.manifest.json:28–61` (text-only `config`)
  - `src/App.Config.ts:1036–1049` (uses `validateSimpleSectionsPage` — rejects any boolean or number field!)
  - `src/trgCore/TrgPageRenderer.tsx:9–19`, `77–84` (does not pass `popupConfig` to target pages)
  - `src/App.tsx:596–609` (does not pass `popupConfig={appConfig.popup}` to `TrgPageRenderer`)
  - `src/pages/trg/windowsLight/Page.tsx:40–47`, `86–101`, `121–171` (always opens all 3 popups immediately at `0ms` with hardcoded `useState(true)` and always displays `Reopen`)
  - `src/components/trgpages/windowsLight/trgPopup.tsx:31–44`, `67–83`, `95–115`, `162–176`
  - `src/components/trgpages/windowsLight/sections/NoticeModels.tsx:30–66`
- **Verified `BEFORE` Proof (`src/pages/trg/windowsLight/Page.tsx:43–46`):**
  ```tsx
  const [isTopBannerOpen, setIsTopBannerOpen] = useState(true);
  const [isMainDialogOpen, setIsMainDialogOpen] = useState(true);
  const [isFloatingNoticeOpen, setIsFloatingNoticeOpen] = useState(true);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  ```
- **Verified `BEFORE` Proof (`src/App.Config.ts:1036–1049`):**
  ```ts
  } else if (pageId === TRG_PAGE_IDS.windowsLight) {
    const res = validateSimpleSectionsPage(
      rawPage,
      {
        topBannerPopup: WINDOWS_LIGHT_PAGE_CONFIG.topBannerPopup,
        mainDialogPopup: WINDOWS_LIGHT_PAGE_CONFIG.mainDialogPopup,
        floatingCardNotice: WINDOWS_LIGHT_PAGE_CONFIG.floatingCardNotice,
        bottomBarNotice: WINDOWS_LIGHT_PAGE_CONFIG.bottomBarNotice,
        emptyState: WINDOWS_LIGHT_PAGE_CONFIG.emptyState,
      },
      pageId
    );
  ```
- **Root Gap:** Operators cannot enable/disable `topBannerPopup`, `mainDialogPopup`, or `floatingCardNotice` individually, cannot delay `mainDialogPopup` (`autoShowDelayMs`), cannot toggle `confirmActionFeedback` or `emptyState.showReopenButton`, and `windowsLight` does not respect the shared `showCloseIcon` preference on `MainDialogTrgPopup` (where `Decline` & `Escape` remain always available).

---

### Finding `POP-04`: Admin Control Center V2 Global Popup View & Scoped PATCH Need the New Shared Popup Keys
- **Severity:** Admin UI & Persistence Parity (`Admin V2 Layer`)
- **Verified Files & Line Proof (`Baseline 58`):**
  - `admin/src/App.tsx:404–417` (`globalTargetObj.popup`)
  - `admin/src/App.tsx:519–523` (`Save Changes` scoped PATCH payload for `activeSection === 'global'`)
  - `admin/src/App.tsx:574–578` (`sectionLabels.popup`)
- **Verified `BEFORE` Proof (`admin/src/App.tsx:404–417` & `519–523`):**
  ```tsx
  popup: {
    enabled: typeof draftConfig.popup?.enabled === 'boolean' ? draftConfig.popup.enabled : true,
    continueLabel: typeof draftConfig.popup?.continueLabel === 'string' ? draftConfig.popup.continueLabel : 'Continue',
    showTargetSelector: typeof draftConfig.popup?.showTargetSelector === 'boolean' ? draftConfig.popup.showTargetSelector : true,
  }
  ```
- **Root Gap:** Because `globalTargetObj.popup` and the scoped PATCH explicitly whitelist fields to keep `autoShowOnEntry` & `autoShowDelayMs` out of `Global App Config`, the 5 new shared fields (`cancelLabel`, `closeOnBackdropClick`, `backdropBlur`, `showCloseIcon`, `showOncePerSession`) must be explicitly exposed in `globalTargetObj.popup` and included in the scoped PATCH payload (while per-page `windowsLight` fields render automatically in `ConfigSection` from `draftConfig.pages['windows-light-page']`).

---

## 3. Per-Phase Strict Scope Locks

| Phase | Target Findings | Allowed Files ONLY | Explicitly Forbidden (Zero Edits) |
| :---: | :--- | :--- | :--- |
| **Phase 01** | `POP-01`, `POP-03` (Schema & Manifests) | `src/App.Config.ts`, `src/components/trgpages/windowsLight/page.config.tsx`, `src/pages/trg/windowsLight/page.manifest.json`, `src/generated/pages.manifest.gen.ts` (`pages:sync`), `src/App.Config.test.ts`, `src/components/pageConfig.test.ts` + governance docs | All `Page.tsx`, `entryPopup.tsx`, `trgPopup.tsx`, `NoticeModels.tsx`, `App.tsx`, `TrgPageRenderer.tsx`, `admin/**`, `functions/**`, `server.ts`, `manage/**` |
| **Phase 02** | `POP-01`, `POP-02` (Entry & Runner Popups) | `src/runner/entryPopup.tsx`, `src/components/entryPages/{ChatsPage,InstagramEntryPage}/entryPopup.tsx`, `src/pages/entry/{ChatsPage,InstagramEntryPage}/Page.tsx`, `src/runner/entryRouting.test.ts` + governance docs | `src/App.tsx`, `src/App.Config.ts`, `src/pages/trg/**`, `src/components/trgpages/**`, `admin/**`, `functions/**`, `server.ts`, `manage/**` |
| **Phase 03** | `POP-03` (`windowsLight` Target Runtime) | `src/App.tsx`, `src/trgCore/TrgPageRenderer.tsx`, `src/pages/trg/windowsLight/Page.tsx`, `src/components/trgpages/windowsLight/{trgPopup.tsx,sections/NoticeModels.tsx}`, `src/components/trgpages/windowsLight/windowsLight.test.ts` + governance docs | `src/pages/entry/**`, `src/components/entryPages/**`, `src/pages/trg/SupportPage/**`, `src/runner/**`, `admin/**`, `functions/**`, `server.ts`, `manage/**` |
| **Phase 04** | `POP-04` (Admin V2, Tests, Docs & `Baseline 59`) | `admin/src/App.tsx`, `admin/dist/*` (`build:admin`), `scripts/adminApp.test.ts`, `docs/**`, `project/**`, `notes/**`, `/MEMORY.md` | Public runtime `src/**`, `functions/**`, `server.ts`, `manage/**` |
