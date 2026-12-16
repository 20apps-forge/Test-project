# Forensic Audit Report (`034`) — `/manage/` Scope-Locked & Full Project Verification

> **Audit Mode:** 100% Source-Code & Live-CLI Verified (Zero Guesswork, Zero Markdown Copy, Zero Source Modifications)
> **Scope:** Primary focus locked on **`/manage/`** portal (`manage/index.html`, `manage/app.js`, `manage/zip.js`, `manage/styles.css`, `manage/MANIFEST.md`, `manage/schema/*`, `manage/docs/*`, `scripts/manageApp.test.ts`), expanded across **`src/`**, **`admin/`**, **`functions/`**, **`scripts/`**, **`server.ts`**, and deployment configs.
> **Live Verification Snapshot (`2026-12-16`):**
> - `npm run lint` (`lint:app`, `lint:functions`, `lint:admin`) -> **PASS** (`exit 0`)
> - `npm test` *(clean state, before `build:admin`)* -> **FAIL `3 / 143`** (`scripts/adminApp.test.ts:483, 532, 578` — `ENOENT: admin/dist/assets`)
> - `npm run cf:build:all` -> **PASS** (`exit 0`; `dist/`, `.wrangler/functions-dist/`, `admin/dist/`, `manage` check)
> - `npm test` *(after `cf:build:all` built `admin/dist/`)* -> **PASS `143 / 143`** (`16` suites)

---

## 1. Executive Summary & Verified Counts

- **Total Verified Bugs / Mismatches:** **`21`**
  - **High Severity:** **`5`** (`MNG-01`, `MNG-02`, `MNG-03`, `INFRA-01`, `INFRA-02`)
  - **Medium Severity:** **`7`** (`MNG-04`, `MNG-05`, `MNG-06`, `MDOC-01`, `MDOC-02`, `PUB-01`, `INFRA-03`)
  - **Low Severity:** **`9`** (`MNG-07`, `MNG-08`, `MNG-09`, `MDOC-03`, `MDOC-04`, `PUB-02`, `PUB-03`, `INFRA-04`, `INFRA-05`)
- **Breakdown by Area:**
  - **`/manage/` Portal Runtime, Codegen, Export & UI (`MNG-01`–`MNG-09`):** `9` bugs (`3` High, `3` Medium, `3` Low)
  - **`/manage/` Schema & Manifest Documentation (`MDOC-01`–`MDOC-04`):** `4` mismatches (`2` Medium, `2` Low)
  - **Public App (`src/`) & Pages Config Parity (`PUB-01`–`PUB-03`):** `3` bugs (`1` Medium, `2` Low)
  - **Backend, Test DX, Admin V2 & Cloudflare Infra (`INFRA-01`–`INFRA-05`):** `5` bugs (`2` High, `1` Medium, `2` Low)
- **Recommended Implementation Roadmap:** **`5` Scope-Locked Phases** *(summary in Section 6; no implementation edits applied yet)*.

---

## 2. 100% Real / Working vs. Intentional Demo / Static / Read-Only Features

এই তালিকাটি বাস্তব সোর্স কোড যাচাই করে তৈরি, যাতে কোনো ইচ্ছাকৃত read-only/demo ডিজাইনকে ভুল করে bug হিসেবে ধরা না হয়:

### A. 100% Real & Working Features
1. **Multi-Page JSON Manifest Discovery & Sync (`scripts/sync-pages.ts`, `src/generated/pages.*.gen.ts`):**
   - `2` entry packages (`ChatsPage` -> `facebook-messenger`, `InstagramEntryPage` -> `instagram-direct`) এবং `2` target packages (`SupportPage` -> `support-center`, `windowsLight` -> `windows-light-page`) ডাইনামিকভাবে রেজিস্টার্ড ও বিল্ড হয়।
2. **Database-Hydrated Config & State (`src/core/apiEngine.ts`, `functions/api/[[path]].ts`, `server.ts`):**
   - Public `/api/config`, `/api/chats`, `/api/workspace/tasks` এবং Admin `/api/admin/*` সব Endpoint Express (`node:sqlite` / `pg` / `neon`) এবং Cloudflare Pages Functions (`cloudflare-d1+r2` / `cloudflare-d1` / `neon-postgres` / `cloudflare-r2` / `cloudflare-kv`) দুই জায়গাতেই এক ইঞ্জিনে চলে।
   - `API_AUTH_TOKEN` সেট না থাকলে Cloudflare Pages Functions-এ `/api/admin/*` fail-closed `503 ADMIN_AUTH_NOT_CONFIGURED` রিটার্ন করে (`src/core/apiEngine.ts:1779-1785`, `functions/api/[[path]].ts`) — এটি intentional security guard।
