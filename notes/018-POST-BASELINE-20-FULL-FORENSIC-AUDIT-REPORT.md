# 018 — Post-Baseline 20 Full Forensic Audit Report (`/manage/` Parity + Full-Project Production Readiness)

**Date:** `2026-12-03`  
**Baseline Reference:** `notes/BASELINE/20_MANAGE_FULL_PARITY_VERIFIED_BASELINE_FREEZE.md` (Baseline 20)  
**Audit Methodology:** 100% live source-code forensic inspection across `manage/**`, `src/**`, `scripts/**`, `functions/**`, `server.ts`, `package.json`, `wrangler.toml`, and `README.md`. Zero assumptions from prior markdown notes. Zero code modifications or implementation plans created in this pass.

---

## Executive Summary

| Audit Dimension | Status | Findings |
| :--- | :--- | :--- |
| **`/manage/` Frozen Schemas, Guidelines & Standalone Runtime Parity** | **Partial Parity — Gaps Found** | `AUDIT-01` (High), `AUDIT-03` (High), `AUDIT-05` (Medium), `AUDIT-06` (Low) |
| **Dynamic Page Registry & Target Routing (`src/trgCore/`, `src/App.Config.ts`)** | **1 Live Runtime Bug + 1 Error-Message Parity Gap** | `AUDIT-02` (High), `AUDIT-04` (Medium) |
| **Backend API Engine, Multi-DB (`db0`) & Cloudflare Edge Workers** | **2 Edge/Resilience Bugs Found** | `AUDIT-04` (Medium) |
| **Live Production Features (12 API Endpoints, Multi-DB, Routing, Pages)** | **Verified Working** | All core flows verified in source |
| **Demo-Only / Simulated UI Controls** | **Verified & Explicitly Labeled** | `DEMO-01`–`DEMO-05` confirmed in live JSX |
| **Total Verified Bugs & Mismatches** | **`6` Findings (`3` High, `2` Medium, `1` Low)** | `AUDIT-01` through `AUDIT-06` |

---

## 1. `/manage/` Frozen Schema & Guidelines vs Live Project Parity Matrix

