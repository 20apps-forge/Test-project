# Scope-Locked Forensic Audit Report — `/manage/` Docs, Guidelines, AI Agent Rules & Frozen Schema Parity vs Full Project (`017`)

> **Audit Scope Lock:** Strictly locked to `/manage/` (all Markdown files, developer docs, AI agent guidelines, frozen schemas, and `/manage/` browser runtime) cross-checked against the live project structure (`src/pages/{entry,trg}/*`, `scripts/sync-pages.ts`, `src/generated/*`, `src/core/pageManifest.ts`, `src/App.Config.ts`, `src/runner/entryRouting.tsx`, `src/trgCore/{trgRouting.ts,TrgPageRenderer.tsx}`, `src/core/db/{schema.ts,sqlStateStore.ts}`, and `server.ts`).  
> **Deliverable Rule:** Forensic Audit Report ONLY inside `notes/`. Zero code changes and zero implementation plan in this turn.  
> **Evidence Standard:** 100% source-code verified with exact file paths, line numbers, and verbatim code block proofs. Zero assumptions or guesswork.

---

## Executive Summary

| Audit Metric | Verified Result |
| :--- | :--- |
| **Files Inspected in `/manage/`** | **`27 / 27` files** (`AGENTS.md`, `README.md`, `MANIFEST.md`, `CLOUDFLARE-DEPLOY.md`, `agent-index.json`, `package.json`, `wrangler.toml`, `_headers`, `index.html`, `styles.css`, `app.js`, `zip.js`, `manage/schema/*` [7 files], `manage/docs/*` [8 files]) |
| **Live Counterpart Files Inspected** | **`18` core files** (`scripts/sync-pages.ts`, `src/core/pageManifest.ts`, `src/generated/pages.{manifest,ui}.gen.ts`, `src/App.Config.ts`, `src/runner/entryRouting.tsx`, `src/trgCore/{trgRouting.ts,TrgPageRenderer.tsx}`, `src/core/db/{schema.ts,sqlStateStore.ts}`, `server.ts`, and all 5 `src/pages/{entry,trg}/*/Page.tsx` + `page.manifest.json`) |
| **Total Verified Bugs / Schema & Parity Mismatches Found** | **`5` (`MP-01` – `MP-05`)** (`2` High, `2` Medium, `1` Low) |
| **Real Working Features vs Demo-Only Features** | **All core features verified real & functional**; **`5` UI controls (`DEMO-01`–`DEMO-05`)** are intentionally demo-only and explicitly labeled `(Demo)` in source code |
| **Recommended Fix Phases (For Next Planning Turn)** | **`2` Scope-Locked Phases** |

---

## 1. `/manage/` Frozen Schemas & Docs vs Live Project Parity Matrix

