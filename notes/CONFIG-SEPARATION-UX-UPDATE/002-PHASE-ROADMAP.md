# 002 — A–Z Phased Implementation Roadmap (`CONFIG-SEPARATION-UX-UPDATE`)

- **Baseline Reference:** [`../BASELINE/57_POST_ADMIN_SIDEBAR_DROPDOWN_PRE_CONFIG_REORG_BASELINE_FREEZE.md`](../BASELINE/57_POST_ADMIN_SIDEBAR_DROPDOWN_PRE_CONFIG_REORG_BASELINE_FREEZE.md) (`Baseline 57`)
- **Audit Reference:** [`001-FORENSIC-AUDIT-REPORT.md`](./001-FORENSIC-AUDIT-REPORT.md) (`CFG-01`, `CFG-02`)
- **Exact Code Spec:** [`006-EXACT-CODE-PATCH-SPEC.md`](./006-EXACT-CODE-PATCH-SPEC.md)

---

## Overview of 4 Sequential Zero-Breakage Phases

To eliminate the risk of breaking DB hydration, schema validation, public entry pages, or existing `131/131` tests, updates are divided cleanly into **4 isolated phases**, each guarded by strict Scope Locks and the full verification gate:

```
Baseline 57 (131/131 PASS)
  │
  ├──▶ Phase 01: Core Schema & Per-Page `entryPopup` Manifest Parity (`CFG-01` data/validation layer)
  │
  ├──▶ Phase 02: Entry Pages (`ChatsPage`, `InstagramEntryPage`) Per-Page Auto-Popup Wiring (`CFG-01` runtime layer)
  │
  ├──▶ Phase 03: Admin V2 Config Separation (`Global App Config` vs `Chat & Profile Defaults` vs `Entry Pages`) (`CFG-01` + `CFG-02` UI layer)
  │
  └──▶ Phase 04: Admin & Integration Regression Tests, Docs Sync & `Baseline 58` Freeze
```

---

## Phase Breakdown & Deliverables

### Phase 01 — Core Schema, Mixed-Type `entryPopup` Validator & Manifest Sync (`CFG-01` Schema Layer)
- **Objective:** Give `ChatsPage` (`facebook-messenger`) and `InstagramEntryPage` (`instagram-direct`) their own first-class `entryPopup.enabled`, `entryPopup.autoShowOnEntry`, and `entryPopup.autoShowDelayMs` properties inside pure JSON `page.config.tsx` and `page.manifest.json`, while preserving 100% API/DB backward compatibility with `GLOBAL_APP_CONFIG.popup`.
- **Exact Target Files:**
  - `src/components/entryPages/ChatsPage/page.config.tsx`
  - `src/components/entryPages/InstagramEntryPage/page.config.tsx`
  - `src/pages/entry/ChatsPage/page.manifest.json`
  - `src/pages/entry/InstagramEntryPage/page.manifest.json`
  - `src/generated/pages.manifest.gen.ts` *(regenerated via `npm run pages:sync`)*
  - `src/App.Config.ts`
  - `src/App.Config.test.ts` & `src/components/pageConfig.test.ts`
- **Key Deliverables:**
  1. Add `enabled: true`, `autoShowOnEntry: true`, `autoShowDelayMs: 2500` to `ChatsEntryPopupConfig` & `InstagramEntryPopupConfig` and both entry `page.manifest.json` files.
  2. Implement pure-JSON `mergeEntryPopupSection()` inside both `page.config.tsx` files (validates `boolean` flags, clamps/validates finite `0..120000` `autoShowDelayMs`, and trims non-empty strings; zero imports/JSX/DOM).
  3. Update `validateAppPagesPatch()` in `src/App.Config.ts` to validate `pages['facebook-messenger'].entryPopup` and `pages['instagram-direct'].entryPopup` using a mixed-type `validateEntryPopupPatch()` (`boolean`, integer `0..120000`, non-empty `string`) while rejecting unknown keys and prototype keys.
  4. Verify `npm run pages:sync`, `npm test`, `npm run lint`, and `npm run build` pass before moving to Phase 02.

### Phase 02 — Entry Page Runtime Auto-Popup Independence (`CFG-01` UI Consumption Layer)
- **Objective:** Switch `ChatsPage` and `InstagramEntryPage` timed entry popups to consume `pageConfig.entryPopup.{enabled, autoShowOnEntry, autoShowDelayMs}` per page instead of being locked to global `appConfig.popup`, while leaving `App.tsx`'s `disableAutoPopup` (`routing.autoTrgRouting`) and manual `EntryPopup` trigger runner intact.
- **Exact Target Files:**
  - `src/pages/entry/ChatsPage/Page.tsx`
  - `src/pages/entry/InstagramEntryPage/Page.tsx`
  - `src/runner/entryRouting.test.ts`