3. **Standalone Admin Control Center V2 (`admin/`):**
   - React 19 + Vite 8 + Tailwind v4 SPA; `ConfigSection` (Global App Config, Chat & Profile Defaults, per-page config forms + JSON fallback), `LiveDataSection` (chats, messages, profiles, tasks CRUD), `HistorySection` (snapshot list + rollback), `JsonInspectorSection`, `LivePreviewPane` (`1440px` / `390px`), `sessionStorage` সেশন persistence (`admin-v2-session`), এবং `Global App Config` থেকে `autoShowOnEntry` / `autoShowDelayMs` ইচ্ছাকৃতভাবে আলাদা রাখা হয়েছে (verified in `scripts/adminApp.test.ts:556-558`)।
4. **Public Entry/Target Routing & Dynamic Features (`src/App.tsx`, `src/runner/`, `src/trgCore/`):**
   - URL params (`?view=`, `?entry=`, `?trg=`, `?chat=`), timed EntryPopup ও independent `autoTrgRouting`, USA Girls Profile Generator (`randomuser.me` + deterministic PRNG built-in fallback), chat filter tabs (`All`/`Unread`/`Groups`/`Communities`), sidebar search, in-chat message search, `windowsLight` background audio unlock ও `resolvePopupDismissPolicy` লক/ইগনোর লজিক সম্পূর্ণ কার্যকর।
5. **`/manage/` In-Browser Session Workflow (`manage/app.js`, `manage/zip.js`):**
   - ব্রাউজারে প্রজেক্ট ফোল্ডার বা `.zip` লোড, `page.manifest.json` স্ট্রাকচার ভ্যালিডেশন, নতুন পেজ প্যাকেজ `.zip`/ফোল্ডার ইনস্টল (root থেকে `page.manifest.json` + `Page.tsx`), path-traversal protection (`normalizeSafeRelativePath`), prototype-pollution guard (`hasForbiddenKeyDeep`), এবং ক্লিন `.zip` এক্সপোর্ট বাস্তবে কাজ করে (সীমাবদ্ধতা ও বাগগুলো Section 3-এ)।

### B. Intentional Static / Demo / Mock Surfaces (Bug নয়)
1. **TopNav Secondary Channels (`src/components/entryPages/ChatsPage/sections/TopNav.tsx`):** `Video`, `Friends`, `Marketplace`, `Gaming` ট্যাবগুলো শুধু active UI state দেখায়; কোনো আলাদা ফিড পেজ নেই (pure read-only entry shell)।
2. **Public Messenger / Instagram Chat Composer & Call Controls:** `ChatsPage` এবং `InstagramEntryPage`-এ লাইভ মেসেজ সেন্ডিং ইনপুট বা WebRTC audio/video কল নেই; chat call/info অ্যাকশনগুলো target popup/support flow-এ রুট করে।
3. **Static Right Info Panel Items (`ChatsPage`):** `Customize chat`, `Shared media`, `Privacy & support` accordion আইটেমগুলো read-only ডেমো কনটেন্ট।
4. **`windowsLight` Target Page (`src/pages/trg/windowsLight/Page.tsx`):** `"DemoDesk — Lorem Ipsum"` টেক্সট, allow/deny feedback স্ট্রিং এবং সিমুলেটেড notice/dialog মডেলগুলো ইচ্ছাকৃত UI ডেমো — কোনো OS বা সিস্টেম অ্যাকশন চালায় না।

---

## 3. Area 1 — `/manage/` Portal Exact Forensic Bug Report (`MNG-01`–`MNG-09`)

### `MNG-01` [HIGH] — `/api/health` Contract Mismatch Causes Misleading `storage=memory` Status
- **Files & Lines:**
  - `manage/app.js:906-923`
  - `src/core/apiEngine.ts:1766-1773` vs `1831-1847`
  - `scripts/manageApp.test.ts:880-904`
