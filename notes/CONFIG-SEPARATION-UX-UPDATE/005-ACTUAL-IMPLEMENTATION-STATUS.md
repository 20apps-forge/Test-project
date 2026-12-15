# 005 — Actual Implementation Status (`CONFIG-SEPARATION-UX-UPDATE`)

- **Snapshot Date:** `2026-12-15`
- **Starting Baseline -> Frozen Baseline:** [`Baseline 57`](../BASELINE/57_POST_ADMIN_SIDEBAR_DROPDOWN_PRE_CONFIG_REORG_BASELINE_FREEZE.md) -> **`Baseline 58`**

---

## 1. Live Ground-Truth Matrix

| Capability / Area | Live Status (`Baseline 58`) | Target State After `CONFIG-SEPARATION-UX-UPDATE` | Planned Phase |
| :--- | :--- | :--- | :---: |
| Admin Sidebar groupwise dropdowns (`System`, `Entry Pages`, `Target Pages`, `Database`) | **Implemented & Verified (`Phase 03`, `133/133` PASS)** | `System` dropdown houses `Overview & DB Health`, `Global App Config`, and `Chat & Profile Defaults` (`3` items) | Phase 03 (**Done**) |
| Pure JSON `page.config.tsx` & `page.manifest.json` sync (`npm run pages:sync`) | **Implemented & Verified (`Phase 01`, `132/132` PASS)** | Both Entry `page.config.tsx` & `page.manifest.json` + `src/generated/pages.manifest.gen.ts` synced with `enabled`, `autoShowOnEntry`, `autoShowDelayMs` (`mergeEntryPopupSection` fallback tested) | Phase 01 (**Done**) |
| Mixed-type (`boolean` + `number` + `string`) `entryPopup` schema validation in `src/App.Config.ts` | **Implemented & Verified (`Phase 01`, `132/132` PASS)** | Dedicated `validateEntryPopupSectionPatch()` validates booleans, `0..120000` delay truncation, non-empty strings, and rejects bad types / `__proto__` | Phase 01 (**Done**) |
| Independent per-entry timed auto-popup (`ChatsPage` vs `InstagramEntryPage`) | **Implemented & Verified (`Phase 02`, `133/133` PASS)** | Each Entry Page consumes its own `pageConfig.entryPopup` flags & delay via `resolveTimedEntryPopupSettings()` | Phase 02 (**Done**) |
| Clean `Global App Config` (`site.appName`, `routing`, `Entry Redirect Popup` only) | **Implemented & Verified (`Phase 03`, `133/133` PASS)** | Clean scoped view in `admin/src/App.tsx` (`globalTargetObj`) with partial PATCH persistence (`ERR-CFG-04`) | Phase 03 (**Done**) |
| Dedicated `Chat & Profile Defaults` Admin section (`site.defaultChatId` + `profiles`) | **Implemented & Verified (`Phase 03`, `133/133` PASS)** | Dedicated `'messaging'` nav & editor view saving `{ site: { defaultChatId }, profiles }` cleanly | Phase 03 (**Done**) |
| Automated regression test coverage + docs/memory parity + `Baseline 58` freeze | **Implemented & Verified (`Phase 04`, `134/134` PASS)** | Final Admin tests in `scripts/adminApp.test.ts` (`9` tests), synced `docs/`, `project/`, `notes/`, `/MEMORY.md`, and frozen `Baseline 58` | Phase 04 (**Done**) |
