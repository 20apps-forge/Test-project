# `06` — Troubleshooting & FAQ

## 1. `[pages:sync] Missing Page.tsx` or `Missing page.manifest.json`
- **Cause:** A subfolder inside `src/pages/entry/` or `src/pages/trg/` is missing one of the two required files.
- **Fix:** Ensure every folder under `src/pages/{entry,trg}/<FolderName>/` contains both `page.manifest.json` and `Page.tsx`.

## 2. `[pages:sync] Group mismatch`
- **Cause:** `manifest.group` does not match the parent directory (`entry` vs `trg`).
- **Fix:** Set `"group": "entry"` for `src/pages/entry/*` or `"group": "trg"` for `src/pages/trg/*`.

## 3. `[pages:sync] Duplicate pageId` or `Duplicate routeId`
- **Cause:** Two page packages share the same `pageId` or overlap in `routeIds`.
- **Fix:** Rename the conflicting `pageId` / `routeIds` to globally unique alphanumeric/hyphen slugs and re-run `npm run pages:sync` (alias: `npm run sync:pages`).

## 4. TypeScript Error on `pages.ui.gen.ts` Import
- **Cause:** `Page.tsx` uses only a named export (`export function MyPage`) without `export default MyPage;`.
- **Fix:** Add `export default MyPage;` at the bottom of `Page.tsx`.

## 5. `400 INVALID_APP_CONFIG` When Saving Runtime Config
- **Cause:** Patching a schema-locked key (`pageId`, `id`), an unknown key not present in `defaultConfig`, a wrong primitive type, or `profiles.apiTimeoutMs` outside `500..60000` ms.
- **Fix:** Ensure every patched key exists with the same type in `page.manifest.json -> config` and `src/App.Config.ts`.

## 6. `/manage/` Flat Config Editor Rejects Array Input
- **Cause:** Invalid JSON array syntax in the flat config table.
- **Fix:** Enter valid JSON array syntax such as `["item-1", "item-2"]` and press `Enter`. Press `Escape` to cancel.