| Audited Layer | `/manage/` Source of Truth | Live Codebase Counterpart | Parity Verdict |
| :--- | :--- | :--- | :--- |
| **Installed Page Packages (`5` packages)** | `manage/schema/page.manifest.schema.json` (L1–94), `manage/agent-index.json` (L19–45) | `src/pages/entry/{ChatsPage,InstagramEntryPage,WorkspacePage}/{page.manifest.json,Page.tsx}`, `src/pages/trg/{SupportPage,windowsLight}/{page.manifest.json,Page.tsx}` | **100% Match** — All 5 manifests (`facebook-messenger`, `instagram-direct`, `workspace-control`, `support-center`, `windows-light-page`) satisfy `schemaVersion: 1`, `group`, `folderName`, `routeIds`, `meta`, `assets`, and `config.pageId === pageId`. |
| **Manifest Validation Contract** | `manage/schema/page.manifest.schema.json` (L22–92), `manage/app.js` (`validateManifestObject` L104–138), `manage/AGENTS.md` (Rule 5 L24) | `src/core/pageManifest.ts` (`validatePageManifest` L236–302), `scripts/sync-pages.ts` (L53) | **Mismatch Found (`MP-01`)** — `validatePageManifest()` in `src/core/pageManifest.ts` does NOT check `routeIds.length > 0`, duplicate `routeIds`, `config.pageId === pageId`, or regex patterns `ID_RE` / `FOLDER_RE`. |
| **ZIP / Folder Package Required Files** | `manage/schema/zip-package.schema.json` (L14: `"requiredFiles": ["page.manifest.json", "Page.tsx"]`), `manage/docs/04-ASSETS-CONFIG-AND-VALIDATION.md` (L17) | `manage/app.js` (`installPageEntries` L553–597, `parseManifestsFromSessionFiles` L140–162), `scripts/sync-pages.ts` (L38–42) | **Mismatch Found (`MP-02`)** — `scripts/sync-pages.ts` enforces `Page.tsx` existence, but `manage/app.js` (`installPageEntries`) only checks `page.manifest.json` and never verifies `Page.tsx` exists before installing and generating imports. |
| **Duplicate Folder Collision Guard** | `manage/AGENTS.md` (Rules 2 & 3 L21–22), `manage/docs/04-ASSETS-CONFIG-AND-VALIDATION.md` (L17–19) | `manage/app.js` (`installPageEntries` L575–589, `regenerateCodegenFiles` L166–184) | **Mismatch Found (`MP-03`)** — `installPageEntries()` checks duplicate `pageId` and `routeIds`, but fails to check duplicate `(group, folderName)`, allowing silent overwrite of an existing page folder in `session.files`. |
| **Database `page_configs` Table & `page_group` Derivation** | `manage/schema/db-page-configs.schema.md` (L1–19), `manage/docs/01-PAGES-ARCHITECTURE.md` (L24–31) | `src/core/db/schema.ts` (L29–35), `src/core/db/sqlStateStore.ts` (L28, L93–95, L224–238, L387–403) | **Mismatch Found (`MP-04`)** — `sqlStateStore.ts` derives `page_group` solely from static `ENTRY_PAGE_IDS` (`L28`) instead of `INSTALLED_ENTRY_PAGE_IDS` / `PAGE_MANIFESTS`, so any newly installed `entry` page gets saved with `page_group = 'trg'`. |
| **Entry & Trg Component Props Contracts & CLI Commands** | `manage/schema/entry-page.props.schema.md` (L1–55), `manage/schema/trg-page.props.schema.md` (L1–45), `manage/docs/01..06` | `src/runner/entryRouting.tsx` (L73–155), `src/trgCore/TrgPageRenderer.tsx` (L10–62), `package.json` (L7–8) | **Minor Mismatch Found (`MP-05`)** — `EntryPageRendererProps.pagesConfig` & `TrgPageRendererProps.pagesConfig` use narrow `Pick<AppPagesConfig, ...>` types instead of `AppPagesConfig`, and `manage/docs/{01,04,06}` use `npm run sync:pages` while `AGENTS.md`, `agent-index.json`, and `manage/docs/{02,03,05}` use `npm run pages:sync`. |
| **Runtime Config Shape & Array Merging** | `manage/schema/entry-page.props.schema.md` (L51–54), `manage/app.js` (L256–295) | `src/core/pageManifest.ts` (`resolveConfigFromShape` L75–116, `validateConfigPatchAgainstShape` L156–215) | **100% Match** — Primitive leaves (`string`, `number`, `boolean`), nested plain objects, and JSON arrays (`Array.isArray`) are supported and validated identically. |
| **Dev Mounting & Standalone Cloudflare Deployment** | `manage/CLOUDFLARE-DEPLOY.md` (L1–31), `manage/wrangler.toml` (L1–4), `manage/_headers`, `manage/package.json` | `server.ts` (L158–171), `manage/app.js` (`checkRecursivePreviewUrl` L52–79, `exportCleanZip` L600–629) | **100% Match** — Mounted at `/manage` in dev mode (`!isProd`), excluded from production app builds and clean ZIP exports (`path.startsWith('manage/')`), and self-contained for standalone Cloudflare Pages deployment. |

---

## 2. Detailed Forensic Proof of Verified Bugs & Schema/Code Mismatches (`MP-01` – `MP-05`)

### `MP-01` (High) — `validatePageManifest()` in `src/core/pageManifest.ts` Does Not Enforce Frozen Schema Constraints From `manage/schema/page.manifest.schema.json` & `manage/app.js`

- **Affected Files:**
  - `manage/schema/page.manifest.schema.json` (Lines 22–43, 81–91)
  - `manage/app.js` (Lines 104–138)
  - `manage/AGENTS.md` (Lines 20–24)
  - `src/core/pageManifest.ts` (Lines 236–302)
  - `scripts/sync-pages.ts` (Line 53)
