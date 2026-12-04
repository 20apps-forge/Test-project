# AI Agent Guide — `manage/` & Page Package System

> **Audience:** AI Coding Agents & Automated Tools
> **Purpose:** Zero-ambiguity rules to create, validate, and register bug-free `entry` and `trg` pages in `ha4k/Test-project`.

---

## 1. Mandatory Reading Order
0. **Machine Index:** Parse [`manage/agent-index.json`](./agent-index.json) and [`manage/MANIFEST.md`](./MANIFEST.md) for fast path resolution.
1. Read [`manage/schema/page.manifest.schema.json`](./schema/page.manifest.schema.json) (frozen manifest JSON Schema).
2. Read [`manage/docs/01-PAGES-ARCHITECTURE.md`](./docs/01-PAGES-ARCHITECTURE.md) (folder & codegen architecture).
3. Depending on the target group:
   - **`entry` page:** Follow [`manage/docs/02-CREATE-ENTRY-PAGE-GUIDE.md`](./docs/02-CREATE-ENTRY-PAGE-GUIDE.md) and [`manage/schema/entry-page.props.schema.md`](./schema/entry-page.props.schema.md).
   - **`trg` page:** Follow [`manage/docs/03-CREATE-TRG-PAGE-GUIDE.md`](./docs/03-CREATE-TRG-PAGE-GUIDE.md) and [`manage/schema/trg-page.props.schema.md`](./schema/trg-page.props.schema.md).
4. Read [`manage/docs/04-ASSETS-CONFIG-AND-VALIDATION.md`](./docs/04-ASSETS-CONFIG-AND-VALIDATION.md) and [`manage/docs/05-AI-AGENT-WORKFLOW-AND-CHECKLIST.md`](./docs/05-AI-AGENT-WORKFLOW-AND-CHECKLIST.md) before running codegen.

---

## 2. Non-Negotiable Golden Rules (Violations Break Build)
- **Rule 1 (`Page.tsx` Default Export):** `scripts/sync-pages.ts` imports `Page.tsx` using a **default import** (`import EntryPage_0 from '../pages/entry/<folderName>/Page'`). Every `Page.tsx` MUST have `export default <ComponentName>;`.
- **Rule 2 (`folderName` Exact Match):** `manifest.folderName` MUST match the exact directory name under `src/pages/<group>/<folderName>/`.
- **Rule 3 (`group` Exact Match):** A manifest inside `src/pages/entry/` MUST set `"group": "entry"`. A manifest inside `src/pages/trg/` MUST set `"group": "trg"`.
- **Rule 4 (Global Uniqueness):** `pageId` and every item in `routeIds` MUST be globally unique across **all** `entry` and `trg` pages, matching `/^[a-z0-9][a-z0-9-]*$/i`.
- **Rule 5 (Config `pageId` Parity):** `manifest.config.pageId` MUST equal `manifest.pageId` (and is schema-locked against runtime patching).
- **Rule 6 (Web-Standard Pure JSON):** `page.manifest.json` MUST be pure JSON with **zero** `node:*` imports, **zero** React/JSX, and **zero** forbidden keys (`__proto__`, `constructor`, `prototype`).
- **Rule 7 (Never Edit Generated Files):** NEVER manually edit `src/generated/pages.manifest.gen.ts` or `src/generated/pages.ui.gen.ts`. Always run `npm run sync:pages`.
- **Rule 8 (Verify Before Finishing):** Always run `npm run sync:pages && npm run typecheck && npm test`.
