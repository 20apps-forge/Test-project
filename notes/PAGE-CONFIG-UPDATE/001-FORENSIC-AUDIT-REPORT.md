# 001 — Per-Page `page.config.tsx` Forensic Audit Report (Baseline 06 Matched)

**Audit Timestamp:** `2026-12-03T07:36:30-08:00`  
**Anchored Baseline:** [`../BASELINE/06_CLOUDFLARE_VERIFIED_BASELINE_FREEZE.md`](../BASELINE/06_CLOUDFLARE_VERIFIED_BASELINE_FREEZE.md)  
**Source Code Edits During Audit:** `0` (verified live on disk; `npm run lint` `0` errors, `npm test` `44/44`, `npm run cf:build` `698ms`)

---

## 1. Audited Findings & Exact Code Proofs (`PC-01` through `PC-06`)

### Finding PC-01 — No Per-Page `page.config.tsx` Files Exist in Any Page Component Folder
- **Severity:** Structural Gap (Requested Feature Missing)
- **Exact File & Barrel Proof:**
  1. `src/components/entryPages/ChatsPage/index.ts` (lines `1–4`): exports only `./layout`, `./sections`, `./ui`, `./entryPopup` — **no** `page.config.tsx`.
  2. `src/components/entryPages/InstagramEntryPage/index.ts` (lines `1–2`): exports only `./ui`, `./entryPopup` — **no** `page.config.tsx`.
  3. `src/components/entryPages/WorkspacePage/index.ts` (lines `1–2`): exports only `./ui`, `./entryPopup` — **no** `page.config.tsx`.
  4. `src/components/trgpages/SupportPage/index.ts` (lines `1–2`): exports only `./ui`, `./trgPopup` — **no** `page.config.tsx`.
  5. `src/components/trgpages/windowsLight/index.ts` (lines `1–3`): exports only `./backgroundResolver`, `./sections`, `./trgPopup` — **no** `page.config.tsx`.
- **Scope-Locked Target Phase:** `Phase 01`.

### Finding PC-02 — Entry Pages Hardcode Popup Copy, Placeholders, Empty States & Section Labels Directly in TSX
- **Severity:** Maintainability & Future Database-Freedom Gap
- **Exact Code Proofs:**
  1. `src/components/entryPages/ChatsPage/entryPopup.tsx` (lines `55–84`):
     ```tsx
     <h2 id="chats-entry-popup-logo" ...>facebook.</h2>
     <p ...>
       Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do
       eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad
       minim veniam.
     </p>
     <button ...>Accept</button>
     <button ...>Ignore</button>
     ```
  2. `src/components/entryPages/ChatsPage/layout/TopNav.tsx` (lines `50–56`), `ChatSidebar.tsx` (lines `42–94`), `ChatComposer.tsx` (lines `89–97`), `ChatArea.tsx` (lines `74–76, 171, 223–225`), and `ChatInfoPanel.tsx` (lines `46–96`): all UI copy (`"Search Facebook"`, `"Chats"`, `"Search Messenger"`, `"No conversations match your filter."`, `"Reset filters"`, `"Aa"`, `"Select a conversation to view messages."`, `"Theme accent: Classic Blue"`, `"Open Support Center"`) is inline JSX text.
  3. `src/components/entryPages/InstagramEntryPage/entryPopup.tsx` (lines `36–64`) & `src/entryPages/InstagramEntryPage.tsx` (lines `76–117, 195, 208, 274, 303`): hardcodes `"Instagram"`, popup message, `"Accept"`, `"Ignore"`, `"Direct Messages"`, `"Search Direct"`, `"Message..."`, `"Support Center"`.
  4. `src/components/entryPages/WorkspacePage/entryPopup.tsx` (lines `36–64`) & `src/entryPages/WorkspacePage.tsx` (lines `203–208, 226, 301, 455, 578`): hardcodes `"Workspace"`, popup message, `"Accept"`, `"Ignore"`, and panel headings.
- **Scope-Locked Target Phase:** `Phase 01` (extract defaults) -> `Phase 03` (wire optional props with 1:1 fallback parity).

