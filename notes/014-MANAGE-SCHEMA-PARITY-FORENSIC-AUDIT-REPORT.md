# Scope-Locked Forensic Audit Report: `/manage/` Schema, Config & DB Parity

> **Scope Lock:** `/manage/` (`manage/schema/`, `manage/docs/`, `manage/app.js`, `manage/AGENTS.md`) cross-checked strictly against live project structure (`src/pages/{entry,trg}/*`), `src/App.Config.ts`, `src/core/pageManifest.ts`, `scripts/sync-pages.ts`, and Database (`src/core/db/schema.ts`, `src/core/db/sqlStateStore.ts`).
> **Constraint:** Audit report only — no implementation or deployment plan included yet.

---

## 1. `/manage/` Schema vs Live Project Parity Matrix (Verified)

| Layer | Status | Exact Source Proof |
| :--- | :--- | :--- |
| **All 5 Live `page.manifest.json` Files vs `manage/schema/page.manifest.schema.json`** | **100% Matched** | `ChatsPage` (`facebook-messenger`), `InstagramEntryPage` (`instagram-direct`), `WorkspacePage` (`workspace-control`), `SupportPage` (`support-center`), `windowsLight` (`windows-light-page`) all match `schemaVersion: 1`, `group`, `folderName`, `routeIds`, `meta`, `assets`, and `config.pageId`. |
| **Codegen (`scripts/sync-pages.ts`) vs `manage/app.js`** | **Matched** | Both enforce `group`/`folderName` path parity, duplicate `pageId`/`routeId` rejection, `assets.*` string maps, `meta.{title,label,description}`, and `folderName` sorting. |
| **Standalone Cloudflare Pages (`manage/wrangler.toml`, `_headers`, `package.json`)** | **Matched** | `pages_build_output_dir = "."`, security headers, and non-recursive preview iframe guard verified. |
| **Remaining `/manage/` Mismatches & Gaps** | **`3` Findings (`MS-01`–`MS-03`)** | Detailed with exact code proofs below. |

---

## 2. Verified `/manage/` Schema, Config & DB Mismatches (`MS-01`–`MS-03`)

### `MS-01` (Medium — `config.pageId` Parity Enforcement Missing in `manage/app.js`)
- **Files:** [`manage/schema/page.manifest.schema.json`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/manage/schema/page.manifest.schema.json) (L81–91), [`manage/app.js`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/manage/app.js) (L135–136)
- **Proof (`manage/schema/page.manifest.schema.json` L81–89 vs `manage/app.js` L135):**
```json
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
  if (!m.config || typeof m.config !== 'object' || Array.isArray(m.config)) return 'config object required.';
  return null;
```
- **Impact:** `manage/schema/page.manifest.schema.json` requires `config.pageId === pageId`, whereas `manage/app.js` (`validateManifestObject`) only checks that `m.config` is an object and never rejects a missing or mismatched `m.config.pageId`.

---

### `MS-02` (Medium — Array Config Parity Between `/manage/` & `src/core/pageManifest.ts`)
- **Files:** [`manage/app.js`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/manage/app.js) (L261–276), [`manage/docs/04-ASSETS-CONFIG-AND-VALIDATION.md`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/manage/docs/04-ASSETS-CONFIG-AND-VALIDATION.md) (L20), [`src/core/pageManifest.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/core/pageManifest.ts) (L79–106, L156–200)
- **Proof (`src/core/pageManifest.ts` L100–106):**
```ts
    if (typeof baseVal === 'boolean') {
      out[key] = typeof rawVal === 'boolean' ? rawVal : baseVal;
      continue;
    }

    out[key] = baseVal;
  }
```
- **Impact:** `/manage/` allows editing array fields in `manifest.config` (`type: 'array'`), but `resolveConfigFromShape()` and `validateConfigPatchAgainstShape()` in `src/core/pageManifest.ts` only handle `object`, `string`, `number`, and `boolean` — any array config field is ignored on merge and rejected by `PATCH /api/config`.

---

### `MS-03` (Low-Medium — `WorkspacePage` ID Typo & DB `page_configs` Contract Documentation)
- **Files:** [`manage/schema/entry-page.props.schema.md`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/manage/schema/entry-page.props.schema.md) (L40), [`src/App.Config.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/App.Config.ts) (L61), [`src/core/db/schema.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/core/db/schema.ts) (L29–35), [`src/core/db/sqlStateStore.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/core/db/sqlStateStore.ts) (L28, L93–95)
- **Proof (`src/App.Config.ts` L61 & `src/core/db/sqlStateStore.ts` L93–95):**
```ts
export const ENTRY_PAGE_IDS = {
  chats: 'facebook-messenger',
  instagram: 'instagram-direct',
  workspace: 'workspace-control',
} as const;
```
```ts
function resolvePageGroup(pageId: string): 'entry' | 'trg' {
  return VALID_ENTRY_PAGE_ID_SET.has(pageId) ? 'entry' : 'trg';
}
```
- **Impact:**
  1. `manage/schema/entry-page.props.schema.md` states `pageId: "workspace"` instead of the actual `pageId: "workspace-control"`.
  2. `manage/schema/` does not yet include the frozen DB `page_configs` table contract (`page_id`, `page_group`, `schema_version`, `config_json`, `updated_at`) showing how `sqlStateStore.ts` derives `page_group` from `ENTRY_PAGE_IDS` in `src/App.Config.ts`.

---

## 3. Real vs Demo-Only Features Summary
- **Real / Working:** All `5` installed page packages, `scripts/sync-pages.ts`, `db0` (`page_configs` SQLite/PG/Neon/D1 + KV), `/manage/` ZIP/manifest editor, and standalone Cloudflare Pages deployment.
- **Demo-Only (`DEMO-01`–`DEMO-05`, Labeled `(Demo)`):** Call buttons, composer media placeholders, `TopNav` center tabs, `WindowsLightPage` Lorem-Ipsum UI, and `SupportPage` static help cards.

---

## 4. Recommended Phase Count (Audit Recommendation Only)
Fixing all `3` `/manage/` schema/config/DB parity findings (`MS-01`–`MS-03`) cleanly fits into **`1` Scope-Locked Phase**:
1. **Phase 01 — `/manage/` Schema, Config & DB Parity Sync (`MS-01`, `MS-02`, `MS-03`):** Enforce `config.pageId === pageId` in `manage/app.js`, add array support to `resolveConfigFromShape` / `validateConfigPatchAgainstShape` in `src/core/pageManifest.ts`, fix `"workspace-control"` in `entry-page.props.schema.md`, and add `manage/schema/db-page-configs.schema.md` documenting `page_configs` & `ENTRY_PAGE_IDS` parity.