- **Root Cause:** `loadLiveDevRuntimeStatus()` `/api/health` থেকে `health.storageMode` পড়ে এবং না পেলে `'memory'` ফলব্যাক দেয়। কিন্তু `apiEngine.ts`-এ unauthenticated `/api/health` ইচ্ছাকৃতভাবে `storageMode` বাদ দিয়ে শুধু `{ ok, service, timestamp }` রিটার্ন করে (`storageMode` কেবল authenticated `/api/admin/health`-এ আছে)। এদিকে `manageApp.test.ts` মক `/api/health`-এ ভুয়া `storageMode: 'sqlite'` দিয়ে এই বাগটি আড়াল করে রেখেছে।
- **Proof (`manage/app.js:906-923`):**
```js
    const [healthRes, cfgRes] = await Promise.all([
      fetch('/api/health'),
      fetch('/api/config'),
    ]);
    if (!healthRes.ok || !cfgRes.ok) return;
    const health = await healthRes.json();
    const { config } = await cfgRes.json();
    if (config && config.pages && session.manifests.length === 0) {
      const serviceLabel = health.service || 'local-api';
      const storageLabel = health.storageMode || 'memory';
      const installedCount = Object.keys(config.pages).length;
      addLog(
        'info',
        `Connected to local dev runtime (${serviceLabel}, storage=${storageLabel}, pages=${installedCount})`
      );
      document.getElementById('liveRuntimeMeta').textContent =
        `${serviceLabel} · ${storageLabel} · ${installedCount} pages`;
    }
```
- **Proof (`src/core/apiEngine.ts:1766-1773`):**
```ts
        return respondJson(
          {
            ok: storageHealthy,
            service: 'messenger-clone-api',
            timestamp: new Date().toISOString(),
          },
          status
        );
```

---

### `MNG-02` [HIGH] — `doDeletePage()` Leaves Stale `modifiedFiles`, Records New-Deleted Pages in `removed`, & Ignores Compatibility Barrels
- **File & Lines:** `manage/app.js:677-699`
- **Root Cause:**
  1. `session.files` থেকে পেজ ফোল্ডার ডিলিট করলেও `session.modifiedFiles` থেকে ডিলিট হওয়া ফাইল পাথ রিমুভ করে না (যেমন আগে ওই পেজের ম্যানিফেস্ট এডিট করে পরে ডিলিট করলে `Changes` ভিউতে ডিলিট হওয়া ফাইল `modified` হিসেবে থেকে যায়)।
  2. একই সেশনে `added` করা কোনো নতুন পেজ ডিলিট করলে `session.added` থেকে সরালেও লাইন `691`-এ `session.removed.push(m)` চালায় — ফলে `Session Removed` কাউন্ট ও তালিকা ভুল হয়।
  3. Built-in পেজের compat barrels (`src/entryPages/<Folder>.tsx` / `src/trgpages/<Folder>.tsx`) বা `App.Config.ts`-এর `ENTRY_PAGE_IDS`/`TRG_PAGE_IDS` সম্পর্কে কোনো ওয়ার্নিং বা ক্লিনআপ নেই।
- **Proof (`manage/app.js:686-695`):**
```js
  const prefix = `src/pages/${m.group}/${m.folderName}/`;
  for (const key of Array.from(session.files.keys())) {
    if (key.startsWith(prefix)) session.files.delete(key);
  }
  session.added = session.added.filter((a) => a.pageId !== m.pageId);
  session.removed.push(m);
  parseManifestsFromSessionFiles();
  const ok = regenerateCodegenFiles();
```

---

### `MNG-03` [HIGH] — Flat Config Editor `null` Corruption & Blur/DOM-Rebuild Click Race
- **Files & Lines:** `manage/app.js:438-460, 510-519, 534-563, 606-617` & `manage/styles.css:85-87`
- **Root Cause:**
  1. `flattenConfig()` লাইন `448`-এ `else if (v && typeof v === 'object')` ব্যবহার করায় `null` মান নিচে `else` ব্লকে পড়ে `type: typeof null` = `'object'` পায়! ফলে `badge-object` (যা `styles.css:85-87`-এ নেই) রেন্ডার হয় এবং এডিট করলে `"null"` স্ট্রিং হয়ে সেভ হয় (`else` ব্রাঞ্চের `raw.trim()` স্ট্রিংয়ে রূপান্তর করে)।
  2. `editFlatRow()` লাইন `553`-এ `input.addEventListener('blur', () => finish(true))` দিয়ে `applyFlatEdit()` -> `renderDetailModalBody(m)` চালায়, যা পুরো `#pageDetailBody.innerHTML` মুছে পুনর্নির্মাণ করে। ফলে একটি ফিল্ড এডিটরত অবস্থায় ইউজার অন্য সারির `Edit` বাটনে ক্লিক করলে `blur` ইভেন্ট `click`-এর আগেই বাটনটি DOM থেকে মুছে ফেলে এবং পরের ক্লিক হারিয়ে যায়।
