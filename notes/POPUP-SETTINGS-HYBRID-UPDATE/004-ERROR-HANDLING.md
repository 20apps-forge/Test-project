# 004 — Error Handling & Resilience Registry (`POPUP-SETTINGS-HYBRID-UPDATE`)

- **Locked Baseline:** `Baseline 58` (`134/134` tests PASS)
- **Scope:** Popup configuration schema validation, browser `sessionStorage` safety, timer cleanup, accessibility/dismissal guarantees, and Admin partial PATCH isolation.

---

## 1. Existing Active Guards (Preserved Unchanged)
- **Prototype-Pollution & Unknown-Key Rejection (`src/App.Config.ts`):** `FORBIDDEN_MAP_KEYS` (`__proto__`, `constructor`, `prototype`) and strict per-section key allowlists reject malformed PATCH payloads with HTTP `400 INVALID_APP_CONFIG`.
- **Safe Hydration Fallbacks (`resolveGlobalAppConfig`, `resolveChatsPageConfig`, `resolveInstagramPageConfig`, `resolveWindowsLightPageConfig`):** Corrupt or missing DB/API fields always fall back cleanly to factory defaults without crashing React rendering.
- **Entry Timed Auto-Popup Clamping (`resolveTimedEntryPopupSettings`):** Clamps non-finite or negative delays to non-negative integers and honors `disableAutoPopup` (`routing.autoTrgRouting`).
- **Admin V2 Scoped PATCH Persistence (`admin/src/App.tsx`):** `Global App Config` and `Chat & Profile Defaults` submit strictly scoped partial payloads so sibling sections (`site.defaultChatId`, `popup.autoShowOnEntry`, etc.) are never clobbered.

---

## 2. New Error-Handling & Safety Guards Planned (`ERR-POP-01` – `ERR-POP-06`)

| Guard ID | Layer / File | Failure / Edge Case Prevented | Exact Mitigation Strategy | Planned Phase |
| :--- | :--- | :--- | :--- | :---: |
| **`ERR-POP-01`** | `src/App.Config.ts` (`validateAppConfigPatch` + `resolveGlobalAppConfig`) | Invalid types for new `popup.*` fields (e.g., blank `cancelLabel`, string `"true"` for `closeOnBackdropClick`, `NaN` for delays) or legacy DB snapshots missing the 5 new keys | Strict type checks in `validateAppConfigPatch` returning HTTP `400 INVALID_APP_CONFIG`; missing legacy keys hydrate safely from `POPUP_CONFIG` defaults | Phase 01 |
| **`ERR-POP-02`** | `src/components/trgpages/windowsLight/page.config.tsx` + `src/App.Config.ts` | Mixed boolean/number/string validation failures, out-of-range `mainDialogPopup.autoShowDelayMs` (`< 0` or `> 120000`), or `__proto__` injection in `pages['windows-light-page']` | Dedicated `mergeWindowsLight*` pure-JSON helpers (clamping/truncating delays `0..120000`, ignoring invalid primitives) + strict `validateWindowsLightPagePatch()` with `FORBIDDEN_MAP_KEYS` pre-check | Phase 01 |
| **`ERR-POP-03`** | `src/pages/entry/{ChatsPage,InstagramEntryPage}/Page.tsx` | Sandboxed iframes, Safari Private Mode, or SSR/Node tests throwing `SecurityError` / `ReferenceError` when accessing `window.sessionStorage` for `showOncePerSession` | Wrap `sessionStorage.getItem` / `setItem` inside isolated `try { ... } catch { return false; }` helper; degrade gracefully to in-memory `hasHandledTimedPopupRef` without ever throwing | Phase 02 |
| **`ERR-POP-04`** | `src/runner/entryPopup.tsx`, `ChatsEntryPopup`, `InstagramEntryPopup`, `MainDialogTrgPopup` | Accidental click propagation inside modal content closing the dialog when `closeOnBackdropClick === true`, or unclosable UI when `showCloseIcon === false` | Trigger backdrop close ONLY when `event.target === event.currentTarget`; ALWAYS preserve `Escape` key handler and visible secondary dismiss button (`Cancel` / `Ignore` / `Decline`) | Phase 02 & 03 |
| **`ERR-POP-05`** | `src/pages/trg/windowsLight/Page.tsx` | Memory leaks or stale `setTimeout` firing after unmount or config change when `mainDialogPopup.autoShowDelayMs > 0`, or empty screen trap when all `windowsLight` popups are disabled (`enabled: false`) | Clean `window.clearTimeout` in `useEffect` cleanup; clamp non-finite/negative delays to `0`; hide empty-state `Reopen` button only if `showReopenButton === false` OR no popup is enabled, while `BottomBarNoticeModel` stays visible | Phase 03 |
| **`ERR-POP-06`** | `admin/src/App.tsx` | Admin `Global App Config` saving undefined/stale values for legacy or new `popup.*` keys when hydrating older snapshots | Fallback defaults in `globalTargetObj.popup` and explicit inclusion of all 8 global popup keys (`enabled`, `continueLabel`, `cancelLabel`, `showTargetSelector`, `closeOnBackdropClick`, `backdropBlur`, `showCloseIcon`, `showOncePerSession`) in scoped PATCH (still excluding legacy `autoShowOnEntry` & `autoShowDelayMs`) | Phase 04 |