- **Key Deliverables:**
  1. Update `ChatsPage` (`src/pages/entry/ChatsPage/Page.tsx`) `useEffect` popup scheduler to read `pageConfig.entryPopup.enabled`, `pageConfig.entryPopup.autoShowOnEntry`, and `pageConfig.entryPopup.autoShowDelayMs` (falling back safely to `popupConfig` only if optional override fields were omitted).
  2. Update `InstagramEntryPage` (`src/pages/entry/InstagramEntryPage/Page.tsx`) identically so disabling or adjusting auto-popup delay on `ChatsPage` has zero unintended effect on `InstagramEntryPage`, and vice versa.
  3. Keep every CSS class, layout rule, and interactive popup Accept/Ignore/Escape behavior 100% unchanged.

### Phase 03 — Admin Control Center V2 UX Separation (`CFG-01` + `CFG-02` UI Layer)
- **Objective:** Eliminate Admin configuration confusion (`Screenshot_3_d04f80b6.png`) by separating pure Global Settings (`Global App Config`) from shared chat/profile settings (`Chat & Profile Defaults`), while exposing per-page popup toggles inside `Entry Pages -> ChatsPage` and `Entry Pages -> InstagramEntryPage`.
- **Exact Target Files:**
  - `admin/src/types.ts`
  - `admin/src/components/Sidebar.tsx`
  - `admin/src/components/ConfigSection.tsx` *(label clarity only, e.g. `Redirect Runner` header tooltip/title if scoped, keeping shared form primitives intact)*
  - `admin/src/App.tsx`
  - `admin/dist/*` *(rebuilt via `npm run build:admin`)*
- **Key Deliverables:**
  1. Add `'messaging'` (`Chat & Profile Defaults`) to `AdminSection` (`admin/src/types.ts`) and `STATIC_SECTIONS` (`admin/src/App.tsx`), wired inside the collapsible `System` dropdown in `admin/src/components/Sidebar.tsx` (updating `System` item badge `2` -> `3` and `systemActive` / `lastAutoExpandedRef` checks cleanly).
  2. Scope **`Global App Config` (`activeSection === 'global'`)** strictly to:
     - `Site`: `appName` *(excluding `defaultChatId`)*
     - `Routing`: all 7 true global routing fields
     - `Popup` (labeled `Entry Redirect Popup` or filtered `popup`): ONLY `enabled`, `continueLabel`, `showTargetSelector` *(hiding per-page `autoShowOnEntry` & `autoShowDelayMs`)*
     And ensure clicking `Save Changes` in `Global App Config` submits a clean partial patch (`{ site: { appName }, routing, popup: { enabled, continueLabel, showTargetSelector } }`) so `defaultChatId` & `profiles` are preserved untouched!
  3. Add **`Chat & Profile Defaults` (`activeSection === 'messaging'`)** rendering:
     - `Messaging Defaults` / `Site`: `defaultChatId` (`Site -> Default Chat ID`)
     - `Profiles`: `defaultMode`, `defaultScope`, `randomizeOnReload`, `apiTimeoutMs`
     With the sticky `Save Changes` / `Reset Defaults` bar sending `{ site: { defaultChatId }, profiles }` cleanly to `/api/admin/config`.
  4. Verify **`Entry Pages -> ChatsPage`** and **`Entry Pages -> InstagramEntryPage`** automatically display `Enabled`, `Auto Show On Entry`, and `Auto Show Delay (ms)` right inside their `Entry Popup` card with Save/Validation error guards active!
  5. Rebuild `admin/dist/` via `npm run build:admin`.

### Phase 04 — Regression Tests, Docs Sync & `Baseline 58` Freeze
- **Objective:** Lock in full regression test coverage, update developer/admin/configuration docs to match live code 1:1, sync `MEMORY.md`, and freeze the verified production state as `Baseline 58`.
- **Exact Target Files:**
  - `scripts/adminApp.test.ts`
  - `docs/reference/configuration.md` *(and any touched docs matching new schema/Admin UI)*
  - `project/changelog/phase-and-update-logs.md` & `project/` manifests if modified
  - `notes/CONFIG-SEPARATION-UX-UPDATE/{003,004,005}-*.md`
  - `notes/BASELINE/58_POST_CONFIG_SEPARATION_UX_BASELINE_FREEZE.md` + `notes/BASELINE/{MANIFEST,README}.md` + `notes/{003,004,005,MANIFEST}.md`
  - `/MEMORY.md`
- **Key Deliverables:**
  1. Add regression assertions in `scripts/adminApp.test.ts` verifying `'messaging'` nav item in `Sidebar.tsx`, separation of `site.defaultChatId` / `profiles` / `autoShowOnEntry` / `autoShowDelayMs` out of `'global'` in `admin/src/App.tsx`, and clean `Global` vs `Messaging` partial save payloads.
  2. Synchronize `docs/reference/configuration.md` and `project/` / `notes/` / `MEMORY.md`.
  3. Pass the entire verification gate (`npm run pages:sync && npm test && npm run lint && npm run build && npm run cf:build && npm run cf:build:admin`) and freeze **`Baseline 58`**.
