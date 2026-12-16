# `001` — Forensic Audit Lock & Per-Phase Scope Lock (`Baseline 61`)

> **Authoritative Anchor:** [`../BASELINE/61_CURRENT_FORENSIC_CONTINUATION_BASELINE_FREEZE.md`](../BASELINE/61_CURRENT_FORENSIC_CONTINUATION_BASELINE_FREEZE.md)
> **Matched Forensic Audit:** [`../034-MANAGE-AND-FULL-PROJECT-FORENSIC-AUDIT-REPORT.md`](../034-MANAGE-AND-FULL-PROJECT-FORENSIC-AUDIT-REPORT.md)

---

## 1. Audited Bug Matrix Matched to `Baseline 61` (`21` Verified Findings)

| Bug ID | Severity | Source Location (Verified) | Root Problem Summary | Assigned Phase |
| :--- | :---: | :--- | :--- | :---: |
| `MNG-01` | High | `manage/app.js:906-923`, `scripts/manageApp.test.ts:880-904`, `src/core/apiEngine.ts:1766-1773` | `/api/health` strips `storageMode`, causing `/manage/` runtime badge & logs to misreport `storage=memory` (`manageApp.test.ts` masks it with mock). | **Phase 01** |
| `MNG-02` | High | `manage/app.js:677-699` | `doDeletePage()` leaves deleted paths in `modifiedFiles`, pushes newly-added-then-deleted pages to `removed`, and skips compat barrel warning/cleanup. | **Phase 01** |
| `MNG-03` | High | `manage/app.js:438-460, 514, 534-563, 606-617`, `manage/styles.css:85-87` | `flattenConfig()` treats `null` as `'object'` (`badge-object` missing, coerces to `"null"` string); `editFlatRow()` `blur` rebuilds `#pageDetailBody` DOM dropping next `Edit` click. | **Phase 01** |
| `MNG-04` | Medium | `manage/app.js:766-862` | `installPageEntries()` skips `shouldExcludePath()`, `Page.tsx` `export default` / `node:*` validation, and stale target prefix cleanup. | **Phase 02** |
| `MNG-05` | Medium | `manage/app.js:2-11, 36-56` vs `vite.config.ts:251-255` | ZIP export excludes miss `manage/.wrangler/`, `admin/.wrangler/`, nested `*/node_modules/`, `public/assets/aistudio/`, `.aistudio/`, and `*.sqlite`/`*.db*` outside `data/`. | **Phase 02** |
| `MNG-06` | Medium | `manage/app.js:298-314` vs `scripts/sync-pages.ts:111-176` | Codegen header banner and export declaration order (`PAGE_MANIFESTS` 3rd vs 1st) drift from `sync-pages.ts`. | **Phase 02** |
| `MNG-07` | Low | `manage/app.js:415-436` | `renderConfigFilesTable()` renders green `synced` badges before any project import and omits key config/migration files. | **Phase 02** |
| `MNG-08` | Low | `manage/zip.js:196-253` | `writeZip()` lacks 65,535-entry & 4 GiB ZIP32 overflow bounds checks. | **Phase 02** |
| `MNG-09` | Low | `manage/index.html:31-37`, `manage/styles.css` | Sidebar `.nav-item` uses non-focusable `<div>` instead of accessible `<button>`. | **Phase 02** |
| `MDOC-01` | Medium | `manage/schema/trg-page.props.schema.md:13-25` vs `src/trgCore/TrgPageRenderer.tsx:78-86` | Lists removed `secondaryTargetLabel`, `onSelectSecondaryTarget`, `onDecision` (`L49`) while omitting `popupConfig`. | **Phase 03** |
| `MDOC-02` | Medium | `manage/schema/entry-page.props.schema.md:13-40` vs `src/runner/entryRouting.tsx:173-198` | Documents `EntryPageRendererProps` (`activeEntryPageId`, `pagesConfig`) instead of actual resolved `pageConfig` passed to `PageComponent`. | **Phase 03** |
| `MDOC-03` | Low | `manage/MANIFEST.md:13` | Lists nonexistent `wrangler.toml` instead of `wrangler.template.toml`. | **Phase 03** |
| `MDOC-04` | Low | `manage/schema/page.manifest.schema.json:3`, `zip-package.schema.json:3` | Hardcoded stale external `$id` domain URLs. | **Phase 03** |
| `PUB-01` | Medium | `src/components/entryPages/InstagramEntryPage/{entryPopup.tsx,page.config.tsx}`, `src/pages/entry/InstagramEntryPage/{Page.tsx,page.manifest.json}` | `InstagramEntryPopup` lacks `showCloseIcon` prop, `X` close icon button, and `closeAriaLabel` parity with `ChatsEntryPopup`. | **Phase 04** |
| `PUB-02` | Low | `SupportPage/{page.manifest.json:23,page.config.tsx:11,33,Page.tsx}` | `header.backToEntryLabel` editable in Admin/Manage despite `SupportPage` rendering zero back button. | **Phase 04** |
| `PUB-03` | Low | `windowsLight/{page.manifest.json:65,page.config.tsx:45,110}`, `NoticeModels.tsx:100-129` | `bottomBarNotice.backLabel` editable in Admin/Manage despite `BottomBarNoticeModel` having zero buttons. | **Phase 04** |
| `INFRA-01` | High | `package.json:27` vs `scripts/adminApp.test.ts:483, 532, 578` | Clean-checkout `npm test` fails (`3/143`) with `ENOENT: admin/dist/assets` when `build:admin` has not run yet. | **Phase 05** |
| `INFRA-02` | High | `scripts/cf-auto-provision.ts:737-858` | Cross-environment `PATCH` (`production` + `preview`) can drop masked `secret_text` keys absent from current build `env` or overwrite across environments. | **Phase 05** |
| `INFRA-03` | Medium | `src/core/apiEngine.ts:575-577, 819-834` | `hasAppliedInitialConfiguredProfiles` starts `true` whenever `options.initialAppConfig?.profiles?.defaultMode` is undefined (all server cold starts). | **Phase 05** |
| `INFRA-04` | Low | `admin/CLOUDFLARE-DEPLOY.md:39` vs `admin/src/api.ts:14, 109-128` | Docs claim token is `"stored in memory only"`, whereas `api.ts` persists `{ apiBaseUrl, authToken }` in `sessionStorage` (`admin-v2-session`). | **Phase 05** |
| `INFRA-05` | Low | `CLOUDFLARE-DEPLOY.md:61`, `.env.example`, `admin/index.html:10` | `CLOUDFLARE-DEPLOY.md:61` shows `messenger-storage` instead of `messenger-clone-r2` (and omits `CF_AUTO_PROVISION_STRICT`); `admin/index.html:10` pre-mount Tailwind body classes diverge from `[data-theme]` CSS tokens. | **Phase 05** |