### Finding PC-03 — Target Pages (`SupportPage` & `windowsLight`) Hardcode `trgPopup` & `NoticeModels` Content
- **Severity:** Maintainability & Per-Page Config Isolation Gap
- **Exact Code Proofs:**
  1. `src/components/trgpages/SupportPage/trgPopup.tsx` (lines `18–38`):
     ```ts
     export const SUPPORT_TRG_POPUPS: Record<SupportTrgPopupId, SupportTrgPopupDefinition> = {
       'support-notice': {
         id: 'support-notice',
         title: 'Support Notice',
         message: 'Review the selected support details before continuing with your request.',
         confirmLabel: 'Continue',
         cancelLabel: 'Close',
       },
       'ticket-confirm': {
         id: 'ticket-confirm',
         title: 'Confirm Request',
         message: 'Your support request will be logged inside Workspace Tasks for follow-up.',
         confirmLabel: 'Confirm',
         cancelLabel: 'Cancel',
       },
     };
     ```
     Plus `src/trgpages/SupportPage.tsx` (lines `78–221`): `"Recommended Help Topics"`, `"Submit a Support Request"`, placeholders, and `"Submit Support Ticket"`.
  2. `src/components/trgpages/windowsLight/trgPopup.tsx` (lines `49–71, 121–207`), `src/components/trgpages/windowsLight/sections/NoticeModels.tsx` (lines `56–120`), and `src/trgpages/windowsLight.tsx` (lines `77–98`):
     - `TopBannerTrgPopup`: `"DemoDesk — Lorem Ipsum Notice Banner"`, 2 Lorem Ipsum paragraphs, `"Close top banner"`.
     - `MainDialogTrgPopup`: `"DemoDesk Preference Center"`, `"Lorem Ipsum Review Completed"`, `"Demo Preferences Updated"`, description paragraph, `"DemoDesk"`, `"Decline"`, `"Confirm"`.
     - `windowsLight.tsx`: feedback messages (`"Lorem ipsum: selection declined (demo)."`, `"Lorem ipsum: selection confirmed (demo)."`), empty state (`"All mockup popups are closed."`, `"Reopen"`).
     - `FloatingCardNoticeModel`: `"DemoDesk"`, `"Lorem Ipsum Help"`, `"Open Workspace"`.
     - `BottomBarNoticeModel`: `"Notice: Lorem ipsum dolor sit amet, consectetur adipiscing elit."`, `"Workspace"`, `"Back"`.
- **Scope-Locked Target Phase:** `Phase 01` -> `Phase 03`.

### Finding PC-04 — Root `src/App.Config.ts` Has No `pages` Namespace & Rejects Per-Page Config Patches
- **Severity:** High (Blocks Unified Root Linking & `/api/config` DB Persistence)
- **Exact Code Proof (`src/App.Config.ts` lines `89–95, 178, 334–338`):**
  ```ts
  export interface GlobalAppConfig {
    schemaVersion: number;
    site: SiteConfig;
    routing: RoutingConfig;
    popup: PopupConfig;
    profiles: ProfileDefaultsConfig;
  }
  ...
  const ALLOWED_TOP_LEVEL_KEYS = new Set(['site', 'routing', 'popup', 'profiles']);
  ...
  for (const key of Object.keys(input)) {
    if (!ALLOWED_TOP_LEVEL_KEYS.has(key)) {
      return { ok: false, error: `Unknown config section "${key}".` };
    }
  }
  ```
- **Impact:** Any `PATCH /api/config` payload containing `{ pages: { ... } }` fails immediately with `400 INVALID_APP_CONFIG`. Furthermore, `GLOBAL_APP_CONFIG` does not yet index per-page defaults using `ENTRY_PAGE_IDS` (`'facebook-messenger'`, `'instagram-direct'`, `'workspace-control'`) and `TRG_PAGE_IDS` (`'support-center'`, `'windows-light-page'`).
- **Scope-Locked Target Phase:** `Phase 02`.

