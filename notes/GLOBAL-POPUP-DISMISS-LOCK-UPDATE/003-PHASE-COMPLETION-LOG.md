# 003 — Completion Log (`GLOBAL-POPUP-DISMISS-LOCK-UPDATE`)

**Status:** `Completed (1 / 1)`  
**Date:** `2026-12-15`  
**Scope Lock Verified:** Yes — Modified ONLY `src/App.Config.ts`, `src/runner/entryPopup.tsx`, `src/components/entryPages/{ChatsPage,InstagramEntryPage}/entryPopup.tsx`, `src/pages/entry/{ChatsPage,InstagramEntryPage}/Page.tsx`, `src/components/trgpages/windowsLight/trgPopup.tsx`, `src/pages/trg/windowsLight/Page.tsx`, `admin/src/App.tsx`, rebuilt `admin/dist/*`, test files (`src/App.Config.test.ts`, `src/runner/entryRouting.test.ts`, `src/components/trgpages/windowsLight/windowsLight.test.ts`, `scripts/adminApp.test.ts`), and governance/memory docs (`notes/**`, `project/**`, `MEMORY.md`). Zero edits to `server.ts`, `functions/**`, `manage/**`, `src/core/db/**`, `src/core/apiEngine.ts`, or `src/globalAsset/**`.

---

## What Changed

1. **Global Schema & Resolver (`src/App.Config.ts`):**
   - Added `lockPopup: false`, `showIgnoreButton: true`, and `allowEscapeClose: true` to `PopupConfig` & `POPUP_CONFIG`, wired into `resolveGlobalAppConfig()` and `validateAppConfigPatch()` (`ALLOWED_POPUP_KEYS`).
   - Added pure `resolvePopupDismissPolicy(popupConfig)` returning effective `{ lockPopup, closeOnBackdropClick, showCloseIcon, showIgnoreButton, allowEscapeClose }` where `lockPopup: true` forces all four dismissal mechanisms `false`.
2. **Public Popup Wiring:**
   - `src/runner/entryPopup.tsx`: Uses `resolvePopupDismissPolicy()`, adds capture-phase `Escape` interception (closing only when `allowEscapeClose` is `true`), and conditionally hides the Cancel button when `showIgnoreButton` is `false`.
   - `src/components/entryPages/{ChatsPage,InstagramEntryPage}/entryPopup.tsx` & `src/pages/entry/{ChatsPage,InstagramEntryPage}/Page.tsx`: Forward `dismissPolicy` flags, intercept `Escape` without closing when blocked, and hide the `Ignore` button (expanding `Accept` cleanly).
   - `src/components/trgpages/windowsLight/trgPopup.tsx` & `src/pages/trg/windowsLight/Page.tsx`: Forward `dismissPolicy.showCloseIcon` to `TopBannerTrgPopup`, `MainDialogTrgPopup`, and `FloatingCardNoticeModel`, and forward `showIgnoreButton` & `allowEscapeClose` to `MainDialogTrgPopup` (hiding `Decline` and blocking `Escape` without leaking to `App.tsx`).
3. **Admin Control Center V2 (`admin/src/App.tsx` & `admin/dist/*`):**
   - Exposed `lockPopup`, `showIgnoreButton`, and `allowEscapeClose` under `Global App Config` -> `Shared Popup & Redirect Runner` and in the scoped Global `PATCH` save payload, and rebuilt `admin/dist/*`.
4. **Automated Tests:**
   - Added regression assertions across `src/App.Config.test.ts`, `src/runner/entryRouting.test.ts`, `src/components/trgpages/windowsLight/windowsLight.test.ts`, and `scripts/adminApp.test.ts` (**`142 / 142` tests passing across `16` files**).

---

## Verification Proof

- `npm run build:admin`: PASS (`390ms`, `admin/dist/assets/index-Do3TFprt.js`)
- `npm run pages:sync`: PASS (`2 entry + 2 trg pages`)
- `npm test`: PASS (**`142 / 142` passing across `16` files**, `0` failures)
- `npm run lint`: PASS (`0` errors across `app`, `functions`, `admin`)
- `npm run cf:build:all`: PASS (`dist/`, `.wrangler/functions-dist/`, `admin/dist/`, `manage/` all clean)
- **Live Headless Chromium Verification (`1440x900`):**
  - Toggled `Lock Popup` ON in `/admin/?section=global` and saved (`Configuration saved to database.`).
  - Verified on `/` (`ChatsPage`): `Accept` visible, `Ignore` hidden, `×` hidden, backdrop click blocked, `Escape` blocked.
  - Verified on `/?view=support&trg=windows-light`: `Confirm` visible, `Decline` hidden, all 3 `×` icons hidden, `Escape` blocked.
  - Reset config back to factory defaults via `POST /api/admin/config/reset` (`HTTP 200`); browser console `Errors: 0, Warnings: 0`.