- **Proof (`manage/app.js:448-457, 553-562`):**
```js
    } else if (v && typeof v === 'object') {
      flattenConfig(v, keyPath, rows);
    } else {
      rows.push({
        key: keyPath,
        value: v,
        type: typeof v,
        locked: k === 'pageId' || k === 'id',
      });
    }
```
```js
  input.addEventListener('blur', () => finish(true));
  input.addEventListener('keydown', (e) => {
```

---

### `MNG-04` [MEDIUM] — `installPageEntries()` Skips `shouldExcludePath()`, `Page.tsx` Contract Checks, & Stale Target Cleanup
- **File & Lines:** `manage/app.js:766-862` (compare with lines `720-725` and `manage/AGENTS.md` Rules 1 & 6)
- **Root Cause:** প্রজেক্ট ইম্পোর্টে `shouldExcludePath(rel)` চললেও (`723`, `755`), পেজ প্যাকেজ ইনস্টলার `installPageEntries()`-এ `shouldExcludePath` কল করা হয়নি (`783`, `842-846`) — তাই প্যাকেজ ZIP-এর ভেতর থাকা `.env`, `.DS_Store`, `wrangler.toml` সরাসরি `session.files`-এ ঢুকে পড়ে। এছাড়া `Page.tsx`-এ `export default` আছে কিনা বা নিষিদ্ধ `node:*` ইম্পোর্ট আছে কিনা তা যাচাই করা হয় না, এবং ইনস্টলের আগে `targetPrefix`-এর পুরনো অবাঞ্ছিত ফাইল ক্লিন করা হয় না।
- **Proof (`manage/app.js:780-796, 840-846`):**
```js
  for (const [safePath, data] of safeEntries) {
    let rel = safePath;
    if (stripPrefix && rel.startsWith(stripPrefix)) rel = rel.slice(stripPrefix.length);
    if (rel) normalized.set(rel, data);
  }
...
  if (!normalized.has('Page.tsx')) {
    showToast('error', 'Page package must contain Page.tsx at root.');
    addLog('error', 'Import rejected: Page.tsx not found at root of page package.');
    return;
  }
...
  const targetPrefix = `src/pages/${manifest.group}/${manifest.folderName}/`;
  const insertedKeys = [];
  for (const [rel, data] of normalized.entries()) {
    const fullKey = targetPrefix + rel;
    session.files.set(fullKey, data);
    insertedKeys.push(fullKey);
  }
```

---

### `MNG-05` [MEDIUM] — ZIP Export Exclusion Misses Nested `node_modules/`, `.wrangler/`, `.aistudio/`, & Local SQLite DBs
- **Files & Lines:** `manage/app.js:2-11, 36-56` vs `vite.config.ts:251-255`
- **Root Cause:** `EXCLUDED_EXPORT_PREFIXES` ও `shouldExcludePath()` শুধু রুট `node_modules/`, `admin/node_modules/`, `.wrangler/`, `data/` বাদ দেয়; কিন্তু `manage/.wrangler/`, `admin/.wrangler/`, যেকোনো nested `*/node_modules/`, `.aistudio/`, `public/assets/aistudio/` (যা `vite.config.ts`-এ প্রোডাকশন বিল্ড থেকে স্ক্রাব করা হয়), এবং `data/`-এর বাইরের `*.sqlite`, `*.db`, `*.db-wal`, `*.db-shm` ফাইল এক্সপোর্টে থেকে যায়।
- **Proof (`manage/app.js:2-11`):**
```js
const EXCLUDED_EXPORT_PREFIXES = [
  'manage/',
  'node_modules/',
  'dist/',
  'admin/node_modules/',
  'admin/dist/',
  '.wrangler/',
  '.git/',
  'data/',
];
```

---

