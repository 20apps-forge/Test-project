# 005 — Actual Implementation Status (`POPUP-SETTINGS-HYBRID-UPDATE`)

- **Snapshot Date:** `2026-12-15`
- **Locked Starting Baseline:** [`../BASELINE/58_POST_CONFIG_SEPARATION_UX_BASELINE_FREEZE.md`](../BASELINE/58_POST_CONFIG_SEPARATION_UX_BASELINE_FREEZE.md) (`Baseline 58` — `134/134` tests PASS)

---

## 1. Live Ground-Truth Matrix

| Capability / Area | Live Status (`Baseline 58`) | Target State After `POPUP-SETTINGS-HYBRID-UPDATE` | Planned Phase |
| :--- | :--- | :--- | :---: |
| Per-Entry timed auto-popup (`ChatsPage`, `InstagramEntryPage` `enabled`/`autoShowOnEntry`/`autoShowDelayMs`) | **Working & Verified (`Baseline 58`)** | Preserved 100% independent per Entry Page | Preserved |
| Admin V2 clean separation (`Global App Config` vs `Chat & Profile Defaults`) | **Working & Verified (`Baseline 59`)** | Preserved; `Global App Config` renders `Shared Popup & Redirect Runner` with 8 compact shared popup controls | Phase 04 *(Done)* |
| Global shared popup UX schema (`cancelLabel`, `closeOnBackdropClick`, `backdropBlur`, `showCloseIcon`, `showOncePerSession`) | **Working & Verified (`Phase 01`, `135/135`)** | Added to `PopupConfig`, `POPUP_CONFIG`, `resolveGlobalAppConfig`, & `validateAppConfigPatch` (`ERR-POP-01`) | Phase 01 *(Done)* |
| `windowsLight` per-popup config schema (`enabled`, `autoShowDelayMs`, `confirmActionFeedback`, `showReopenButton`) & manifest parity | **Working & Verified (`Phase 01`, `135/135`)** | Added to `WINDOWS_LIGHT_PAGE_CONFIG`, `page.manifest.json`, `pages.manifest.gen.ts`, & mixed-type validator (`ERR-POP-02`) | Phase 01 *(Done)* |
| Global `EntryPopup` & Entry Pages (`ChatsPage`, `InstagramEntryPage`) consuming shared UX defaults + `showOncePerSession` | **Working & Verified (`Phase 02`, `136/136` + Chromium)** | `cancelLabel`, `closeOnBackdropClick`, `backdropBlur`, `showCloseIcon`, & safe `sessionStorage` `showOncePerSession` wired (`ERR-POP-03`, `ERR-POP-04`) | Phase 02 *(Done)* |
| `windowsLight` runtime per-popup visibility, `autoShowDelayMs`, `confirmActionFeedback`, `showReopenButton`, & `showCloseIcon` | **Working & Verified (`Phase 03`, `137/137` + Chromium)** | `TrgPageRenderer` forwards `popupConfig`; `WindowsLightPage` & sub-popups consume all controls cleanly (`ERR-POP-05`) | Phase 03 *(Done)* |
| Admin Control Center V2 global popup controls + rebuilt `admin/dist/` + regression tests + docs sync + `Baseline 59` | **Working & Verified (`Phase 04`, `138/138` + Chromium)** | Editable in Admin V2 with scoped PATCH (`ERR-POP-06`), `admin/dist/` rebuilt, tests & docs synced, `Baseline 59` frozen | Phase 04 *(Done)* |