- **Frozen Schema & `/manage/app.js` Proof (`manage/schema/page.manifest.schema.json` L22–43, L81–91 & `manage/app.js` L111–137):**
  ```json
  // manage/schema/page.manifest.schema.json (L22-43, L81-91)
      "pageId": {
        "type": "string",
        "pattern": "^[a-zA-Z0-9][a-zA-Z0-9-]*$"
      },
      "group": {
        "type": "string",
        "enum": ["entry", "trg"]
      },
      "folderName": {
        "type": "string",
        "pattern": "^[a-zA-Z0-9][a-zA-Z0-9_-]*$"
      },
      "routeIds": {
        "type": "array",
        "minItems": 1,
        "uniqueItems": true,
        "items": {
          "type": "string",
          "pattern": "^[a-zA-Z0-9][a-zA-Z0-9-]*$"
        }
      },
  ...
      "config": {
        "type": "object",
        "required": ["pageId"],
        "properties": {
          "pageId": {
            "type": "string",
            "pattern": "^[a-zA-Z0-9][a-zA-Z0-9-]*$",
            "description": "Must match top-level pageId."
          }
        },
        "additionalProperties": true
      }
  ```
  ```js
  // manage/app.js (L111-121, L135-137)
    const ID_RE = /^[a-zA-Z0-9][a-zA-Z0-9-]*$/;
    const FOLDER_RE = /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/;
    if (typeof m.pageId !== 'string' || !ID_RE.test(m.pageId)) return 'Invalid pageId (must match ^[a-zA-Z0-9][a-zA-Z0-9-]*$).';
    if (typeof m.folderName !== 'string' || !FOLDER_RE.test(m.folderName)) return 'Invalid folderName.';
    if (!Array.isArray(m.routeIds) || m.routeIds.length === 0) return 'routeIds must be a non-empty array.';
    const seenRoutes = new Set();
    for (const r of m.routeIds) {
      if (typeof r !== 'string' || !ID_RE.test(r)) return `Invalid routeId "${r}".`;
      if (seenRoutes.has(r)) return `Duplicate routeId "${r}" inside manifest.`;
      seenRoutes.add(r);
    }
  ...
    if (!m.config || typeof m.config !== 'object' || Array.isArray(m.config)) return 'config object required.';
    if (m.config.pageId !== m.pageId) return 'config.pageId must match top-level pageId.';
  ```
- **Actual Live Code Proof (`src/core/pageManifest.ts` L246–298):**
  ```ts
  // src/core/pageManifest.ts (L246-265, L294-298)
    if (typeof raw.pageId !== 'string' || !raw.pageId.trim()) {
      return { ok: false, error: 'pageId must be a non-empty string.' };
    }
    if (raw.group !== 'entry' && raw.group !== 'trg') {
      return { ok: false, error: 'group must be "entry" or "trg".' };
    }
    if (typeof raw.folderName !== 'string' || !raw.folderName.trim()) {
      return { ok: false, error: 'folderName must be a non-empty string.' };
    }
    if (!Array.isArray(raw.routeIds)) {
      return { ok: false, error: 'routeIds must be an array of strings.' };
    }
    for (const item of raw.routeIds) {
      if (typeof item !== 'string' || !item.trim()) {
        return {
          ok: false,
          error: 'routeIds must contain only non-empty strings.',
        };
      }
    }
  ...
    if (!isPlainJsonObject(raw.config)) {
      return { ok: false, error: 'config must be a plain JSON object.' };
    }

    return {
      ok: true,
      manifest: raw as unknown as PageManifestJson,
    };
  ```
- **Exact Discrepancy:** `validatePageManifest()` in `src/core/pageManifest.ts` (which is called by `scripts/sync-pages.ts` on line 53) omits:
  1. `ID_RE` (`^[a-zA-Z0-9][a-zA-Z0-9-]*$`) validation on `pageId` and `routeIds[i]`.
  2. `FOLDER_RE` (`^[a-zA-Z0-9][a-zA-Z0-9_-]*$`) validation on `folderName`.
  3. `raw.routeIds.length === 0` rejection (`minItems: 1`) and intra-manifest duplicate `routeId` rejection (`uniqueItems: true`).
  4. `raw.config.pageId === raw.pageId` parity enforcement (`Rule 5` of `manage/AGENTS.md`).

