# 001 — Scope Lock & Plan (`GLOBAL-POPUP-DISMISS-LOCK-UPDATE`)

**Date:** `2026-12-15`  
**Baseline Anchor:** Post-`Baseline 59` + `WINDOWS-LIGHT-BG-AUDIO-UPDATE` + `ADMIN-V2-SESSION-PERSISTENCE-UPDATE` (`140/140` tests passing)

---

## 1. Objective
Allow administrators to block popup dismissal (Ignore / Cancel / Decline buttons, `×` close icons, backdrop clicks, and keyboard `Escape`) directly from **Admin Control Center V2 -> `Global App Config` -> `Shared Popup & Redirect Runner`**, either with a single master toggle (**`Lock Popup`**) or individually via **`Show Ignore Button`** and **`Allow Escape Close`**.

---

## 2. Exact Schema & Runtime Behavior
Add 3 JSON-serializable boolean fields to `PopupConfig` (`POPUP_CONFIG`) in `src/App.Config.ts` with backward-compatible defaults:
- `lockPopup: false` — Master lock. When `true`, forces `closeOnBackdropClick: false`, `showCloseIcon: false`, `showIgnoreButton: false`, and `allowEscapeClose: false` across all popups.
- `showIgnoreButton: true` — Shows/hides the secondary dismiss button (`Ignore` in `ChatsEntryPopup` & `InstagramEntryPopup`, `Cancel` in `EntryPopup`, `Decline` in `windowsLight` `MainDialogTrgPopup`).
- `allowEscapeClose: true` — Enables/disables dismissing open popups via the keyboard `Escape` key (when `false` or locked, capture-phase handlers intercept `Escape` without calling `onClose`/`onIgnore` so `App.tsx` `HANDLE_ESCAPE` never leaks through).

Add pure helper `resolvePopupDismissPolicy(popupConfig)` in `src/App.Config.ts` consumed uniformly by `EntryPopup`, `ChatsPage`, `InstagramEntryPage`, and `WindowsLightPage`.

---

## 3. Strict Scope Lock

### Allowed Files ONLY
- **Core Config & Resolver:**
  - `src/App.Config.ts`
- **Public Popup Wiring:**
  - `src/runner/entryPopup.tsx`
  - `src/components/entryPages/ChatsPage/entryPopup.tsx`
  - `src/components/entryPages/InstagramEntryPage/entryPopup.tsx`
  - `src/pages/entry/ChatsPage/Page.tsx`
  - `src/pages/entry/InstagramEntryPage/Page.tsx`
  - `src/components/trgpages/windowsLight/trgPopup.tsx`
  - `src/pages/trg/windowsLight/Page.tsx`
- **Admin Control Center V2:**
  - `admin/src/App.tsx`
  - `admin/dist/*` (rebuilt via `npm run build:admin`)
- **Automated Regression Tests:**
  - `src/App.Config.test.ts`
  - `src/runner/entryRouting.test.ts`
  - `src/components/trgpages/windowsLight/windowsLight.test.ts`
  - `scripts/adminApp.test.ts`
- **Governance & Memory Docs:**
  - `notes/GLOBAL-POPUP-DISMISS-LOCK-UPDATE/*`
  - `notes/MANIFEST.md`, `notes/003-PHASE-COMPLETION-LOG.md`
  - `project/changelog/phase-and-update-logs.md`, `project/modules/data-and-testing.md`
  - `MEMORY.md`

### Explicitly Forbidden (Zero Edits)
- `server.ts`, `functions/**`, `manage/**`, `src/core/db/**`, `src/core/apiEngine.ts`, `src/pages/trg/SupportPage/**`, `src/globalAsset/**`, `package.json`.
