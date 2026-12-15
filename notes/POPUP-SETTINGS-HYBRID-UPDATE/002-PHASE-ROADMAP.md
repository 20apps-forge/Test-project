# 002 — A–Z Phased Implementation Roadmap (`POPUP-SETTINGS-HYBRID-UPDATE`)

- **Locked Starting Baseline:** [`../BASELINE/58_POST_CONFIG_SEPARATION_UX_BASELINE_FREEZE.md`](../BASELINE/58_POST_CONFIG_SEPARATION_UX_BASELINE_FREEZE.md) (`Baseline 58` — `134/134` tests PASS)
- **Matched Forensic Audit:** [`001-FORENSIC-AUDIT-REPORT.md`](./001-FORENSIC-AUDIT-REPORT.md) (`POP-01` – `POP-04`)
- **Total Phases:** **`4` Scope-Locked Phases** (Zero Breaking Changes, 100% Backward Compatible with existing DB/API configs)

---

## Phase 01 — Schema, Pure-JSON Mergers, Mixed-Type Validators & Manifest Parity (`POP-01` + `POP-03` Schema Layer)
- **Objective:** Extend `PopupConfig` with the 5 universal popup UX defaults (`cancelLabel`, `closeOnBackdropClick`, `backdropBlur`, `showCloseIcon`, `showOncePerSession`) and extend `WindowsLightPageConfig` (`page.config.tsx` + `page.manifest.json`) with per-popup boolean/number controls (`topBannerPopup.enabled`, `mainDialogPopup.{enabled, autoShowDelayMs, confirmActionFeedback}`, `floatingCardNotice.enabled`, `emptyState.showReopenButton`), plus strict mixed-type validation in `src/App.Config.ts`.
- **Exact Scope Lock (Only These Files):**
  1. `src/App.Config.ts`
  2. `src/components/trgpages/windowsLight/page.config.tsx`
  3. `src/pages/trg/windowsLight/page.manifest.json`
  4. `src/generated/pages.manifest.gen.ts` *(via `npm run pages:sync`)*
  5. `src/App.Config.test.ts` & `src/components/pageConfig.test.ts`
- **Out-of-Scope Guarantee:** Zero edits to any `Page.tsx`, popup component UI, `src/App.tsx`, `admin/**`, `functions/**`, `server.ts`, or `manage/**`.
- **Verification Gate:** `npm run pages:sync && npm test && npm run lint && npm run build && npm run cf:build`.

---

## Phase 02 — Global `EntryPopup` & Entry Pages Shared UX Behavior Wiring (`POP-01` + `POP-02` UI Layer)
- **Objective:** Wire global `popupConfig` shared UX preferences (`cancelLabel`, `closeOnBackdropClick`, `backdropBlur`, `showCloseIcon`, `showOncePerSession`) into `EntryPopup`, `ChatsEntryPopup`, `InstagramEntryPopup`, `ChatsPage/Page.tsx`, and `InstagramEntryPage/Page.tsx` while preserving each Entry Page's independent `pageConfig.entryPopup.{enabled, autoShowOnEntry, autoShowDelayMs}` scheduling and keeping `Escape` + `Ignore`/`Cancel` always accessible.
- **Exact Scope Lock (Only These Files):**
  1. `src/runner/entryPopup.tsx`
  2. `src/components/entryPages/ChatsPage/entryPopup.tsx`
  3. `src/components/entryPages/InstagramEntryPage/entryPopup.tsx`
  4. `src/pages/entry/ChatsPage/Page.tsx`
  5. `src/pages/entry/InstagramEntryPage/Page.tsx`
  6. `src/runner/entryRouting.test.ts`
- **Out-of-Scope Guarantee:** Zero edits to `src/App.tsx`, `src/App.Config.ts`, `src/pages/trg/**`, `src/components/trgpages/**`, `admin/**`, `functions/**`, `server.ts`, or `manage/**`.
- **Verification Gate:** `npm run pages:sync && npm test && npm run lint && npm run build && npm run cf:build`.

---

## Phase 03 — Target Page `windowsLight` Per-Popup Controls & Shared Close-Icon Wiring (`POP-03` Target UI Layer)
- **Objective:** Forward `popupConfig` from `src/App.tsx` through `TrgPageRenderer.tsx` into `WindowsLightPage`, wire `topBannerPopup.enabled`, `mainDialogPopup.{enabled, autoShowDelayMs, confirmActionFeedback}`, `floatingCardNotice.enabled`, `emptyState.showReopenButton`, and optional `showCloseIcon` cleanly into `WindowsLightPage`, `TopBannerTrgPopup`, `MainDialogTrgPopup`, and `FloatingCardNoticeModel` (while keeping `Escape` + `Decline` always functional and keeping `SupportPage` untouched).
- **Exact Scope Lock (Only These Files):**
  1. `src/App.tsx` *(single prop `popupConfig={appConfig.popup}` on `<TrgPageRenderer />`)*
  2. `src/trgCore/TrgPageRenderer.tsx` *(optional `popupConfig?: PopupConfig` prop forwarding)*
  3. `src/pages/trg/windowsLight/Page.tsx`
  4. `src/components/trgpages/windowsLight/trgPopup.tsx`
  5. `src/components/trgpages/windowsLight/sections/NoticeModels.tsx`
  6. `src/components/trgpages/windowsLight/windowsLight.test.ts`
- **Out-of-Scope Guarantee:** Zero edits to `src/pages/entry/**`, `src/components/entryPages/**`, `src/pages/trg/SupportPage/**`, `src/runner/**`, `admin/**`, `functions/**`, `server.ts`, or `manage/**`.
- **Verification Gate:** `npm run pages:sync && npm test && npm run lint && npm run build && npm run cf:build`.

---

## Phase 04 — Admin Control Center V2 Global Popup Sync, Regression Tests, Docs Sync & `Baseline 59` Freeze (`POP-04`)
- **Objective:** Expose the 5 new shared popup defaults inside Admin V2 `Global App Config -> Shared Popup & Redirect Runner` (`globalTargetObj.popup` + scoped PATCH save in `admin/src/App.tsx`), rebuild `admin/dist/*`, expand `scripts/adminApp.test.ts`, synchronize `docs/`, `project/`, `notes/`, and `/MEMORY.md`, run the complete `cf:build:all` gate, and freeze **`Baseline 59`**.
- **Exact Scope Lock (Only These Files):**
  1. `admin/src/App.tsx`
  2. `admin/dist/*` *(via `npm run build:admin`)*
  3. `scripts/adminApp.test.ts`
  4. `docs/**`, `project/**`, `notes/**`, `/MEMORY.md`
  5. `notes/BASELINE/59_POST_POPUP_SETTINGS_HYBRID_BASELINE_FREEZE.md`
- **Out-of-Scope Guarantee:** Zero runtime edits to public `src/**`, `functions/**`, `server.ts`, or `manage/**`.
- **Verification Gate:** `npm run build:admin && npm run pages:sync && npm test && npm run lint && npm run cf:build:all`.