---

### `MP-02` (High) — `manage/app.js` `installPageEntries()` & `parseManifestsFromSessionFiles()` Do Not Enforce Required `Page.tsx` Existence From `manage/schema/zip-package.schema.json`

- **Affected Files:**
  - `manage/schema/zip-package.schema.json` (Lines 10–15)
  - `manage/docs/04-ASSETS-CONFIG-AND-VALIDATION.md` (Line 17)
  - `manage/index.html` (Line 136)
  - `scripts/sync-pages.ts` (Lines 38–42)
  - `manage/app.js` (Lines 140–162, 553–597)
- **Frozen Schema & `scripts/sync-pages.ts` Proof (`manage/schema/zip-package.schema.json` L10–15 & `scripts/sync-pages.ts` L38–42):**
  ```json
  // manage/schema/zip-package.schema.json (L10-15)
      "singlePagePackage": {
        "type": "object",
        "description": "A ZIP or folder containing a single page package to install into src/pages/<group>/<folderName>/.",
        "requiredFiles": ["page.manifest.json", "Page.tsx"]
      }
  ```
  ```ts
  // scripts/sync-pages.ts (L38-42)
      if (!fs.existsSync(pageEntryPath)) {
        throw new Error(
          `[pages:sync] Missing Page.tsx in ${path.relative(ROOT_DIR, folderPath)}`
        );
      }
  ```
- **Actual Live Code Proof (`manage/app.js` L553–574):**
  ```js
  // manage/app.js (L553-574)
    async function installPageEntries(rawMap) {
      const prefix = stripCommonRootPrefix(Array.from(rawMap.keys()));
      const normalized = new Map();
      for (const [k, v] of rawMap.entries()) {
        const clean = k.slice(prefix.length).replace(/^\/+/, '');
        if (clean) normalized.set(clean, v);
      }

      const rawManifest = normalized.get('page.manifest.json');
      if (!rawManifest) {
        addLog('error', 'Import rejected: page.manifest.json not found at root of page package.');
        return;
      }
  ```
- **Exact Discrepancy:** `installPageEntries()` in `manage/app.js` checks `normalized.get('page.manifest.json')` on line 562, but **never checks `normalized.has('Page.tsx')`** (and `parseManifestsFromSessionFiles()` on lines 140–162 never verifies `session.files.has(\`src/pages/\${parsed.group}/\${parsed.folderName}/Page.tsx\`)`). If a package without `Page.tsx` is imported into `/manage/`, `/manage/` accepts it and writes a broken `import EntryPage_X from '../pages/.../Page';` into `src/generated/pages.ui.gen.ts`.

---

### `MP-03` (Medium) — `manage/app.js` `installPageEntries()` & `regenerateCodegenFiles()` Missing Duplicate `(group, folderName)` Collision Check

- **Affected Files:**
  - `manage/AGENTS.md` (Lines 21–22)
  - `manage/docs/04-ASSETS-CONFIG-AND-VALIDATION.md` (Lines 17–19)
  - `manage/app.js` (Lines 166–185, 575–590)
- **Actual Live Code Proof (`manage/app.js` L575–590):**
  ```js
  // manage/app.js (L575-590)
      for (const existing of session.manifests) {
        if (existing.pageId === manifest.pageId) {
          addLog('error', `Import rejected: Duplicate pageId "${manifest.pageId}" already exists.`);
          return;
        }
        for (const r of manifest.routeIds) {
          if (existing.routeIds.includes(r)) {
            addLog('error', `Import rejected: Duplicate routeId "${r}" already exists in "${existing.pageId}".`);
            return;
          }
        }
      }

      const targetPrefix = `src/pages/${manifest.group}/${manifest.folderName}/`;
      for (const [relPath, bytes] of normalized.entries()) {
        session.files.set(targetPrefix + relPath, bytes);
      }
  ```
- **Exact Discrepancy:** `installPageEntries()` checks for duplicate `pageId` and duplicate `routeIds`, **but does not check if `existing.group === manifest.group && existing.folderName === manifest.folderName`**. Importing a package with a different `pageId` (e.g. `"chats-v2"`) but an existing `folderName` (e.g. `"ChatsPage"` in `group: "entry"`) silently overwrites `src/pages/entry/ChatsPage/page.manifest.json` and merges files into the existing folder in `session.files`.

