# Scope-Locked Forensic Audit Report — `/manage/` Markdown, Docs, Guidelines & AI Agent Playbooks (`016`)

> **Audit Scope Lock:** All Markdown, docs, guidelines, AI agent playbooks, and frozen schemas inside `/manage/` (`manage/AGENTS.md`, `manage/agent-index.json`, `manage/MANIFEST.md`, `manage/README.md`, `manage/CLOUDFLARE-DEPLOY.md`, `manage/docs/*`, `manage/schema/*`) vs Live Codebase (`src/App.Config.ts`, `src/runner/entryRouting.tsx`, `src/trgCore/trgRouting.ts`, `src/trgCore/TrgPageRenderer.tsx`, `src/pages/{entry,trg}/*`, `scripts/sync-pages.ts`, `src/core/pageManifest.ts`, `src/core/db/schema.ts`, `src/core/db/sqlStateStore.ts`).  
> **Repository:** [`ha4k/Test-project`](https://dev.vib.tools/ha4k/Test-project/src/branch/main) (Branch: `main`)  
> **Audit Method:** Direct Gitea MCP source-code inspection only (zero assumptions, zero implementation plan or code edits).

---

## Executive Summary

| Metric | Verified Result |
| :--- | :--- |
| **Total Verified Bugs / Doc-vs-Code Mismatches** | **`4` (`MD-01` – `MD-04`)** |
| **Frozen JSON / DB / Manifest Schemas (`page.manifest.schema.json`, `zip-package.schema.json`, `db-page-configs.schema.md`)** | **`100%` Match with Live Code** |
| **Demo-Only UI Features (`DEMO-01`–`DEMO-05`)** | **`5` Explicitly Labeled `(Demo)` Features** |
| **Recommended Fix Phases** | **`1` Phase** (`Manage Docs, Props Contract & sync-pages Folder Parity`) |

---

## 1. Real Working Features vs Demo-Only Features (`DEMO-01`–`DEMO-05`)

- **Real Working Features:**
  - Manifest-driven `entry` & `trg` page registry (`src/pages/{entry,trg}/*/page.manifest.json`, `scripts/sync-pages.ts`, `src/generated/pages.{manifest,ui}.gen.ts`).
  - Runtime config validation & Option-01 (`db0`) persistence (`app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state` across `node:sqlite`, `pg.Pool`, Cloudflare D1, KV fallback).
  - Browser-based `/manage/` ZIP & manifest inspector (`manage/app.js`, `manage/zip.js`) with `config.pageId === pageId` enforcement and array-safe flat config editing.
- **Explicitly Labeled Demo-Only Features (`DEMO-01`–`DEMO-05`):**
  1. **`DEMO-01`:** Audio/Video call buttons (`ChatArea.tsx`, `InstagramEntryPage/Page.tsx`).
  2. **`DEMO-02`:** Composer media attachment placeholders (`ChatComposer.tsx`, `InstagramEntryPage/Page.tsx`).
  3. **`DEMO-03`:** `TopNav` center navigation tabs (`TopNav.tsx`).
  4. **`DEMO-04`:** `WindowsLightPage` mockup (`src/pages/trg/windowsLight/Page.tsx`).
  5. **`DEMO-05`:** `SupportPage` static help center cards (`trgRouting.ts`, `SupportPage/Page.tsx`).

---

## 2. Verified Bugs & Doc-vs-Code Mismatches (`MD-01` – `MD-04`)

### `MD-01` — `manage/schema/trg-page.props.schema.md` Documents `onLogAction` Instead of `onDecision`
- **Doc Claim ([`manage/schema/trg-page.props.schema.md`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/manage/schema/trg-page.props.schema.md#L28-L29) L28–29):**
```markdown
- Optional decision-logging callback (used by `windowsLight`):
  `onLogAction?: (title: string, linkedChatId?: number, details?: string) => Promise<boolean> | boolean | void;`
```
- **Actual Code ([`src/trgCore/TrgPageRenderer.tsx`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/trgCore/TrgPageRenderer.tsx#L25) L25 & L55, [`src/pages/trg/windowsLight/Page.tsx`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/pages/trg/windowsLight/Page.tsx#L21) L21):**
```tsx
// src/trgCore/TrgPageRenderer.tsx (L25, L55)
  onWindowsLightDecision?: (decision: 'allow' | 'deny') => void;
...
      onDecision={props.onWindowsLightDecision}
```
```ts
// src/pages/trg/windowsLight/Page.tsx (L21)
  onDecision?: (decision: 'allow' | 'deny') => void;
```
- **Impact:** Any AI agent or developer reading `trg-page.props.schema.md` will wire `onLogAction` instead of `onDecision` for decision-logging `trg` pages.

---

### `MD-02` — `manage/docs/02-CREATE-ENTRY-PAGE-GUIDE.md` References Non-Existent `DEFAULT_GLOBAL_APP_CONFIG.pages` & Derived Type `ProviderEntryPageId`
- **Doc Claim ([`manage/docs/02-CREATE-ENTRY-PAGE-GUIDE.md`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/manage/docs/02-CREATE-ENTRY-PAGE-GUIDE.md#L70-L72) L70–72):**
```markdown
1. Add the new ID to `ENTRY_PAGE_IDS` and `ProviderEntryPageId` in `src/App.Config.ts`.
2. Add default page config handling in `src/App.Config.ts` (`DEFAULT_GLOBAL_APP_CONFIG.pages`).
3. Ensure `src/runner/entryRouting.tsx` recognizes the page ID in `EntryPageRenderer`.
```
- **Actual Code ([`src/App.Config.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/App.Config.ts#L67-L91) L67–70, L91, L207–223):**
```ts
export const PROVIDER_ENTRY_PAGE_IDS = [
  ENTRY_PAGE_IDS.chats,
  ENTRY_PAGE_IDS.instagram,
] as const;
...
export type ProviderEntryPageId = (typeof PROVIDER_ENTRY_PAGE_IDS)[number];
...
export const PAGES_CONFIG: AppPagesConfig = {
  ...DEFAULT_PAGES_CONFIG,
  [ENTRY_PAGE_IDS.chats]: CHATS_PAGE_CONFIG,
  ...
} as AppPagesConfig;

export const GLOBAL_APP_CONFIG: GlobalAppConfig = {
  schemaVersion: APP_CONFIG_SCHEMA_VERSION,
  site: SITE_CONFIG,
  routing: ROUTING_CONFIG,
  popup: POPUP_CONFIG,
  profiles: PROFILE_CONFIG_DEFAULTS,
  pages: PAGES_CONFIG,
};
```
- **Impact:** `DEFAULT_GLOBAL_APP_CONFIG` does not exist (`GLOBAL_APP_CONFIG` / `PAGES_CONFIG` are used), and `ProviderEntryPageId` is derived automatically from `PROVIDER_ENTRY_PAGE_IDS`.

---

### `MD-03` — `manage/docs/03-CREATE-TRG-PAGE-GUIDE.md` Claims `TrgPageId` Lives in `src/App.Config.ts`
- **Doc Claim ([`manage/docs/03-CREATE-TRG-PAGE-GUIDE.md`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/manage/docs/03-CREATE-TRG-PAGE-GUIDE.md#L80) L80):**
```markdown
1. Add route ID(s) to `TRG_PAGE_IDS` / `TrgPageId` in `src/App.Config.ts`.
```
- **Actual Code ([`src/App.Config.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/App.Config.ts#L75-L94) L75–94 & [`src/trgCore/trgRouting.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/trgCore/trgRouting.ts#L11) L11):**
```ts
// src/App.Config.ts (L75-94)
export const TRG_PAGE_IDS = {
  support: 'support-center',
  windowsLight: 'windows-light-page',
} as const;
...
export const TRG_ROUTE_IDS = { ... } as const;
export type TrgComponentPageId = (typeof TRG_PAGE_IDS)[keyof typeof TRG_PAGE_IDS];
export type TrgRouteId = (typeof TRG_ROUTE_IDS)[keyof typeof TRG_ROUTE_IDS];
```
```ts
// src/trgCore/trgRouting.ts (L11)
export type TrgPageId = TrgRouteId;
```
- **Impact:** `TrgPageId` is an alias in `src/trgCore/trgRouting.ts`, while `src/App.Config.ts` defines `TRG_PAGE_IDS` and `TRG_ROUTE_IDS`.

---

### `MD-04` — `scripts/sync-pages.ts` Missing `folderName` Parity Check Documented in `manage/AGENTS.md`
- **Guideline Claim ([`manage/AGENTS.md`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/manage/AGENTS.md#L21) L21 & [`manage/app.js`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/manage/app.js#L153-L156) L153–156):**
```markdown
- **Rule 2 (`folderName` Exact Match):** `manifest.folderName` MUST match the exact directory name under `src/pages/<group>/<folderName>/`.
```
```js
// manage/app.js (L153-156)
      if (parsed.group !== match[1] || parsed.folderName !== match[2]) {
        addLog('error', `Path parity mismatch in ${relPath}: expected group="${match[1]}", folderName="${match[2]}"`);
        continue;
      }
```
- **Actual Code ([`scripts/sync-pages.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/scripts/sync-pages.ts#L60-L66) L60–66 & L136, L142):**
```ts
    if (validation.manifest.group !== group) {
      throw new Error(
        `[pages:sync] Group mismatch in ${path.relative(ROOT_DIR, manifestPath)}: expected "${group}", got "${validation.manifest.group}"`
      );
    }

    manifests.push(validation.manifest);
```
- **Impact:** Unlike `manage/app.js`, `scripts/sync-pages.ts` checks `group` parity but skips `validation.manifest.folderName !== folderName`, allowing a mismatched `folderName` to silently generate a broken import in `src/generated/pages.ui.gen.ts` (`L136`, `L142`).

---

## 3. Verified 100% Parity Areas (No Bugs Found)
- **`manage/schema/page.manifest.schema.json` (L1–94) & `manage/app.js` (L104–184):** 100% aligned with all 5 live `page.manifest.json` files and `src/core/pageManifest.ts`.
- **`manage/schema/db-page-configs.schema.md` (L1–19):** 100% aligned with `src/core/db/schema.ts` (`page_configs` L29–35) and `src/core/db/sqlStateStore.ts` (`ENTRY_PAGE_IDS` L28, L93–95).
- **`manage/schema/zip-package.schema.json` (L1–25):** 100% aligned with `manage/app.js` & `manage/zip.js`.
- **`manage/AGENTS.md` Rules 1, 3–8, `manage/agent-index.json`, `manage/docs/01`, `04`, `05`, `06`, `manage/CLOUDFLARE-DEPLOY.md`:** All verified accurate against `package.json` (`pages:sync`, `sync:pages`, `lint`, `typecheck`, `test`, `build`).