| `/manage/` Artifact | Live Code Counterpart | Verdict | Notes |
| :--- | :--- | :--- | :--- |
| `manage/schema/page.manifest.schema.json` | `src/core/pageManifest.ts` (`validatePageManifest`), `manage/app.js` (`validateManifestObject`) | **MISMATCH (`AUDIT-01`)** | `additionalProperties: false`, optional `meta.*` validation, `folderName` regex (in `manage/app.js`), intra-manifest unique `routeIds` (in `manage/app.js`), untrimmed slugs (in `manage/app.js`), and recursive prototype-pollution guards are not enforced consistently. |
| `manage/schema/zip-package.schema.json` | `manage/app.js` (`installPageEntries`, `handleProjectZip`, `exportCleanZip`), `manage/zip.js` | **MISMATCH (`AUDIT-03`)** | ZIP path entries are not sanitized against `../` path traversal or `\` separators; corrupt ZIP uploads trigger unhandled promise rejections; `regenerateCodegenFiles()` aborts silently. |
| `manage/schema/entry-page.props.schema.md` | `src/runner/entryRouting.tsx` (L72–104) | **MISMATCH (`AUDIT-05`)** | L28 documents `pagesConfig?: Record<string, unknown>` (live L87: `Partial<AppPagesConfig>`); L43 documents `onOpenEntryPopup?:` (live L102: required `onOpenEntryPopup:`). |
| `manage/schema/trg-page.props.schema.md` | `src/trgCore/TrgPageRenderer.tsx` (L28–56) | **MISMATCH (`AUDIT-05`)** | L28 cites `TrgPageRenderer.tsx L55` for `onDecision={props.onWindowsLightDecision}` (live line is **L49**). |
| `manage/schema/db-page-configs.schema.md` | `src/core/db/schema.ts` (L29–35), `src/core/db/sqlStateStore.ts` (L22–35, L100–105) | **MISMATCH (`AUDIT-05`)** | L3 cites `sqlStateStore.ts (L22–36, L95–100)` (live lines are **L22–35** and **L100–105**). |
| `manage/schema/MANIFEST.md` | `manage/schema/db-page-configs.schema.md`, `src/core/db/sqlStateStore.ts` | **MISMATCH (`AUDIT-05`)** | L11 still describes `db-page-configs.schema.md` only as `ENTRY_PAGE_IDS` group parity, omitting `INSTALLED_ENTRY_PAGE_IDS` / `PAGE_MANIFESTS`. |
| `manage/docs/{02,03,05}-*.md` | `src/runner/entryRouting.tsx` (L108–111), `src/trgCore/TrgPageRenderer.tsx` (L34–37), `src/trgCore/trgRouting.ts` (L167–181) | **STALE GUIDANCE (`AUDIT-06`)** | Instructs manual wiring in `EntryPageRenderer`, `TrgPageRenderer`, and `TRG_PAGE_REGISTRY` even though dynamic manifest/UI codegen loading already exists. |
| `manage/AGENTS.md` & `manage/agent-index.json` | `src/pages/{entry,trg}/*`, `scripts/sync-pages.ts` | **MATCH (with `AUDIT-01` runtime enforcement gap)** | `AGENTS.md` Rule 6 forbids `__proto__`/`constructor`/`prototype` keys, which runtime validators do not yet recursively reject inside `manifest.config`. |
| `manage/wrangler.toml`, `manage/_headers`, `manage/CLOUDFLARE-DEPLOY.md` | `server.ts`, `vite.config.ts`, `wrangler.toml` | **MATCH (root `README.md` drift in `AUDIT-05`)** | Strict `/manage/` isolation from `src/`, `dist/`, and `.wrangler/functions-dist/` confirmed. |

---

## 2. Verified Bugs & Mismatches (`AUDIT-01`–`AUDIT-06`)

### `AUDIT-01` (High) — Manifest Validation & Security Parity Gaps (`manage/app.js` + `src/core/pageManifest.ts` vs `manage/schema/page.manifest.schema.json`)

**Affected Files & Lines:**
- `manage/schema/page.manifest.schema.json`: L7, L25, L36, L42, L45, L51, L57–59, L64
- `manage/app.js`: L104–138 (`validateManifestObject`), L621–636 (`installPageEntries`)
- `src/core/pageManifest.ts`: L238–328 (`validatePageManifest`)

**Verified Live Code Proof (`manage/schema/page.manifest.schema.json` L7, L23–65):**
```json
  "additionalProperties": false,
  ...
    "pageId": {
      "type": "string",
      "pattern": "^[a-zA-Z0-9][a-zA-Z0-9-]*$"
    },
    "folderName": {
      "type": "string",
      "minLength": 1,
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
    "meta": {
      "type": "object",
      "additionalProperties": false,
      "required": ["title", "label", "description"],
      "properties": {
        "title": { "type": "string", "minLength": 1 },
        "label": { "type": "string", "minLength": 1 },
        "description": { "type": "string", "minLength": 1 },
        "providerName": { "type": "string", "minLength": 1 },
        "category": { "type": "string", "minLength": 1 },
        "responseEta": { "type": "string", "minLength": 1 }
      }
    },
    "assets": {
      "type": "object",
      "additionalProperties": false,
```

**Verified Live Code Proof (`manage/app.js` L104–138):**
```js
function validateManifestObject(m) {
  if (!m || typeof m !== 'object' || Array.isArray(m)) return 'Manifest must be a JSON object.';
  if (m.schemaVersion !== 1) return 'schemaVersion must be 1.';
  if (typeof m.pageId !== 'string' || !/^[a-z0-9][a-z0-9-]*$/i.test(m.pageId.trim())) {
    return 'Invalid pageId (must be alphanumeric/hyphen slug).';
  }
  if (m.group !== 'entry' && m.group !== 'trg') return 'group must be "entry" or "trg".';
  if (typeof m.folderName !== 'string' || !m.folderName.trim()) return 'folderName required.';
  if (
    !Array.isArray(m.routeIds) ||
    m.routeIds.length === 0 ||
    m.routeIds.some((r) => typeof r !== 'string' || !/^[a-z0-9][a-z0-9-]*$/i.test(r.trim()))
  ) {
    return 'routeIds must be a non-empty array of valid route slugs.';
  }
  ...
  if (!m.config || typeof m.config !== 'object' || Array.isArray(m.config)) return 'config object required.';
  if (m.config.pageId !== m.pageId) return 'config.pageId must match top-level pageId.';
  return null;
}
```

**Verified Live Code Proof (`src/core/pageManifest.ts` L238–328):**
```ts
export function validatePageManifest(raw: unknown): ManifestValidationResult {
  if (!isPlainJsonObject(raw)) {
    return { ok: false, error: 'Manifest must be a JSON object.' };
  }
  ...
  // Missing: additionalProperties: false checks for root, meta, assets
  // Missing: optional meta.providerName / meta.category / meta.responseEta non-empty string checks
  // Missing: recursive forbidden-key check (__proto__, constructor, prototype) inside raw.config
```

**Exact Impact:**
1. **Path Traversal via `folderName` in `/manage/`:** `manage/app.js` L111 never checks `^[a-zA-Z0-9][a-zA-Z0-9_-]*$`, so a malicious ZIP manifest with `"folderName": "../../evil"` passes validation and writes directly into `targetPrefix = 'src/pages/' + manifest.group + '/' + manifest.folderName + '/'` (`manage/app.js` L629).
2. **Whitespace Slug Mismatch:** `manage/app.js` L107 & L115 test `.trim()` on `pageId` and `routeIds`, accepting leading/trailing whitespace that later breaks `scripts/sync-pages.ts` and `src/core/pageManifest.ts` (which test untrimmed strings).
3. **Intra-Manifest Duplicate `routeIds` in `/manage/`:** `validateManifestObject()` does not enforce `uniqueItems: true`; `installPageEntries()` (L621–635) writes files to `session.files` and pushes to `session.added` before `regenerateCodegenFiles()` aborts, leaving corrupted session state.
4. **Schema Contract Drift in Both Validators:** Neither `src/core/pageManifest.ts` nor `manage/app.js` enforces `additionalProperties: false` on root/`meta`/`assets`, validates optional `meta.{providerName,category,responseEta}` types, or recursively rejects prototype-pollution keys (`__proto__`, `constructor`, `prototype`) inside `config` (required by `manage/AGENTS.md` Rule 6).

---

### `AUDIT-02` (High) — Dynamic Target Routing Bug: `TRG_PAGE_LIST` Snapshotted Before Dynamic Manifest Merge (`src/trgCore/trgRouting.ts`)

**Affected Files & Lines:**
- `src/trgCore/trgRouting.ts`: L140 vs L167–181
- Consumers impacted: `src/pages/entry/WorkspacePage/Page.tsx` (L374), `src/pages/trg/SupportPage/Page.tsx` (L143), `src/runner/entryPopup.tsx` (L159)

**Verified Live Code Proof (`src/trgCore/trgRouting.ts` L138–181):**
```ts
};

export const TRG_PAGE_LIST: TrgPageConfig[] = Object.values(TRG_PAGE_REGISTRY);

export function resolveTargetPage(
  ...
}

// Merge any newly installed target manifests dynamically beyond the built-in routes
for (const manifest of INSTALLED_TRG_MANIFESTS) {
  for (const routeId of manifest.routeIds) {
    if (!Object.prototype.hasOwnProperty.call(TRG_PAGE_REGISTRY, routeId)) {
      (TRG_PAGE_REGISTRY as Record<string, TrgPageConfig>)[routeId] = {
        id: routeId as TrgPageId,
        componentPageId: manifest.pageId as TrgComponentPageId,
        title: manifest.meta.title,
        subtitle: manifest.meta.description,
        category: manifest.meta.category ?? manifest.meta.label,
        responseEta: manifest.meta.responseEta ?? 'Live',
        topics: [],
      };
    }
  }
}
```

**Exact Impact:**
`TRG_PAGE_LIST` is evaluated once at module load on **L140** *before* the dynamic merge loop on **L167–181** runs. Consequently, any new `trg` page package installed into `src/pages/trg/<NewPage>/` and synced via `npm run pages:sync` is merged into `TRG_PAGE_REGISTRY`, but **never appears in `TRG_PAGE_LIST`** — making newly installed target pages invisible in the Workspace target selector, SupportPage switcher, and EntryPopup selector.

---

### `AUDIT-03` (High) — `/manage/` Silent Codegen Failures, Unhandled Corrupt ZIP Rejections, Path Traversal & Unsafe Preview URLs (`manage/app.js`, `manage/index.html`)

**Affected Files & Lines:**
- `manage/app.js`: L171–226 (`regenerateCodegenFiles`), L486 (`commitPageDetail`), L515 (`doDeletePage`), L552–557 (`handleProjectZip`), L569–573 (`installPageEntries`), L635 (`installPageEntries`), L647 (`exportCleanZip`), L686–701 (file input event listeners), L703–713 (`loadPreviewFrame`)
- `manage/index.html`: L102

**Verified Live Code Proof (`manage/app.js` L171–197 & `manage/index.html` L102):**
```js
function regenerateCodegenFiles() {
  const seenPageIds = new Set();
  const seenRouteIds = new Set();
  const seenFolders = new Set();
  for (const m of session.manifests) {
    const folderKey = `${m.group}/${m.folderName}`;
    if (seenFolders.has(folderKey)) {
      showToast('error', `Duplicate page folder "src/pages/${folderKey}" detected.`);
      addLog('error', `Codegen aborted: duplicate page folder "src/pages/${folderKey}"`);
      return; // returns undefined — callers ignore failure
    }
    ...
  }
```
```html
<!-- manage/index.html L102 -->
<button class="btn btn-accent" onclick="regenerateCodegenFiles(); renderAll(); showToast('success','Registries regenerated')">⟳ Regenerate Registries</button>
```

**Verified Live Code Proof (`manage/app.js` L642–663, L686–713):**
```js
window.exportCleanZip = function () {
  if (session.files.size === 0) {
    showToast('error', 'Import a project first before exporting.');
    return;
  }
  regenerateCodegenFiles(); // proceeds & downloads stale/broken ZIP even if codegen aborted
  ...
};

document.getElementById('projectZipInput').addEventListener('change', (e) => {
  if (e.target.files?.[0]) void handleProjectZip(e.target.files[0]); // no try/catch, input value never reset
});
document.getElementById('pageZipInput').addEventListener('change', async (e) => {
  if (!e.target.files?.[0]) return;
  const map = await window.PageManagerZip.readZip(await e.target.files[0].arrayBuffer()); // unhandled rejection on corrupt ZIP
  await installPageEntries(map);
});

window.loadPreviewFrame = function () {
  ...
  const raw = input.value.trim();
  if (!raw) {
    showToast('info', 'Enter an app URL (e.g. https://your-app.pages.dev/) to preview.');
    return;
  }
  frame.src = raw; // allows javascript: or data: URLs with no protocol validation
};
```

**Exact Impact:**
1. **False Success & Stale Exports on Codegen Abort:** `regenerateCodegenFiles()` returns `undefined` instead of a boolean (`true`/`false`), so `manage/index.html` L102, `commitPageDetail()` (L486), `doDeletePage()` (L515), `installPageEntries()` (L635), and `exportCleanZip()` (L647) all show green success toasts or export broken archives even after codegen aborts.
2. **Unhandled Corrupt ZIP Exceptions & Re-upload Bug:** Selecting a corrupted/non-ZIP file throws an unhandled Promise rejection with zero toast/log feedback; because `e.target.value` is never cleared, re-selecting the same filename after fixing it does not fire `change`.
3. **ZIP Path Traversal:** `handleProjectZip()` (L552–557) and `installPageEntries()` (L569–573) only strip leading `/` and never normalize `\` separators or reject `..` path segments.
4. **Unsafe Iframe URL Assignment:** `loadPreviewFrame()` (L712) assigns user input directly to `frame.src` without restricting to relative `/` or `http:`/`https:` URLs.

---

### `AUDIT-04` (Medium) — Persistence Outage Sticky Hydration, Edge Binding Cache Key Gaps & Static Config Validation Errors

**Affected Files & Lines:**
- `src/core/apiEngine.ts`: L361–368 (`syncFromPersistence`)
- `src/core/db/sqlStateStore.ts`: L374–376 (`load()`)
- `functions/api/kvStateStore.ts`: L54–56 (`load()`)
- `functions/api/[[path]].ts`: L41, L43, L111–121 (`d1EnginesByBinding`), L158–169 (`kvEnginesByBinding`)
- `src/App.Config.ts`: L529–546 (`validateAppConfigPatch`)

**Verified Live Code Proof (`src/core/apiEngine.ts` L361–368 + `src/core/db/sqlStateStore.ts` L374–376):**
```ts
// src/core/apiEngine.ts L361–368
  async function syncFromPersistence(force = false): Promise<void> {
    if (!persistence) return;
    if (hasHydratedFromPersistence && !force) return;
    try {
      const snapshot = await persistence.load();
      hasHydratedFromPersistence = true;
      if (!snapshot || typeof snapshot !== 'object') return;
```
```ts
// src/core/db/sqlStateStore.ts L374–376
    } catch {
      return null;
    }
```

**Verified Live Code Proof (`functions/api/[[path]].ts` L41–43, L110–122, L156–169):**
```ts
  const d1EnginesByBinding = new WeakMap<object, ApiEngine>();
  const neonEnginesByUrl = new Map<string, ApiEngine>();
  const kvEnginesByBinding = new WeakMap<object, ApiEngine>();
...
    const d1Binding = context.env?.DB;
    if (isD1DatabaseLike(d1Binding)) {
      let d1Engine = d1EnginesByBinding.get(d1Binding);
      if (!d1Engine) {
        d1Engine = createApiEngine({
          runtimeLabel: 'cloudflare-pages-functions',
          storageLabel: 'cloudflare-d1',
          ...resolvedOptions,
          persistence: createD1Persistence(d1Binding),
        });
        d1EnginesByBinding.set(d1Binding, d1Engine);
      }
      return d1Engine.handleRequest(context.request);
    }
```

**Verified Live Code Proof (`src/App.Config.ts` L529–546):**
```ts
    if (input.routing.activeEntryPageId !== undefined) {
      if (!isProviderEntryPageId(input.routing.activeEntryPageId)) {
        return {
          ok: false,
          error: `routing.activeEntryPageId must be one of: ${PROVIDER_ENTRY_PAGE_IDS.join(', ')}.`,
        };
      }
      routingPatch.activeEntryPageId = input.routing.activeEntryPageId;
    }
    if (input.routing.activeTrgPageId !== undefined) {
      if (!isTrgRouteId(input.routing.activeTrgPageId)) {
        return {
          ok: false,
          error: `routing.activeTrgPageId must be one of: ${Object.values(TRG_ROUTE_IDS).join(', ')}.`,
        };
      }
      routingPatch.activeTrgPageId = input.routing.activeTrgPageId;
    }
```

**Exact Impact:**
1. **Sticky Failed Hydration on Transient DB/KV Read Error:** Because `sqlStateStore.load()` and `kvStateStore.load()` catch read errors and return `null` instead of throwing (or signaling failure), `apiEngine.ts` L366 sets `hasHydratedFromPersistence = true`. On Node (`forceSyncOnRead: false`), a transient startup DB outage causes the engine to serve default seeded state forever on `GET` requests until a write occurs.
2. **Edge D1/KV Security Config Cache Aliasing:** Unlike `neonEnginesByUrl` (L127) and `memoryEnginesBySecurityKey` (L172), `d1EnginesByBinding` and `kvEnginesByBinding` cache strictly by binding object identity, ignoring changes in `API_AUTH_TOKEN`, `REQUIRE_AUTH_FOR_READS`, `FORCE_SYNC_ON_READ`, `CORS_ALLOWED_ORIGIN`, or `RATE_LIMIT_MAX_MUTATING_PER_MIN` if the same binding reference is reused across env configurations (e.g., tests or multi-env handlers).
3. **Stale Validation Error Lists:** `validateAppConfigPatch()` accepts dynamic manifest IDs via `isProviderEntryPageId()` / `isTrgRouteId()`, but its error messages (L533, L542) still print only the static `PROVIDER_ENTRY_PAGE_IDS` / `TRG_ROUTE_IDS` arrays.

---

### `AUDIT-05` (Medium) — `/manage/schema/*` & Root `README.md` Parity Mismatches vs Live Code

**Affected Files & Lines:**
1. `manage/schema/entry-page.props.schema.md` L28 & L43 vs `src/runner/entryRouting.tsx` L87 & L102:
   - Schema L28: `pagesConfig?: Record<string, unknown>;` → Live L87: `pagesConfig?: Partial<AppPagesConfig>;`
   - Schema L43: `onOpenEntryPopup?: (sourceTrigger?: string) => void;` → Live L102: `onOpenEntryPopup: (sourceTrigger?: string) => void;` (required, not optional)
2. `manage/schema/trg-page.props.schema.md` L28 vs `src/trgCore/TrgPageRenderer.tsx` L49:
   - Schema L28 cites `TrgPageRenderer.tsx L55` → Live `onDecision={props.onWindowsLightDecision}` is on **L49**.
3. `manage/schema/db-page-configs.schema.md` L3 vs `src/core/db/sqlStateStore.ts` L22–35 & L100–105:
   - Schema L3 cites `sqlStateStore.ts (L22–36, L95–100)` → Live `VALID_ENTRY_PAGE_ID_SET` is **L22–35** and `resolvePageGroup()` is **L100–105**.
4. `manage/schema/MANIFEST.md` L11:
   - Still describes `db-page-configs.schema.md` as `` `page_configs` table & `ENTRY_PAGE_IDS` group parity `` instead of referencing `INSTALLED_ENTRY_PAGE_IDS` and `PAGE_MANIFESTS`.
5. `README.md` L17, L23, L80, L93:
   - **L23:** Claims `65 automated unit, SQL, HTTP, and Worker tests across 13 suites` → Live test suite is **`70` passing tests across `14` test files**.
   - **L80:** Lists `manifest.json` inside `src/pages/entry/` & `src/pages/trg/` → Actual filename is **`page.manifest.json`**.
   - **L93:** Documents `GET /api/health` payload as `{ ok, service, runtime, storageMode, timestamp }` → Omits live field **`storageHealthy`** (`src/core/apiEngine.ts` L969).
   - **L17:** Describes `manage/` strictly as dev-only without noting standalone Cloudflare Pages deployment documented in `manage/CLOUDFLARE-DEPLOY.md`.

---

### `AUDIT-06` (Low) — Outdated Manual-Wiring Guidance in `/manage/docs/`

**Affected Files & Lines:**
- `manage/docs/02-CREATE-ENTRY-PAGE-GUIDE.md`: L69–72
- `manage/docs/03-CREATE-TRG-PAGE-GUIDE.md`: L79–82
- `manage/docs/05-AI-AGENT-WORKFLOW-AND-CHECKLIST.md`: L22–24

**Verified Live Code Proof (`src/runner/entryRouting.tsx` L108–111 & `src/trgCore/TrgPageRenderer.tsx` L34–37):**
```tsx
// EntryPageRenderer already resolves dynamically from pages.ui.gen.ts:
const PageComponent =
  ENTRY_PAGE_COMPONENTS[resolvedId] ??
  ENTRY_PAGE_COMPONENTS[CHATS_ENTRY_PAGE_ID] ??
  Object.values(ENTRY_PAGE_COMPONENTS)[0];

// TrgPageRenderer already resolves dynamically from pages.ui.gen.ts:
const PageComponent =
  TRG_PAGE_COMPONENTS[trgConfig.componentPageId] ??
  TRG_PAGE_COMPONENTS[SUPPORT_TRG_PAGE_ID] ??
  Object.values(TRG_PAGE_COMPONENTS)[0];
```

**Exact Impact:**
The three `/manage/docs/` guides still instruct developers and AI agents to manually wire `EntryPageRenderer`, `TrgPageRenderer`, and `TRG_PAGE_REGISTRY`, which contradicts the actual automated codegen resolution in `pages.ui.gen.ts` and dynamic manifest merging in `entryRouting.tsx` / `trgRouting.ts` (once `AUDIT-02` is fixed).

---

## 3. Full-Project Real Working Features Inventory (Live Verified)

| Subsystem | Live Implementation | Verification Proof |
| :--- | :--- | :--- |
| **API Engine (12 Routes)** | `src/core/apiEngine.ts` | `OPTIONS /api/*`, `HEAD/GET /api/health` (with `storageHealthy`), `GET/PATCH /api/config`, `GET /api/chats`, `POST /api/chats/profiles`, `GET/POST /api/chats/:id/messages`, `PATCH /api/chats/:id/{read,mute}`, `GET/POST /api/workspace/tasks`, `PATCH/DELETE /api/workspace/tasks/:id`. |
| **Multi-DB Persistence (`db0`)** | `src/core/db/{schema,sqlStateStore,nodeDbAdapter}.ts`, `functions/api/{edgeDbAdapter,kvStateStore}.ts` | 6 normalized SQL tables (`app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`), Node `node:sqlite` + `pg.Pool` + stateless HTTP `neon()`, Cloudflare `D1` batching + `APP_STATE_KV` + `memory` fallback. |
| **Security & Edge Controls** | `src/core/apiEngine.ts`, `server.ts`, `functions/api/[[path]].ts` | Sliding-window mutating rate limiter with pruning, optional `API_AUTH_TOKEN` (`Bearer` / `X-Api-Key`), `REQUIRE_AUTH_FOR_READS`, `FORCE_SYNC_ON_READ`, `CORS_ALLOWED_ORIGIN`, strict JSON size/schema guards. |
| **URL Query Routing & History** | `src/App.tsx` | Live `?view=&entry=&trg=&chat=` query parsing, `replaceState` sync, and `popstate` listener (gated by `routing.allowUrlOverride`). |
| **Entry & Target Pages** | `src/pages/entry/{ChatsPage,InstagramEntryPage,WorkspacePage}`, `src/pages/trg/{SupportPage,windowsLight}` | Switchable 3-column Messenger (`ChatsPage`) & 2-column Direct (`InstagramEntryPage`), inline `WorkspacePage` control panel (zero Settings modals), live Support ticket creation via `/api/workspace/tasks`, `WindowsLightPage` decision task logging. |
| **Hybrid USA Girls Profiles** | `src/data/profileGenerator.ts`, `POST /api/chats/profiles` | Deterministic 10,000-name pool + 12 local portraits + optional `randomuser.me` API enrichment with `builtin-fallback`. |
| **JSON Page Package Codegen** | `scripts/sync-pages.ts`, `src/generated/pages.{manifest,ui}.gen.ts` | Auto-syncs `3 entry + 2 trg` manifests into Web-Standard manifest registry and React UI component map with strict `/manage/` isolation. |

---

## 4. Demo-Only / Simulated Controls Inventory (`DEMO-01`–`DEMO-05`)

All 5 intentionally simulated controls were verified in live JSX and confirmed to carry explicit `(Demo)` user tooltips/labels:

| ID | Control | Live Source Proof | Verified Behavior |
| :--- | :--- | :--- | :--- |
| `DEMO-01` | Voice & Video Call Buttons | `ChatArea.tsx` (L140–159), `InstagramEntryPage/Page.tsx` (L316–333) | Logs a simulated call message to the chat thread; labeled `(Demo — logs a simulated ... call message)`. |
| `DEMO-02` | Composer Voice / Photo / Sticker / GIF / Emoji Buttons | `ChatComposer.tsx` (L46–135), `InstagramEntryPage/Page.tsx` (L410–418) | Inserts text placeholders (`[🎤 Voice clip]`, `[📷 Photo]`, `[✨ Sticker]`, `[🎬 GIF]`, `😊`); labeled `(Demo — inserts a text placeholder / quick emoji)`. |
| `DEMO-03` | `TopNav` Center Navigation Tabs | `TopNav.tsx` (L8–18, L85) | `Video`, `Friends`, `Marketplace`, `Gaming` toggle visual active tab state only; labeled `(Demo tab)`. |
| `DEMO-04` | `WindowsLightPage` (`DemoDesk Light`) | `src/pages/trg/windowsLight/Page.tsx`, `src/App.tsx` (L772–777) | Static Lorem-Ipsum UI mockup paired with real `onDecision` task creation via `/api/workspace/tasks`. |
| `DEMO-05` | `SupportPage` Help Topic Cards | `src/trgCore/trgRouting.ts` (L42–137), `src/pages/trg/SupportPage/Page.tsx` (L174–189) | Static overview cards paired with a real live ticket submission form persisted via `/api/workspace/tasks`. |

---

## 5. High-Level Recommended Fix Grouping (For Future Implementation Plan)

*(Note: This is only a recommended phase breakdown summary — no implementation plan or code edits have been created yet.)*

1. **Phase 01 — Core Manifest Validation, Dynamic Target Routing & Backend/Edge Resilience** (`AUDIT-01` core, `AUDIT-02`, `AUDIT-04`):
   - Fix `TRG_PAGE_LIST` ordering in `src/trgCore/trgRouting.ts` so dynamically installed `trg` pages immediately appear in all target selectors.
   - Harden `validatePageManifest()` in `src/core/pageManifest.ts` (`additionalProperties: false`, optional `meta.*` validation, recursive forbidden-key rejection).
   - Fix `apiEngine.ts` hydration-retry on transient `load()` failures, key `d1EnginesByBinding`/`kvEnginesByBinding` with security options in `functions/api/[[path]].ts`, and update `App.Config.ts` validation error lists to reflect dynamic manifest IDs.
2. **Phase 02 — `/manage/` Standalone Security, Validation & Error-Handling Hardening** (`AUDIT-01` manage, `AUDIT-03`):
   - Align `manage/app.js` `validateManifestObject()` 100% with `page.manifest.schema.json` (untrimmed slugs, `folderName` regex, unique `routeIds`, `additionalProperties: false`, forbidden keys).
   - Make `regenerateCodegenFiles()` return a boolean and check it in all callers (`manage/app.js`, `manage/index.html`).
   - Add `try/catch` + input reset on ZIP uploads, ZIP path-traversal sanitization (`..` & `\`), and `http:`/`https:`/relative-path validation in `loadPreviewFrame()`.
3. **Phase 03 — `/manage/` Frozen Schema Docs, Guides & Root `README.md` 100% Parity Sync** (`AUDIT-05`, `AUDIT-06`):
   - Sync `manage/schema/{entry-page.props,trg-page.props,db-page-configs}.schema.md`, `manage/schema/MANIFEST.md`, `manage/docs/{02,03,05}-*.md`, and root `README.md` with exact live types, line references, test counts (`70` across `14` files), and dynamic manifest architecture.
