# 001 — Forensic Audit Report & Exact Scope Lock (`CONFIG-SEPARATION-UX-UPDATE`)

- **Locked Baseline:** [`../BASELINE/57_POST_ADMIN_SIDEBAR_DROPDOWN_PRE_CONFIG_REORG_BASELINE_FREEZE.md`](../BASELINE/57_POST_ADMIN_SIDEBAR_DROPDOWN_PRE_CONFIG_REORG_BASELINE_FREEZE.md) (`Baseline 57`)
- **Audit Method:** 100% live source-code & UI-screenshot inspection (`Screenshot_3_d04f80b6.png`, `src/`, `admin/src/`, `scripts/`) with zero assumptions.
- **Status at Freeze (`Baseline 57`):** **`0` runtime edits performed yet.** Pre-implementation audit & Scope Lock only.

---

## 0. বাংলা সারসংক্ষেপ (Executive Summary)

Admin Control Center V2-এর **`Global App Config`** সেকশনে বর্তমানে এমন কিছু কনফিগারেশন দেখানো হচ্ছে যেগুলো প্রকৃতপক্ষে **Entry Page-গুলোর নিজস্ব timed popup (`Auto Show On Entry`, `Auto Show Delay (ms)`)** এবং **shared chat/messaging dataset (`Default Chat ID`, `Profiles`)** নিয়ন্ত্রণ করে:

1. **`CFG-01` — Global `popup` বনাম Per-Entry `entryPopup` অস্পষ্টতা:**
   - `ChatsPage` ও `InstagramEntryPage` উভয়েরই নিজস্ব `entryPopup` (`brandTitle`, `message`, `acceptLabel`, `ignoreLabel`) নিজ নিজ `page.config.tsx` ও `page.manifest.json`-এ রয়েছে, কিন্তু পেজ লোড হওয়ার পর পপআপ **স্বয়ংক্রিয়ভাবে চালু হবে কিনা (`enabled`, `autoShowOnEntry`, `autoShowDelayMs`)** তা গ্লোবাল `GLOBAL_APP_CONFIG.popup` থেকে পড়া হচ্ছে।
   - ফলে অ্যাডমিন **Global App Config -> Popup**-এ গিয়ে `Auto Show On Entry` বা `Auto Show Delay (ms)` দেখেন, অথচ **Entry Pages -> ChatsPage** বা **InstagramEntryPage**-এর ভেতরে ওই পেজের নিজস্ব auto-popup অন/অফ বা delay নিয়ন্ত্রণ করতে পারেন না; এবং একটি পরিবর্তন করলে দুটি entry page-ই একসাথে প্রভাবিত হয়।
2. **`CFG-02` — `Site.defaultChatId` ও `Profiles` Global App Config-এ মিশে থাকায় বিভ্রান্তি:**
   - `admin/src/App.tsx` (line 389) সরাসরি `pages` ও `schemaVersion` বাদে বাকি সব (`site`, `routing`, `popup`, `profiles`) একসাথে **Global App Config**-এ রেন্ডার করে।
   - এর ফলে `Default Chat ID` ও `Profiles` (`Default Mode`, `Default Scope`, `Randomize On Reload`, `API Timeout (ms)`) `Global App Config`-এর মধ্যে দেখায়—যদিও এগুলো চ্যাট/মেসেজিং ডেটা-সেট ও প্রোফাইল জেনারেটরের ডিফল্ট, অ্যাপের গ্লোবাল রাউটিং/ব্র্যান্ডিং নয়।
3. **Backward Compatibility নিরাপত্তা নীতি:**
   - বিদ্যমান ডাটাবেস স্ন্যাপশট (`D1`, `SQLite`, `PostgreSQL`, `R2`, `KV`), `/api/config`, `/api/admin/config`, এবং `131/131` রিগ্রেশন টেস্ট ভেঙে না দেওয়ার জন্য JSON ওয়্যার-স্কিমা (`site`, `routing`, `popup`, `profiles`, `pages`) **১০০% backward-compatible** রাখা হবে।

---