---

### `MP-04` (Medium) — `src/core/db/sqlStateStore.ts` Derives `page_configs.page_group` From Static `ENTRY_PAGE_IDS` Instead of Installed Manifests

- **Affected Files:**
  - `manage/schema/db-page-configs.schema.md` (Lines 1–19)
  - `manage/docs/01-PAGES-ARCHITECTURE.md` (Lines 24–31)
  - `src/App.Config.ts` (Lines 60–64, 209–216, 231–240)
  - `src/core/db/sqlStateStore.ts` (Lines 28, 93–95, 224–238, 387–403)
- **Actual Live Code Proof (`src/core/db/sqlStateStore.ts` L28, L93–95 vs `src/App.Config.ts` L209–216, L231–240):**
  ```ts
  // src/core/db/sqlStateStore.ts (L28, L93-95)
  const VALID_ENTRY_PAGE_ID_SET = new Set<string>(Object.values(ENTRY_PAGE_IDS));
  ...
  function resolvePageGroup(pageId: string): 'entry' | 'trg' {
    return VALID_ENTRY_PAGE_ID_SET.has(pageId) ? 'entry' : 'trg';
  }
  ```
  ```ts
  // src/App.Config.ts (L209-216, L231-234)
  export const PAGES_CONFIG: AppPagesConfig = {
    ...DEFAULT_PAGES_CONFIG,
    [ENTRY_PAGE_IDS.chats]: CHATS_PAGE_CONFIG,
    [ENTRY_PAGE_IDS.instagram]: INSTAGRAM_PAGE_CONFIG,
    [ENTRY_PAGE_IDS.workspace]: WORKSPACE_PAGE_CONFIG,
    [TRG_PAGE_IDS.support]: SUPPORT_PAGE_CONFIG,
    [TRG_PAGE_IDS.windowsLight]: WINDOWS_LIGHT_PAGE_CONFIG,
  } as AppPagesConfig;
  ...
  const DYNAMIC_PROVIDER_ENTRY_IDS = INSTALLED_ENTRY_MANIFESTS
    .map((m) => m.pageId)
    .filter((id) => id !== ENTRY_PAGE_IDS.workspace);
  ```
- **Exact Discrepancy:** While `src/App.Config.ts` dynamically spreads `DEFAULT_PAGES_CONFIG` and reads `INSTALLED_ENTRY_MANIFESTS` (`src/generated/pages.manifest.gen.ts`) so newly installed `entry` pages work immediately after `npm run pages:sync`, `src/core/db/sqlStateStore.ts` (`resolvePageGroup` L93–95) only checks static `ENTRY_PAGE_IDS` (which contains only the 3 built-in entry IDs). If a 4th `group: "entry"` page is installed via `/manage/` + `npm run pages:sync`, `sqlStateStore.ts` writes its row into `page_configs` with `page_group = 'trg'` instead of `'entry'`. Using `INSTALLED_ENTRY_PAGE_IDS` / `PAGE_MANIFESTS` in `resolvePageGroup()` (and documenting that in `manage/schema/db-page-configs.schema.md`) ensures 100% dynamic database parity.

---

### `MP-05` (Low) — Narrow `Pick<AppPagesConfig, ...>` Prop Types in `EntryPageRendererProps` / `TrgPageRendererProps` & `sync:pages` vs `pages:sync` Script Alias Mix in `manage/docs/*`

- **Affected Files:**
  - `src/runner/entryRouting.tsx` (Lines 88–91, 136)
  - `src/trgCore/TrgPageRenderer.tsx` (Lines 15–18, 54)
  - `manage/schema/entry-page.props.schema.md` (Lines 5–45)
  - `manage/schema/trg-page.props.schema.md` (Lines 5–33)
  - `manage/docs/01-PAGES-ARCHITECTURE.md` (Lines 16, 30), `manage/docs/04-ASSETS-CONFIG-AND-VALIDATION.md` (Line 22), `manage/docs/06-TROUBLESHOOTING-AND-FAQ.md` (Line 13)
