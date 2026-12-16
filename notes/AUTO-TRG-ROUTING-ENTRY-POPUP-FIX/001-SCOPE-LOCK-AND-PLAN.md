# 001 — Scope Lock & Fix Plan (`AUTO-TRG-ROUTING-ENTRY-POPUP-FIX`)

## 1. Root Cause Analysis
1. In `src/App.tsx` (line 625), `<EntryPageRenderer />` passed:
   ```tsx
   disableAutoPopup={appConfig.routing.autoTrgRouting}
   ```
   As a result, enabling `Global App Config -> Entry & Target Routing -> Auto Target Routing` (`routing.autoTrgRouting = true`) immediately forced `ChatsPage` and `InstagramEntryPage` to return early and close/suppress their timed `entryPopup`.
2. In addition, both the `autoTrgRouting` timer in `src/App.tsx` and the timed entry popup in Entry Pages should wait for `hasHydratedConfig` so they start accurately using the hydrated database delays (`routing.autoTrgRoutingDelayMs` and per-page `entryPopup.autoShowDelayMs`) rather than stale hardcoded defaults.
3. Per-page Entry Popup delay (`entryPopup.autoShowDelayMs`) is already configurable in Admin Panel V2 under:
   - `Entry Pages -> ChatsPage -> Entry Popup -> Auto Show Delay (ms)`
   - `Entry Pages -> InstagramEntryPage -> Entry Popup -> Auto Show Delay (ms)`
   This update verifies that full end-to-end Admin -> DB -> Public Entry Page delay control works alongside `Auto Target Routing`.

## 2. Exact Scope Lock
### Allowed Files (ONLY)
- `src/runner/entryRouting.tsx` — export pure policy helpers `shouldSuppressEntryAutoPopup` and `shouldScheduleAutoTargetRouting`.
- `src/runner/index.ts` — re-export `shouldSuppressEntryAutoPopup` and `shouldScheduleAutoTargetRouting`.
- `src/App.tsx` — decouple `disableAutoPopup` from `appConfig.routing.autoTrgRouting`, gate both timers cleanly on `hasHydratedConfig` via the pure helpers, and ensure `Auto Target Routing` runs unconditionally on its timer without hiding or breaking any Entry Page popup or feature.
- `src/runner/entryRouting.test.ts` — add unit tests for `shouldSuppressEntryAutoPopup`, `shouldScheduleAutoTargetRouting`, and regression guard asserting `src/App.tsx` never binds `autoTrgRouting` to `disableAutoPopup`.
- Documentation & memory sync files:
  - `notes/AUTO-TRG-ROUTING-ENTRY-POPUP-FIX/*`
  - `notes/MANIFEST.md`
  - `notes/003-PHASE-COMPLETION-LOG.md`
  - `notes/004-ERROR-HANDLING.md`
  - `notes/005-ACTUAL-IMPLEMENTATION-STATUS.md`
  - `project/changelog/phase-and-update-logs.md`
  - `project/modules/data-and-testing.md`
  - `MEMORY.md`

### Forbidden Files (Zero Edits)
- `server.ts`, `functions/**`, `manage/**`, `admin/**`, `src/core/db/**`, `src/App.Config.ts`, `src/pages/trg/**`, `src/globalAsset/**`, `package.json`.

## 3. Verification Plan
1. Unit tests (`npm test`), TypeScript lint (`npm run lint`), production & Cloudflare builds (`npm run build`, `npm run cf:build`).
2. Live headless Chromium verification (`playwright-cli` at `1440x900`):
   - Set `ChatsPage -> Entry Popup -> Auto Show Delay (ms)` to `1200` in Admin Panel V2 and save.
   - Enable `Global App Config -> Auto Target Routing` (`ON`) with `Auto Target Routing Delay (ms) = 4500` and save.
   - Visit `http://localhost:3000/`: confirm popup is hidden before `1200ms`, opens cleanly after `1200ms` with full features working, dismissing or ignoring does not prevent auto-routing, and at `4500ms` the page routes automatically to `windows-light` even if the popup is left open.
   - Reset runtime config via `POST /api/admin/config/reset` after verification.