### `MNG-06` [MEDIUM] — `regenerateCodegenFiles()` Output Order & Header Drift vs. `scripts/sync-pages.ts`
- **Files & Lines:** `manage/app.js:298-314` vs `scripts/sync-pages.ts:111-176`
- **Root Cause:** `/manage/`-এ জেনারেট করা `pages.manifest.gen.ts` ও `pages.ui.gen.ts`-এর কমেন্ট হেডার আলাদা এবং `INSTALLED_ENTRY_MANIFESTS` / `INSTALLED_TRG_MANIFESTS`-এর আগে `PAGE_MANIFESTS` থাকার ক্রম উল্টো (`sync-pages.ts`-এ `PAGE_MANIFESTS` ১ম, `manage/app.js`-এ ৩য়)। ফলে `/manage/` থেকে এক্সপোর্ট করার পর `npm run pages:sync` চালালে অপ্রয়োজনীয় গিট ডিফ তৈরি হয়।
- **Proof (`manage/app.js:298` vs `scripts/sync-pages.ts:111-121`):**
```js
const manifestGen = `/* eslint-disable */\n// AUTO-GENERATED BY /manage/ Page Manager — DO NOT EDIT MANUALLY.\nimport type { PageManifestJson } from '../core/pageManifest';\n\nexport const INSTALLED_ENTRY_MANIFESTS: ... \n\nexport const INSTALLED_TRG_MANIFESTS: ... \n\nexport const PAGE_MANIFESTS: ...`;
```
```ts
// scripts/sync-pages.ts:117-121:
export const PAGE_MANIFESTS: Record<string, PageManifestJson> = ...
export const INSTALLED_ENTRY_MANIFESTS: readonly PageManifestJson[] = ...
export const INSTALLED_TRG_MANIFESTS: readonly PageManifestJson[] = ...
```

---

### `MNG-07` [LOW] — Pre-Import `Codegen & Config` Table Falsely Shows `synced`
- **File & Lines:** `manage/app.js:415-436`
- **Root Cause:** কোনো প্রজেক্ট ইম্পোর্ট না করা সত্ত্বেও (`session.files.size === 0`), `renderConfigFilesTable()` শুরুতেই `pages.manifest.gen.ts` ও `pages.ui.gen.ts`-এর পাশে সবুজ `synced` ব্যাজ দেখায়। পাশাপাশি `src/globalAsset/index.ts`, `migrations/0001_initial.sql`, এবং `wrangler.template.toml` রেফারেন্স লিস্টে অনুপস্থিত।
- **Proof (`manage/app.js:422-429`):**
```js
  document.getElementById('configTableBody').innerHTML = tracked.map((item) => {
    const mod = session.modifiedFiles.has(item.file);
    const isGenerated = item.file.includes('/generated/');
    const statusBadge = mod
      ? '<span class="badge" ...>modified</span>'
      : isGenerated
        ? '<span class="badge badge-success">synced</span>'
        : '<span class="badge">read-only</span>';
```

---

### `MNG-08` [LOW] — `writeZip()` Missing 65,535-Entry & 4 GiB ZIP32 Bounds Validation
- **File & Lines:** `manage/zip.js:196-253`
- **Root Cause:** `writeZip` 16-bit entry count (`setUint16(8, centralParts.length, true)`) এবং 32-bit offset (`setUint32(42, offset, true)`) চেক করে না — সীমা অতিক্রম করলে silent integer wraparound হয়ে corrupt ZIP তৈরি হবে।
- **Proof (`manage/zip.js:244-249`):**
```js
    eocdView.setUint32(0, 0x06054b50, true);
    eocdView.setUint16(8, centralParts.length, true);
    eocdView.setUint16(10, centralParts.length, true);
    eocdView.setUint32(12, centralSize, true);
    eocdView.setUint32(16, offset, true);
```

---

### `MNG-09` [LOW] — Sidebar `.nav-item` Uses Non-Focusable `<div>` Elements
- **File & Lines:** `manage/index.html:31-37`
- **Root Cause:** সাইডবারের নেভিগেশন আইটেমগুলো `<button>` বা `tabindex="0"`-এর বদলে `<div class="nav-item">` দিয়ে তৈরি; ফলে কীবোর্ড (`Tab` / `Enter`) নেভিগেশন কাজ করে না।
- **Proof (`manage/index.html:31-37`):**
```html
      <div class="nav-item active" data-view="overview"><span class="icon">▦</span> Overview</div>
      <div class="nav-item" data-view="pages"><span class="icon">📄</span> Pages <span class="badge" id="navPageCount">0</span></div>
```

---

## 4. Area 2 — `/manage/` Docs & Schema Contract Mismatches (`MDOC-01`–`MDOC-04`)

### `MDOC-01` [MEDIUM] — `trg-page.props.schema.md` Documents Removed Props & Wrong Line Reference
- **File & Lines:** `manage/schema/trg-page.props.schema.md:13-25` vs `src/trgCore/TrgPageRenderer.tsx:78-86`
- **Root Cause:** ডকুমেন্টে `secondaryTargetLabel`, `onSelectSecondaryTarget`, এবং `onDecision` (`TrgPageRenderer.tsx L49`) উল্লেখ আছে, কিন্তু প্রকৃত `TrgPageRenderer.tsx`-এ এগুলোর একটিও পাস করা হয় না; বরং লাইন `82`-এ `popupConfig` পাস করা হয় যা স্কিমায় নেই।
- **Proof (`manage/schema/trg-page.props.schema.md:19-25` vs `src/trgCore/TrgPageRenderer.tsx:78-86`):**
```ts
// manage/schema/trg-page.props.schema.md (STALE):
  secondaryTargetLabel?: string;
  onSelectSecondaryTarget?: () => void;
  pageConfig?: Record<string, unknown>;
}
- Optional decision callback (used by `windowsLight`, passed as `onDecision={props.onWindowsLightDecision}` in `TrgPageRenderer.tsx` L49):
```
```tsx
// src/trgCore/TrgPageRenderer.tsx:78-86 (ACTUAL):
      <PageComponent
        activeTrgPageId={trgConfig.id}
        activeChat={props.activeChat}
        entryProviderLabel={props.entryProviderLabel}
        popupConfig={props.popupConfig}
        pageConfig={props.pagesConfig?.[trgConfig.componentPageId]}
        onSelectTrgPage={props.onSelectTrgPage}
        onBackToEntry={props.onBackToEntry}
      />
```

---

### `MDOC-02` [MEDIUM] — `entry-page.props.schema.md` Mixes Up `EntryPageRendererProps` with Component Props
- **File & Lines:** `manage/schema/entry-page.props.schema.md:13-40` vs `src/runner/entryRouting.tsx:173-198`
- **Root Cause:** স্কিমায় `activeEntryPageId` এবং `pagesConfig?: Partial<AppPagesConfig>` দেওয়া আছে (যা `EntryPageRenderer`-এর নিজস্ব props), কিন্তু প্রকৃত `PageComponent` পায় resolved `pageConfig={props.pagesConfig?.[resolvedId]}` — `activeEntryPageId` বা `pagesConfig` নয়।

---

### `MDOC-03` [LOW] — `manage/MANIFEST.md:13` Lists Non-Existent `wrangler.toml`
- **Proof (`manage/MANIFEST.md:13`):**
```markdown
| File | `wrangler.toml` | Cloudflare Pages config (`pages_build_output_dir = "."`) for direct or standalone-repo deployment. |
```
*(বাস্তব ফাইলের নাম `manage/wrangler.template.toml`; `manage/wrangler.toml` gitignored।)*

---

### `MDOC-04` [LOW] — Stale External `$id` URLs in JSON Schemas
- **Files & Lines:** `manage/schema/page.manifest.schema.json:3` & `manage/schema/zip-package.schema.json:3`
- **Proof:**
```json
  "$id": "https://dev.vib.tools/ha4k/Test-project/manage/schema/page.manifest.schema.json",
```

---

## 5. Area 3 — Public App (`src/`) & Pages Config Parity (`PUB-01`–`PUB-03`)

### `PUB-01` [MEDIUM] — `InstagramEntryPopup` Missing `showCloseIcon` & `closeAriaLabel` Parity
- **Files & Lines:**
  - `src/components/entryPages/InstagramEntryPage/entryPopup.tsx:7-94`
  - `src/pages/entry/InstagramEntryPage/Page.tsx:437-446`
  - *(Compare with `src/components/entryPages/ChatsPage/entryPopup.tsx` & `src/runner/entryPopup.tsx`)*
- **Root Cause:** `App.Config.ts`-এর `popup.showCloseIcon` (ও `resolvePopupDismissPolicy`) `ChatsPage` ও `EntryPopup`-এ `X` বাটন কন্ট্রোল করে, কিন্তু `InstagramEntryPopup`-এ `showCloseIcon` prop-ই নেই, কোনো close icon বাটন রেন্ডার হয় না, এবং `InstagramPageConfig.entryPopup`-এ `closeAriaLabel` অনুপস্থিত।
- **Proof (`src/components/entryPages/InstagramEntryPage/entryPopup.tsx:7-16`):**
```ts
export interface InstagramEntryPopupProps {
  isOpen: boolean;
  onAccept: () => void;
  onIgnore: () => void;
  config?: InstagramPageConfig['entryPopup'];
  closeOnBackdropClick?: boolean;
  backdropBlur?: boolean;
  showIgnoreButton?: boolean;
  allowEscapeClose?: boolean;
}
```

---

### `PUB-02` [LOW] — Orphaned `SupportPage` `header.backToEntryLabel` Config Key
- **Files & Lines:** `src/pages/trg/SupportPage/page.manifest.json:21-24`, `SupportPage/page.config.tsx:11,33` vs `src/pages/trg/SupportPage/Page.tsx:38-64`
- **Root Cause:** `backToEntryLabel` এডিটেবল কনফিগ কী হিসেবে Admin V2 ও `/manage/`-এ আছে, কিন্তু `SupportPage` `onBackToEntry` ডিস্ট্রাকচার করে না এবং কোনো back button রেন্ডার করে না।

---

### `PUB-03` [LOW] — Orphaned `windowsLight` `bottomBarNotice.backLabel` Config Key
- **Files & Lines:** `src/pages/trg/windowsLight/page.manifest.json:62-66`, `src/components/trgpages/windowsLight/page.config.tsx:42-46, 106-111` vs `src/components/trgpages/windowsLight/sections/NoticeModels.tsx:100-129`
- **Root Cause:** `BottomBarNoticeModel` ইচ্ছাকৃতভাবে `"zero cross-page or back buttons"` হওয়ায় `backLabel` কোথাও ব্যবহৃত হয় না, তবুও স্কিমা/ম্যানিফেস্ট/Admin V2 ফর্মে এডিটেবল রয়ে গেছে।

---

## 6. Area 4 — Backend, Admin V2, Test DX & Cloudflare Infra (`INFRA-01`–`INFRA-05`)

### `INFRA-01` [HIGH] — `npm test` Fails (`3 / 143`) on Fresh Checkout or Post-`clean`
- **Files & Lines:** `package.json:27` vs `scripts/adminApp.test.ts:483, 532, 578`
- **Root Cause:** `package.json` `"pretest"` শুধু `npm run pages:sync` চালায়, `npm run build:admin` চালায় না; অথচ `adminApp.test.ts` `.gitignore`-এ থাকা `admin/dist/assets` ডিস্কে আছে কিনা assert করে `ENOENT` ছুড়ে দেয়।
- **Live Verification:** `cf:build:all`-এর আগে `npm test` = **140 pass / 3 fail**; `cf:build:all`-এর পরে `npm test` = **143 pass / 0 fail**।

---

### `INFRA-02` [HIGH] — `scripts/cf-auto-provision.ts` Cross-Environment `secret_text` Overwrite / Wipe Risk
- **File & Lines:** `scripts/cf-auto-provision.ts:737-858`
- **Root Cause:** একটি Cloudflare Pages বিল্ডে `process.env`-এ শুধু ওই বিল্ডের এনভায়রনমেন্টের (Production অথবা Preview) ভেরিয়েবল থাকে। কিন্তু `patchPagesRes` (`849-858`) একই সাথে `production` এবং `preview` দুই ব্লকেই `mergePagesDeploymentConfig(...)` চালায়। যেসব `secret_text` কী Cloudflare `GET` রেসপন্সে masked (`value: ''`) আসে এবং চলমান বিল্ডের `env[key]`-তে নেই, লাইন `796-801` সেগুলো `mergedEnvVars` থেকে বাদ দেয়; আর `SECRET_PAGES_VAR_KEYS` (`API_AUTH_TOKEN` সহ) চলমান বিল্ডের মান দিয়ে অপর এনভায়রনমেন্ট ওভাররাইট করে।
- **Proof (`scripts/cf-auto-provision.ts:796-801, 852-857`):**
```ts
      } else if (entry.type === 'secret_text') {
        const liveSecretValue = stripOuterQuotesAndComments(env[key] ?? '');
        if (liveSecretValue) {
          mergedEnvVars[key] = { type: 'secret_text', value: liveSecretValue };
        }
      }
