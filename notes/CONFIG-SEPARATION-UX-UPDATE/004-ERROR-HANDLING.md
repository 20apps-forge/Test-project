# 004 — Error Handling & Validation Registry (`CONFIG-SEPARATION-UX-UPDATE`)

- **Locked Baseline:** [`../BASELINE/57_POST_ADMIN_SIDEBAR_DROPDOWN_PRE_CONFIG_REORG_BASELINE_FREEZE.md`](../BASELINE/57_POST_ADMIN_SIDEBAR_DROPDOWN_PRE_CONFIG_REORG_BASELINE_FREEZE.md) (`Baseline 57`)

---

## 1. Existing Guards Preserved (`Baseline 57`)

| Area | Verified Guard in Code | Exact Location |
| :--- | :--- | :--- |
| Prototype-pollution & unknown keys | `FORBIDDEN_MAP_KEYS` (`__proto__`, `constructor`, `prototype`) & allowlisted section/field sets reject invalid keys (`400 INVALID_APP_CONFIG`) | `src/App.Config.ts:245,530-805` |
| Corrupt DB override fallback | `resolveGlobalAppConfig()` safely falls back to defaults field-by-field if persisted JSON contains malformed types or blank strings | `src/App.Config.ts:309-515` |
| Auto-routing precedence over timed popup | `disableAutoPopup={appConfig.routing.autoTrgRouting}` cancels page timed auto-popup whenever automatic target routing is active | `src/App.tsx:478-507,624` |
| Admin numeric & JSON save-lockout guards | `SettingControl` tracks `numErr` and `jsonErr` -> `onJsonErrorChange` disables `Save Changes` while `invalidJsonPaths.length > 0` | `admin/src/components/ConfigSection.tsx:247-284`, `admin/src/App.tsx:454-462` |

---

## 2. New Error & Validation Guards Introduced by Track (`Phase 01–04`)

| Guard ID | Phase | Target Surface & Condition | Guard Behavior / Error Code |
| :--- | :---: | :--- | :--- |
| **`ERR-CFG-01`** | Phase 01 (**Implemented & Verified**) | `pages['facebook-messenger'].entryPopup` or `pages['instagram-direct'].entryPopup` receives non-boolean `enabled` / `autoShowOnEntry` or non-integer/out-of-range `autoShowDelayMs` (`< 0` or `> 120000` or `NaN`/`Infinity`) | **Strict Validator (`validateEntryPopupSectionPatch` in `src/App.Config.ts`):** Rejects with `{ ok: false, error: 'pages.<id>.entryPopup.<field> ...' }` (`HTTP 400 INVALID_APP_CONFIG`). **Safe Merger (`mergeEntryPopupSection` in `page.config.tsx`):** Truncates finite delays (`Math.trunc`) and falls back to base default (`true` / `2500`) without crashing if DB row contains legacy/corrupt data. |
| **`ERR-CFG-02`** | Phase 01 (**Implemented & Verified**) | Legacy text-only validator `validateSimpleSectionsPage()` on `entryPopup` | Pre-checks `FORBIDDEN_MAP_KEYS` on `Object.keys(rawPage)`, routes `entryPopup` exclusively through `validateEntryPopupSectionPatch()` for mixed primitives, and preserves strict non-empty string enforcement on `brandTitle`, `message`, `acceptLabel`, `ignoreLabel`, `closeAriaLabel` plus all other text sections (`topNav`, `sidebar`, `chatArea`, `infoPanel`, `inbox`, `thread`). |
| **`ERR-CFG-03`** | Phase 02 (**Implemented & Verified**) | Older persisted DB config or unit-test mock missing `pageConfig.entryPopup.enabled` / `autoShowOnEntry` / `autoShowDelayMs` | `resolveTimedEntryPopupSettings()` inside `ChatsPage/Page.tsx` & `InstagramEntryPage/Page.tsx` reads `pageConfig.entryPopup` with nullish fallback (`?? popupConfig.enabled` / `?? popupConfig.autoShowOnEntry` / `?? popupConfig.autoShowDelayMs`) and safely truncates/clamps finite delays (`>= 0`, `NaN` falls back to `popupConfig`). |
| **`ERR-CFG-04`** | Phase 03 (**Implemented & Verified**) | Saving `Global App Config` (`activeSection === 'global'`) must NOT overwrite `site.defaultChatId`, `profiles`, or omitted `popup` legacy keys; saving `Chat & Profile Defaults` (`activeSection === 'messaging'`) must NOT overwrite `site.appName`, `routing`, or `popup` | `admin/src/App.tsx` constructs explicit scoped PATCH payloads (`{ site: { appName }, routing, popup: { enabled, continueLabel, showTargetSelector } }` for `'global'`; `{ site: { defaultChatId }, profiles }` for `'messaging'`), relying on server `resolveGlobalAppConfig` partial merge. |
| **`ERR-CFG-05`** | Phase 03 (**Implemented & Verified**) | Switching Admin navigation between `'global'`, `'messaging'`, and `'page:*'` with `numErr` or unsaved `dirty` state | Unmounting `SettingControl` cleans `invalidJsonPaths` (`onJsonErrorChangeRef.current?.(pathStr, false)`) and `setInvalidJsonPaths([])` resets per-tab error lockouts on `onSelectSection`. `defaultChatId` & `profiles.apiTimeoutMs` retain client-side numeric validation + server integer range check (`defaultChatId > 0`, `apiTimeoutMs 500..60000`). |