### Finding PC-05 — Cloudflare Worker `functions/tsconfig.json` vs `.tsx` Module Resolution Risk
- **Severity:** High (Build/Lint Risk if Ignored)
- **Exact Code Proof:**
  1. `functions/tsconfig.json` (lines `1–15`) uses `"lib": ["ES2022"]`, `"types": ["@cloudflare/workers-types"]`, `"noEmit": true`, and **does NOT define `"jsx"` or `"allowImportingTsExtensions"`**.
  2. `src/core/apiEngine.ts` (lines `25–31`) imports `../App.Config`, and `functions/api/[[path]].ts` imports `../../src/core/apiEngine`.
- **Critical Constraint:** If `src/App.Config.ts` imports `page.config.tsx` files directly:
  - All 5 `page.config.tsx` files MUST be **100% pure JSON-serializable TypeScript** (0 JSX syntax, 0 React/DOM/CSS imports), AND imports inside `App.Config.ts` must be extensionless (`./components/entryPages/ChatsPage/page.config`).
  - `functions/tsconfig.json` compatibility must be verified under `npm run lint:functions` (adding `"jsx": "react-jsx"` to `functions/tsconfig.json` ONLY if TypeScript requires `"jsx"` to parse `.tsx` data files, while continuing to enforce `0` JSX/React runtime imports in Worker unit checks).
- **Scope-Locked Target Phase:** `Phase 01` & `Phase 02`.

### Finding PC-06 — `App.tsx`, `EntryPageRenderer`, and `TrgPageRenderer` Do Not Forward `appConfig.pages`
- **Severity:** Medium (Runtime/DB Config Cannot Flow Into Pages Without Prop Pass-Through)
- **Exact Code Proof:**
  - `src/App.tsx` (lines `545–686`) passes `popupConfig={appConfig.popup}` to `EntryPageRenderer` (`line 614`) and `EntryPopup` (`line 677`), and `appConfig={appConfig}` only to `WorkspacePage` (`line 579`). Neither `ChatsPage`, `InstagramEntryPage`, `SupportPage`, nor `WindowsLightPage` receives per-page config overrides yet.
- **Scope-Locked Target Phase:** `Phase 03`.

---

## ২. সংক্ষিপ্ত বাংলা / Banglish সারাংশ (Audit Report Summary)

1. **`PC-01`:** বর্তমানে ৫টি পেজের (`ChatsPage`, `InstagramEntryPage`, `WorkspacePage`, `SupportPage`, `windowsLight`) কোনো ফোল্ডারেই `page.config.tsx` নেই।
2. **`PC-02` ও `PC-03`:** সব entry popup, `trgPopup`, `NoticeModels` (`topBannerPopup`, `mainDialogPopup`, `floatingCardNotice`, `bottomBarNotice`), placeholder ও notice টেক্সট সরাসরি component ফাইলের ভেতরে hardcoded অবস্থায় আছে।
3. **`PC-04`:** `src/App.Config.ts`-এ `pages` সেকশন নেই, ফলে `/api/config` এখন প্রতি পেজের আলাদা কনফিগ সেভ বা ভ্যালিডেট করতে পারে না (`400 Unknown config section "pages"` রিটার্ন করে)।
4. **`PC-05`:** সবচেয়ে জরুরি টেকনিক্যাল দিক হলো `functions/api/[[path]].ts` -> `apiEngine.ts` -> `App.Config.ts` চেইন। তাই প্রতিটা `page.config.tsx` অবশ্যই **pure JSON-serializable data/types** হতে হবে (কোনো JSX বা React/DOM ইমপোর্ট ছাড়া), এবং `npm run lint:functions` ও `npm run cf:build` প্রতি ধাপে যাচাই করতে হবে।
5. **`PC-06`:** `App.tsx` থেকে প্রতিটি পেজ ও পপআপে **optional** `config` prop পাস করলে কোনো ডিফল্ট UI/ফিচার না ভেঙে সরাসরি `page.config.tsx` -> `App.Config.ts` -> Database/KV থেকে কন্ট্রোল চালু হবে।
