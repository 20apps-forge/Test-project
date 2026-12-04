# `05` — AI Agent Workflow & Pre-Commit Checklist

> **For AI Agents:** Follow this deterministic workflow whenever asked to create, clone, or modify a page package.

---

## 1. Decision Tree: Which Group Should I Use?
- **Create under `src/pages/entry/<FolderName>/` (`group: "entry"`)** when the page is:
  - A primary provider inbox / entry shell (like `ChatsPage`, `InstagramEntryPage`), OR
  - A workspace/control view (`WorkspacePage`).
- **Create under `src/pages/trg/<FolderName>/` (`group: "trg"`)** when the page is:
  - A destination/target page opened after entry popup acceptance or support navigation (like `SupportPage`, `windowsLight`).

---

## 2. Deterministic Execution Sequence
1. **Parse Index & Schema:** Read `manage/agent-index.json` and `manage/schema/page.manifest.schema.json`.
2. **Check Existing IDs:** Inspect `src/generated/pages.manifest.gen.ts` (read-only!) to verify your chosen `pageId` and `routeIds` do not collide with any existing page.
3. **Create Package Files:**
   - `src/pages/<group>/<FolderName>/page.manifest.json`
   - `src/pages/<group>/<FolderName>/Page.tsx` (with **both** named export and `export default`)
4. **Wire Routing & Config (If User-Selectable):**
   - For `entry` providers: update `ENTRY_PAGE_IDS` / `ProviderEntryPageId` / `pages` in `src/App.Config.ts` and `src/runner/entryRouting.tsx`.
   - For `trg` pages: update `TRG_PAGE_IDS` / `TrgPageId` in `src/App.Config.ts`, `TRG_PAGE_REGISTRY` in `src/trgCore/trgRouting.ts`, and `src/trgCore/TrgPageRenderer.tsx`.
5. **Run Codegen & Verification:**
   ```bash
   npm run sync:pages
   npm run typecheck
   npm test
   ```

---

## 3. Pre-Commit Verification Checklist
- [ ] `page.manifest.json` validates against `manage/schema/page.manifest.schema.json` (`schemaVersion: 1`).
- [ ] `manifest.folderName` === directory name; `manifest.group` === parent folder (`entry` or `trg`).
- [ ] `manifest.config.pageId` === `manifest.pageId`.
- [ ] `Page.tsx` has `export default`.
- [ ] `npm run sync:pages` succeeded without duplicate `pageId` or `routeId` errors.
- [ ] `src/generated/pages.manifest.gen.ts` and `src/generated/pages.ui.gen.ts` were generated (not hand-edited).
- [ ] `npm run typecheck` and `npm test` pass with `0` errors.