```
```ts
            deployment_configs: {
              production: mergePagesDeploymentConfig(
                existingConfigs?.production
              ),
              preview: mergePagesDeploymentConfig(existingConfigs?.preview),
            },
```

---

### `INFRA-03` [MEDIUM] — Dead Cold-Start Profile Initialization Branch in `apiEngine.ts`
- **File & Lines:** `src/core/apiEngine.ts:575-577, 819-834` (vs `server.ts`, `functions/api/[[path]].ts`)
- **Root Cause:** `hasAppliedInitialConfiguredProfiles` ইচ্ছাকৃত শর্তে `options.initialAppConfig?.profiles?.defaultMode === undefined || appConfig.profiles.randomizeOnReload` লেখা আছে। যেহেতু `server.ts` এবং `functions/api/[[path]].ts` `initialAppConfig` পাস করে না, তাই লাইন `576` সবসময় `true` হয়ে থাকে এবং লাইন `820-831` কখনোই রান হয় না।

---

### `INFRA-04` [LOW] — `admin/CLOUDFLARE-DEPLOY.md:39` Stale `"stored in memory only"` Claim
- **Files & Lines:** `admin/CLOUDFLARE-DEPLOY.md:39` vs `admin/src/api.ts:14, 109-128`
- **Proof:** `admin/CLOUDFLARE-DEPLOY.md:39` বলে টোকেন `"stored in memory only"`, কিন্তু `admin/src/api.ts:113` `{ apiBaseUrl, authToken }` `window.sessionStorage`-এ (`'admin-v2-session'`) সংরক্ষণ করে।

---

### `INFRA-05` [LOW] — Conflicting `CF_R2_BUCKET_NAME` Example (`CLOUDFLARE-DEPLOY.md`) & Pre-Mount Body Class Mismatch (`admin/index.html`)
- **Files & Lines:**
  - `CLOUDFLARE-DEPLOY.md:61` (`CF_R2_BUCKET_NAME=messenger-storage`) vs `CLOUDFLARE-DEPLOY.md:76`, `wrangler.template.toml:23`, `scripts/cf-auto-provision.ts` (`messenger-clone-r2`), plus `.env.example` / `CLOUDFLARE-DEPLOY.md` omitting `CF_AUTO_PROVISION_STRICT`.
  - `admin/index.html:10` sets `<body class="bg-zinc-50 text-zinc-950 dark:bg-zinc-950 dark:text-zinc-50 antialiased">` while `admin/src/index.css` uses `[data-theme]` custom tokens (`#f6f7f9` / `#0f1115`).