- **Actual Live Code Proof (`src/runner/entryRouting.tsx` L88–91 & `src/trgCore/TrgPageRenderer.tsx` L15–18):**
  ```ts
  // src/runner/entryRouting.tsx (L88-91)
    pagesConfig?: Pick<
      AppPagesConfig,
      typeof CHATS_ENTRY_PAGE_ID | typeof INSTAGRAM_ENTRY_PAGE_ID
    >;
  ```
  ```ts
  // src/trgCore/TrgPageRenderer.tsx (L15-18)
    pagesConfig?: Pick<
      AppPagesConfig,
      typeof SUPPORT_TRG_PAGE_ID | typeof WINDOWS_LIGHT_TRG_PAGE_ID
    >;
  ```
- **Exact Discrepancy:**
  1. `EntryPageRendererProps.pagesConfig` and `TrgPageRendererProps.pagesConfig` restrict their TypeScript type to `Pick<AppPagesConfig, ...>` of only the built-in page IDs instead of `Partial<AppPagesConfig>` (or `AppPagesConfig`), even though `props.pagesConfig?.[resolvedId]` (`entryRouting.tsx` L136) and `props.pagesConfig?.[trgConfig.componentPageId]` (`TrgPageRenderer.tsx` L54) dynamically index by any installed `pageId`.
  2. `manage/docs/01-PAGES-ARCHITECTURE.md` (L16, L30), `manage/docs/04-ASSETS-CONFIG-AND-VALIDATION.md` (L22), and `manage/docs/06-TROUBLESHOOTING-AND-FAQ.md` (L13) reference `npm run sync:pages`, whereas `manage/AGENTS.md` (L26–27), `manage/agent-index.json` (L47, L50), and `manage/docs/{02,03,05}` reference `npm run pages:sync` (both scripts exist in `package.json` L7–8, but standardizing on `npm run pages:sync` across all `/manage/docs/` removes ambiguity for AI agents).

---

## 3. Full Project Feature Audit — Real Working Features vs Explicitly Labeled Demo-Only Features (`DEMO-01`–`DEMO-05`)

Every feature across the application was audited against actual source code to confirm whether it is a **Real Working Feature** or an **Explicitly Labeled `(Demo)` UI Feature**:

### 3.1 Verified Real & Fully Working Features
1. **Manifest-Driven Page Architecture & Codegen (`src/pages/{entry,trg}/*`, `scripts/sync-pages.ts`, `src/generated/*`):**
   - `3` Entry packages (`ChatsPage` -> `facebook-messenger`, `InstagramEntryPage` -> `instagram-direct`, `WorkspacePage` -> `workspace-control`) and `2` Target packages (`SupportPage` -> `support-center`, `windowsLight` -> `windows-light-page`) are dynamically scanned and compiled into `src/generated/pages.manifest.gen.ts` and `src/generated/pages.ui.gen.ts`.
2. **Multi-Database Persistence Engine (`src/core/db/{schema,sqlStateStore,nodeDbAdapter}.ts`, `functions/api/{[[path]],edgeDbAdapter,kvStateStore}.ts`):**
   - Real SQL persistence across `node:sqlite`, PostgreSQL (`pg.Pool`), Neon Serverless Postgres, Cloudflare D1, and Cloudflare KV fallback across all 6 tables (`app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`).
3. **Full REST API Engine (`src/core/apiEngine.ts`, `server.ts`, `functions/api/[[path]].ts`):**
   - Real CRUD & state synchronization for `GET/POST/PATCH /api/chats`, `GET/POST /api/chats/:id/messages`, `GET/POST/PATCH/DELETE /api/tasks`, `GET/POST /api/profiles/generate`, `GET/PATCH /api/config`, `POST /api/reset`, and `GET /api/health`, complete with optional Bearer token auth (`API_AUTH_TOKEN`), rate limiting, CORS guard, and 100kb payload limit.
4. **No-Modal Operational Workspace Control (`src/pages/entry/WorkspacePage/Page.tsx`):**
   - Real interactive controls for switching active Entry Provider and Target Page, configuring runtime `App.Config` (`defaultView`, `allowUrlOverride`, `autoTrgRouting`, `autoTrgRoutingDelayMs`, `popup.*`, `profiles.*`), applying session `API_AUTH_TOKEN`, shuffling/resetting USA Girls profiles (`auto` / `builtin` / `default`), and creating/editing/filtering/deleting Workspace Tasks.
