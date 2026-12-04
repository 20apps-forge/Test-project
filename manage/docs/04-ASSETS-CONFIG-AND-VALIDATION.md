# `04` — Assets, Config Validation & Common Pitfalls

## 1. Assets Rules
- Place shared page media in `src/globalAsset/{entryPages,trgpages}/<FolderName>/{photos,videos,audio}/` or package-local `assets/`.
- Declare asset keys in `page.manifest.json` under `assets.photos`, `assets.videos`, and `assets.audio` as string-to-string maps (`{ "logo": "/src/globalAsset/..." }`).
- Never store binary blobs inside `page.manifest.json`.

## 2. Config Validation Rules (`src/core/pageManifest.ts`)
- `resolveConfigFromShape(defaultConfig, override)` merges overrides using `defaultConfig` types as the authoritative schema.
- `validateConfigPatchAgainstShape()` **rejects**:
  - Unknown keys not present in `defaultConfig`
  - Forbidden keys (`__proto__`, `constructor`, `prototype`)
  - Schema-locked keys (`pageId`, `id`)
  - Type mismatches (`string` empty, `number` non-finite, `boolean` non-boolean)

## 3. `/manage/` ZIP Import & Export Rules
- Every ZIP package imported into `/manage/` must contain `page.manifest.json` + `Page.tsx` (conforming to [`zip-package.schema.json`](../schema/zip-package.schema.json)).
- Arrays in `manifest.config` are edited as valid JSON arrays (`["a", "b"]`) in the flat config modal.

## 4. Common Pitfalls Checklist (Avoid These Bugs)
1. **Missing `export default`** in `Page.tsx` -> breaks `src/generated/pages.ui.gen.ts` compilation.
2. **Duplicate `pageId`, `routeIds`, or `(group, folderName)`** -> `npm run pages:sync` and `/manage/` reject the collision.
3. **Editing `src/generated/*.gen.ts` by hand** -> overwritten on next `npm run pages:sync`.
4. **Mismatched `group` or `folderName` vs directory** (`"group": "trg"` inside `src/pages/entry/`) -> `npm run pages:sync` throws a parity mismatch error.
5. **Forgetting `npm run pages:sync`** (alias: `npm run sync:pages`) after adding/renaming a page -> new page does not appear in app or `/manage/`.