---

## 7. Recommended Phased Implementation Overview (`5` Phases — Summary Only)

| Phase | Scope Focus | Resolved Bug IDs | Risk to Other Features |
| :--- | :--- | :--- | :--- |
| **Phase 01** | `/manage/` Core Runtime, Delete State & Editor Race Fixes | `MNG-01`, `MNG-02`, `MNG-03` | Isolated to `manage/app.js`, `manage/styles.css`, `scripts/manageApp.test.ts` (if `apiEngine` stays untouched or `/api/health` contract aligned explicitly). |
| **Phase 02** | `/manage/` Import/Export Hardening, Codegen Sync & A11y | `MNG-04`–`MNG-09` | Zero impact on `src/` or `admin/`; aligns generated headers/export order with `scripts/sync-pages.ts`. |
| **Phase 03** | `/manage/` Schemas & Manifest Docs Parity | `MDOC-01`–`MDOC-04` | Documentation/JSON-schema only; zero runtime change. |
| **Phase 04** | Public Pages Popup & Orphaned Config Key Alignment | `PUB-01`, `PUB-02`, `PUB-03` | Preserves existing layout; check `adminApp.test.ts` / `configSchema` expectations if removing orphaned keys. |
| **Phase 05** | Test DX, `apiEngine` Initial Profile Fix & Cloudflare Infra/Docs | `INFRA-01`–`INFRA-05` | Keeps existing production endpoints unchanged; safeguards cross-branch Cloudflare secrets. |