## 1. Verified Forensic Findings (`CFG-01` & `CFG-02`)

### Finding `CFG-01`: Per-Entry Timed Auto-Popup Controls (`enabled`, `autoShowOnEntry`, `autoShowDelayMs`) Live in Global `popup` Instead of Each Entry Page's `entryPopup`

- **Exact Affected Source Files & Lines (`Baseline 57`):**
  1. `src/App.Config.ts` (lines `108–114`, `181–187`, `462–486`, `690–741`):
     ```ts
     export interface PopupConfig {
       enabled: boolean;
       autoShowOnEntry: boolean;
       autoShowDelayMs: number;
       continueLabel: string;
       showTargetSelector: boolean;
     }
     ```
     `POPUP_CONFIG` mixes two separate concerns:
     - **True Global Entry-to-Target Redirect Runner (`src/runner/entryPopup.tsx:29-57` & `src/App.tsx:579,652,674-685`):** `enabled`, `continueLabel`, `showTargetSelector`.
     - **Per-Entry Timed Notice Modal (`ChatsEntryPopup` & `InstagramEntryPopup`):** `autoShowOnEntry`, `autoShowDelayMs`.
  2. `src/components/entryPages/ChatsPage/page.config.tsx` (lines `9–15`, `63–70`, `100–141`) & `src/pages/entry/ChatsPage/page.manifest.json` (lines `34–40`):
     `ChatsEntryPopupConfig` currently only contains string copy (`brandTitle`, `message`, `acceptLabel`, `ignoreLabel`, `closeAriaLabel`) and uses string-only `mergeTextSection`.
  3. `src/components/entryPages/InstagramEntryPage/page.config.tsx` (lines `9–14`, `46–52`, `72–109`) & `src/pages/entry/InstagramEntryPage/page.manifest.json` (lines `20–25`):
     `InstagramEntryPopupConfig` similarly lacks `enabled`, `autoShowOnEntry`, `autoShowDelayMs`.
  4. `src/App.Config.ts` (lines `810–921`):
     `validateAppPagesPatch()` delegates all sections of `ChatsPage` (`entryPopup`, `topNav`, `sidebar`, `chatArea`, `infoPanel`) and `InstagramEntryPage` (`entryPopup`, `inbox`, `thread`) to `validateSimpleSectionsPage()` -> `validateTextSectionPatch()`, which **rejects booleans and numbers** (`if (typeof fieldValue !== 'string' || !fieldValue.trim())`).
  5. `src/pages/entry/ChatsPage/Page.tsx` (lines `56`, `107–136`) & `src/pages/entry/InstagramEntryPage/Page.tsx` (lines `49`, `63–90`):
     Both pages read `!popupConfig.enabled || !popupConfig.autoShowOnEntry` and `popupConfig.autoShowDelayMs` from global `popupConfig = GLOBAL_APP_CONFIG.popup` instead of `pageConfig.entryPopup`.

- **Root Cause & UX Impact:**
  - Opening **Admin Control Center -> Entry Pages -> `ChatsPage`** or **`InstagramEntryPage`** only allows editing popup text copy—there is no toggle to turn that page's entry popup on/off, toggle `autoShowOnEntry`, or tune `autoShowDelayMs` independently per entry page.
  - Meanwhile, **Global App Config -> Popup** displays `Auto Show On Entry` and `Auto Show Delay (ms)` globally, causing confusion (`Screenshot_3_d04f80b6.png`) and coupling both entry pages to a single timer.