---

## 2. Exact Per-Phase Scope Locks (Allowed vs. Strictly Forbidden)

- **Phase 01 Scope Lock (`MNG-01`, `MNG-02`, `MNG-03`):**
  - **Allowed:** `manage/app.js`, `manage/styles.css`, `scripts/manageApp.test.ts`, plus `notes/` / `project/` / `MEMORY.md` sync.
  - **Forbidden:** Any edits to `src/`, `admin/`, `functions/`, `server.ts`, `manage/zip.js`, `manage/schema/`, `scripts/cf-auto-provision.ts`, or `package.json`.
- **Phase 02 Scope Lock (`MNG-04`–`MNG-09`):**
  - **Allowed:** `manage/app.js`, `manage/zip.js`, `manage/index.html`, `manage/styles.css`, `scripts/manageApp.test.ts`, plus docs sync.
  - **Forbidden:** `src/`, `admin/`, `functions/`, `server.ts`, `manage/schema/`, `scripts/sync-pages.ts` (keep `sync-pages.ts` as ground truth; match `manage/app.js` to it).
- **Phase 03 Scope Lock (`MDOC-01`–`MDOC-04`):**
  - **Allowed:** `manage/schema/trg-page.props.schema.md`, `manage/schema/entry-page.props.schema.md`, `manage/schema/page.manifest.schema.json`, `manage/schema/zip-package.schema.json`, `manage/MANIFEST.md`, `manage/docs/*` (if referencing props), `scripts/manageApp.test.ts` (only if asserting updated schema details).
  - **Forbidden:** Any runtime code changes in `manage/*.js`, `src/`, `admin/`, `functions/`, `server.ts`.
- **Phase 04 Scope Lock (`PUB-01`–`PUB-03`):**
  - **Allowed:** `src/components/entryPages/InstagramEntryPage/{entryPopup.tsx,page.config.tsx}`, `src/pages/entry/InstagramEntryPage/{Page.tsx,page.manifest.json}`, `src/components/trgpages/SupportPage/page.config.tsx`, `src/pages/trg/SupportPage/page.manifest.json`, `src/components/trgpages/windowsLight/page.config.tsx`, `src/pages/trg/windowsLight/page.manifest.json`, `src/generated/pages.manifest.gen.ts` (via `npm run pages:sync`), `src/components/pageConfig.test.ts`, `src/runner/entryRouting.test.ts`, plus docs sync.
  - **Forbidden:** `manage/`, `admin/`, `functions/`, `server.ts`, `src/App.Config.ts`, `src/core/apiEngine.ts`, `ChatsPage/`, visual layout redesigns.
- **Phase 05 Scope Lock (`INFRA-01`–`INFRA-05`):**
  - **Allowed:** `package.json` (`pretest` or `scripts/adminApp.test.ts` build-aware guard — only one clean mechanism), `scripts/adminApp.test.ts`, `scripts/cf-auto-provision.ts`, `functions/api/cloudflareApi.test.ts`, `src/core/apiEngine.ts`, `server.test.ts`, `admin/CLOUDFLARE-DEPLOY.md`, `CLOUDFLARE-DEPLOY.md`, `.env.example`, `admin/index.html`, `admin/dist/` (rebuild), plus docs sync.
  - **Forbidden:** `manage/`, public UI components in `src/pages/` or `src/components/`, Admin V2 layout/UI behavior.