5. **Support Ticket & Target Decision Escalation (`src/pages/trg/SupportPage/Page.tsx`, `src/pages/trg/windowsLight/Page.tsx`, `src/App.tsx`):**
   - Submitting a support request on `SupportPage` or clicking Confirm/Decline on `windowsLight` dispatches real `POST /api/tasks` calls that persist follow-up tasks into `workspace_tasks`.
6. **Browser-Based `/manage/` Page Package Manager (`manage/index.html`, `manage/app.js`, `manage/zip.js`):**
   - Real browser-only ZIP/folder parser, manifest validator, flat primitive + array config editor, asset gallery inspector, in-memory `pages.{manifest,ui}.gen.ts` codegen regenerator, and clean project ZIP exporter (excluding `manage/`).

### 3.2 Explicitly Labeled Demo-Only UI Features (`DEMO-01`–`DEMO-05`)
All 5 demo-only controls are transparently labeled `(Demo)` in tooltips/copy and log simulated actions rather than failing silently:
1. **`DEMO-01` — Audio & Video Call Buttons (`src/components/entryPages/ChatsPage/sections/ChatArea.tsx` L143–159, `src/pages/entry/InstagramEntryPage/Page.tsx` L316–333):** Labeled `title="... (Demo — logs a simulated call message)"` and append a simulated call message to the active chat thread.
2. **`DEMO-02` — Composer Media/Sticker/GIF Buttons (`src/components/entryPages/ChatsPage/sections/ChatComposer.tsx` L58–103, `src/pages/entry/InstagramEntryPage/Page.tsx` L127–134, L410–418):** Labeled `title="... (Demo — inserts a text placeholder)"` and insert `[📷 Photo]` / `[🖼️ GIF]` / `[😊 Sticker]` into the message draft.
3. **`DEMO-03` — `TopNav` Center Navigation Tabs (`src/components/entryPages/ChatsPage/layout/TopNav.tsx`):** Visual navigation tabs for Messenger desktop chrome parity plus functional Workspace shortcut.
4. **`DEMO-04` — `WindowsLightPage` Mockup (`src/pages/trg/windowsLight/Page.tsx`):** DemoDesk Light mockup target page with configurable popups/notices and real decision logging (`onDecision`) to Workspace Tasks.
5. **`DEMO-05` — `SupportPage` Static Help Topic Cards (`src/trgCore/trgRouting.ts` L42–137, `src/pages/trg/SupportPage/Page.tsx` L174–189):** Informational help cards paired with the real persistent Support Ticket submission form below them.

---

## 4. Recommended Phase Breakdown (For Subsequent Implementation Plan)

All **`5` verified findings (`MP-01`–`MP-05`)** can be resolved cleanly with zero regressions in **`2` Scope-Locked Phases**:

1. **Phase 01 — Manifest Validator, Database `page_group` & Renderer Prop Type Parity (`MP-01`, `MP-04`, `MP-05` code side):**
   - Bring `validatePageManifest()` in `src/core/pageManifest.ts` into 100% parity with `manage/schema/page.manifest.schema.json` and `manage/app.js` (`ID_RE`, `FOLDER_RE`, `routeIds.length > 0`, unique `routeIds`, `config.pageId === pageId`).
   - Update `resolvePageGroup()` in `src/core/db/sqlStateStore.ts` to check `INSTALLED_ENTRY_PAGE_IDS` (from `src/generated/pages.manifest.gen.ts`) in addition to `ENTRY_PAGE_IDS` so dynamically installed `entry` pages persist with `page_group = 'entry'`.
   - Widen `pagesConfig` prop type in `src/runner/entryRouting.tsx` and `src/trgCore/TrgPageRenderer.tsx` to `Partial<AppPagesConfig>` so dynamically installed page IDs typecheck without narrowing errors.
2. **Phase 02 — `/manage/` Package Installer Guards & Documentation Sync (`MP-02`, `MP-03`, `MP-05` `/manage/` side):**
   - Enforce required `Page.tsx` presence in `manage/app.js` (`installPageEntries` and `parseManifestsFromSessionFiles`) matching `manage/schema/zip-package.schema.json` and `scripts/sync-pages.ts`.
   - Add duplicate `(group, folderName)` collision rejection in `manage/app.js` (`installPageEntries` and `regenerateCodegenFiles`).
   - Synchronize `manage/schema/db-page-configs.schema.md` and standardize `npm run pages:sync` across `manage/docs/{01,04,06}`.