- **Exact Architectural Fix (Zero Breaking Changes):**
  - Extend `ChatsEntryPopupConfig` (`src/components/entryPages/ChatsPage/page.config.tsx`), `InstagramEntryPopupConfig` (`src/components/entryPages/InstagramEntryPage/page.config.tsx`), and both `src/pages/entry/*/page.manifest.json` files (plus regenerated `src/generated/pages.manifest.gen.ts`) with:
    ```ts
    enabled: boolean;        // default: true
    autoShowOnEntry: boolean;// default: true
    autoShowDelayMs: number; // default: 2500 (integer 0..120000)
    ```
  - Add a dedicated mixed-type `resolveEntryPopupSection()` helper in both entry `page.config.tsx` files (pure JSON TypeScript, zero imports) and dedicated `validateEntryPopupPatch()` in `src/App.Config.ts` so `entryPopup` validates booleans (`enabled`, `autoShowOnEntry`), bounded integers (`autoShowDelayMs` `[0..120000]`), and non-empty strings while keeping `topNav`/`sidebar`/`chatArea`/`infoPanel`/`inbox`/`thread` strictly text-validated.
  - Update `ChatsPage/Page.tsx` and `InstagramEntryPage/Page.tsx` to read `enabled`, `autoShowOnEntry`, and `autoShowDelayMs` from `pageConfig.entryPopup` (independent per entry page!), while still honoring `disableAutoPopup` (`routing.autoTrgRouting` precedence guard) from `App.tsx`.
  - Keep `GLOBAL_APP_CONFIG.popup` intact at the API/DB schema level so existing persisted DB configs, `EntryPopup` runner (`src/runner/entryPopup.tsx`), and API tests continue working without migration breakage.

---

### Finding `CFG-02`: Shared Chat & Profile Settings (`site.defaultChatId`, `profiles`) + Entry Auto-Popup Fields Clutter `Global App Config` in Admin Control Center V2

- **Exact Affected Source Files & Lines (`Baseline 57`):**
  1. `admin/src/App.tsx` (lines `372–390`, `463–471`, `514–537`):
     ```ts
     const { pages: _ignoredPages, schemaVersion: _v, ...globalSections } = draftConfig || {};
     ```
     Lines `514–524` pass the unsplit `globalSections` (`site`, `routing`, `popup`, `profiles`) straight into `<ConfigSection targetObj={globalSections} ... />`.
  2. `admin/src/components/Sidebar.tsx` (lines `229–230`, `273–326`, `178–180`):
     `System` currently contains only `Overview & DB Health` (`'overview'`) and `Global App Config` (`'global'`), leaving no dedicated home for shared messaging/profile defaults (`site.defaultChatId` + `profiles`).
  3. `admin/src/components/ConfigSection.tsx` (lines `60–77`, `503–592`):
     `ConfigSection` renders every key inside `targetObj`, so `Site` displays `Default Chat ID`, `Popup` displays `Auto Show On Entry` + `Auto Show Delay (ms)`, and `Profiles` displays all 4 profile generator keys right inside `Global App Config`.
  4. `admin/src/types.ts` (lines `90–96`):
     `AdminSection` union supports `'overview' | 'global' | 'page:${string}' | 'live-data' | 'history' | 'json-inspector'`, lacking a dedicated `'messaging'` section for shared chat & profile defaults.

- **Root Cause & UX Impact:**
  - Admins inspecting `Global App Config` (`Screenshot_3_d04f80b6.png`) see chat/conversation settings (`Default Chat ID`, `Profiles` mode/scope/randomize/timeout) and page popup timers (`Auto Show On Entry`, `Auto Show Delay (ms)`) mixed together with app-wide routing (`Routing`), making it look like `ChatsPage`-specific settings leaked into `Global App Config`.

- **Exact Architectural Fix:**
  - Keep `/api/config` and `/api/admin/config` wire format (`{ schemaVersion, site, routing, popup, profiles, pages }`) 100% untouched.
  - Reorganize Admin Control Center V2 (`admin/src/`):
    1. Add `'messaging'` (`Chat & Profile Defaults`) to `AdminSection` (`admin/src/types.ts` & `STATIC_SECTIONS` in `admin/src/App.tsx`), listed cleanly inside the collapsible `System` group in `admin/src/components/Sidebar.tsx` (`System` count `3`: `Overview & DB Health`, `Global App Config`, `Chat & Profile Defaults`).
    2. **Clean `Global App Config` (`activeSection === 'global'`):** Pass a scoped view object (`site: { appName }`, `routing`, `popup: { enabled, continueLabel, showTargetSelector }`) so it contains **only** true app-wide Site Identity, Routing (`defaultView`, `activeEntryPageId`, `activeTrgPageId`, `triggerTargetMap`, `allowUrlOverride`, `autoTrgRouting`, `autoTrgRoutingDelayMs`), and Entry Redirect Runner (`enabled`, `continueLabel`, `showTargetSelector`) controls—with `Save Changes` sending a targeted patch `{ site: { appName }, routing, popup: { enabled, continueLabel, showTargetSelector } }` (so saving Global never overwrites `site.defaultChatId`, `profiles`, or legacy `popup` fields unintentionally!).
    3. **Dedicated `Chat & Profile Defaults` (`activeSection === 'messaging'`):** Pass `{ site: { defaultChatId }, profiles }` so admins have a clear, dedicated home for `Default Chat ID` (shared by `ChatsPage` & `InstagramEntryPage`) and `Profiles` (`defaultMode`, `defaultScope`, `randomizeOnReload`, `apiTimeoutMs`), saving `{ site: { defaultChatId }, profiles }`.
    4. **Per-Page `Entry Popup` in `Entry Pages -> ChatsPage` & `Entry Pages -> InstagramEntryPage`:** Automatically displays `Enabled`, `Auto Show On Entry`, and `Auto Show Delay (ms)` alongside `Brand Title`, `Message`, `Accept Label`, `Ignore Label` via existing `ConfigSection` controls (`Toggle` + `Input type="number"` + numeric validation guard!).

---

## 2. Exact Per-Phase Scope Locks (Non-Negotiable Boundaries)

| Phase | Allowed Files (Strict Scope Lock) | Out-of-Scope (Must NOT Touch) |
| :--- | :--- | :--- |
| **Phase 01: Core EntryPopup Config Schema, Validators & Manifest Parity** | `src/components/entryPages/ChatsPage/page.config.tsx`, `src/components/entryPages/InstagramEntryPage/page.config.tsx`, `src/pages/entry/ChatsPage/page.manifest.json`, `src/pages/entry/InstagramEntryPage/page.manifest.json`, `src/generated/pages.{manifest,ui}.gen.ts` (via `npm run pages:sync`), `src/App.Config.ts`, `src/App.Config.test.ts`, `src/components/pageConfig.test.ts` | `src/pages/**/Page.tsx`, `src/App.tsx`, `src/runner/**`, `admin/**`, `functions/**`, `server.ts`, `manage/**`, `docs/**` |
| **Phase 02: Entry Pages Per-Page Timed Auto-Popup Wiring** | `src/pages/entry/ChatsPage/Page.tsx`, `src/pages/entry/InstagramEntryPage/Page.tsx`, `src/runner/entryRouting.test.ts` *(only if adding per-page popup resolution coverage; zero CSS/layout/component structure changes)* | `src/App.Config.ts`, `src/components/entryPages/**/sections/*`, `src/pages/trg/**`, `admin/**`, `functions/**`, `server.ts`, `manage/**`, `docs/**` |
| **Phase 03: Admin Control Center V2 UX Separation (`Global` vs `Chat & Profile Defaults` vs `Entry Pages`)** | `admin/src/types.ts`, `admin/src/App.tsx`, `admin/src/components/Sidebar.tsx`, `admin/src/components/ConfigSection.tsx` *(only if label/tooltip clarity is needed for `popup` card title -> e.g. `Entry Redirect Popup`)*, `admin/dist/*` (rebuilt via `npm run build:admin`) | `src/**`, `functions/**`, `server.ts`, `manage/**`, `docs/**`, `admin/src/{api.ts,index.css}`, `LiveDataSection.tsx`, `HistorySection.tsx`, `OverviewSection.tsx` |
| **Phase 04: Regression Tests, Docs Sync & `Baseline 58` Freeze** | `scripts/adminApp.test.ts`, `docs/reference/configuration.md`, `manage/schema/entry-page.props.schema.md` *(if needed)*, `project/**`, `notes/**`, `MEMORY.md` | Zero runtime source code edits (`src/**/*.ts*` except tests, `admin/src/**`, `functions/**`, `server.ts`, `manage/app.js`) |
