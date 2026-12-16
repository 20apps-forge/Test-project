# `005` — Actual Implementation Status Tracker (`Baseline 61`)

> **Rule:** Records strictly what is live-verified working right now vs. what remains pending across Phases `01`–`05` vs. intentional static/demo behavior.

---

## 1. Currently Working Features (Live Verified at `Baseline 61`)

- **Public Multi-Page Registry & SPA (`src/`):** `2` Entry pages (`ChatsPage`, `InstagramEntryPage`) + `2` Target pages (`SupportPage`, `windowsLight`), URL query routing, timed EntryPopups + `autoTrgRouting`, global `resolvePopupDismissPolicy` lock controls, USA Girls Profile Generator (`randomuser.me` + offline deterministic fallback), chat search & filters, `windowsLight` DemoDesk + background `win.mp3` audio unlock.
- **Full-Stack Web Standard API (`src/core/apiEngine.ts`, `server.ts`, `functions/api/[[path]].ts`):** Shared `/api/*` & `/api/admin/*` endpoints working on Express (`node:sqlite` / `pg` / `neon` / `memory`) and Cloudflare Pages Functions (`cloudflare-d1+r2` / `cloudflare-d1` / `neon-postgres` / `cloudflare-r2` / `cloudflare-kv` / `memory`); fail-closed `503 ADMIN_AUTH_NOT_CONFIGURED` active.
- **Standalone Admin Control Center V2 (`admin/`):** Groupwise collapsible sidebar (`ChatsPage`, `InstagramEntryPage`, `SupportPage`, `windowsLight`), separated `Global App Config` & `Chat & Profile Defaults`, `LiveDataSection` CRUD, `HistorySection` rollback, `JsonInspectorSection`, `LivePreviewPane`, `sessionStorage` persistence across reloads.
- **In-Browser Page Manager (`manage/`):** Folder/ZIP project import, manifest validation, hardened page package install (`shouldExcludePath` filter, `Page.tsx` `export default` + zero `node:*` validation, stale prefix cleanup `MNG-04`), safe page delete (`MNG-02`), Flat Config Editor (`MNG-03`), live runtime badge resolution (`MNG-01`), `sync-pages.ts`-aligned codegen preview (`MNG-06`), accurate pre-import `not loaded` config table (`MNG-07`), expanded clean ZIP export exclusions (`MNG-05`) with ZIP32 bounds guard (`MNG-08`), and keyboard-accessible `<button>` sidebar nav (`MNG-09`).

---

## 2. Bugfixes / Updates Status (`21 / 21` Resolved; `0` Pending — All `5` Phases Complete)

- **Phase 01 (`MNG-01`, `MNG-02`, `MNG-03`) — Completed (`2026-12-16`):**
  - `/manage/` live `/api/health` badge resolves `api-online` cleanly when `storageMode` is omitted (`MNG-01`).
  - `doDeletePage()` clears stale `modifiedFiles`, skips pushing session-added pages to `removed`, and cleans compat barrels (`MNG-02`).
  - Flat Config Editor treats `null` as locked `type: 'null'` (`.badge-null`) and updates `#detail-val-${idx}` in-place on `blur` (`MNG-03`).
- **Phase 02 (`MNG-04`–`MNG-09`) — Completed (`2026-12-16`):**
  - `installPageEntries()` enforces `shouldExcludePath()`, `Page.tsx` `export default` & zero `node:*` checks, and stale `targetPrefix` cleanup (`MNG-04`).
  - Clean ZIP export excludes `{manage,admin}/.wrangler/`, nested `*/node_modules/`, `.aistudio/`, `public/assets/aistudio/`, and `*.sqlite`/`*.db*` (`MNG-05`).
  - `regenerateCodegenFiles()` aligns banner and `PAGE_MANIFESTS`-first ordering with `scripts/sync-pages.ts` (`MNG-06`).
  - `renderConfigFilesTable()` displays `not loaded` pre-import (`MNG-07`), `writeZip()` checks ZIP32 bounds (`MNG-08`), and sidebar `.nav-item` uses accessible `<button type="button">` (`MNG-09`).
- **Phase 03 (`MDOC-01`–`MDOC-04`) — Completed (`2026-12-16`):**
  - `manage/schema/trg-page.props.schema.md` & `manage/docs/03-CREATE-TRG-PAGE-GUIDE.md` aligned with `TrgPageRenderer.tsx` (`popupConfig`, removed deleted `secondaryTargetLabel`/`onSelectSecondaryTarget`/`onDecision`) (`MDOC-01`).
  - `manage/schema/entry-page.props.schema.md` & `manage/docs/02-CREATE-ENTRY-PAGE-GUIDE.md` cleanly split `EntryPageComponentProps` (`pageConfig`) vs wrapper `EntryPageRendererProps` (`MDOC-02`).
  - `manage/MANIFEST.md` updated to `wrangler.template.toml` (`MDOC-03`) and `manage/schema/{page.manifest,zip-package}.schema.json` `$id` URLs updated to `https://messenger-clone.local/manage/schema/...` (`MDOC-04`).
- **Phase 04 (`PUB-01`–`PUB-03`) — Completed (`2026-12-16`):**
  - Added `showCloseIcon` (`X` button) & `closeAriaLabel` (`'Close notice'`) parity to `InstagramEntryPopup`, `InstagramEntryPage/page.config.tsx`, `page.manifest.json`, and `Page.tsx` (`PUB-01`).
  - Removed orphaned dead keys `SupportPage.header.backToEntryLabel` (`PUB-02`) and `windowsLight.bottomBarNotice.backLabel` (`PUB-03`) and synced `src/generated/pages.manifest.gen.ts` + tests.
- **Phase 05 (`INFRA-01`–`INFRA-05`) — Completed (`2026-12-16`):**
  - Clean-checkout `npm test` auto-builds `admin/dist` in `"pretest"` whenever `admin/dist/assets` is missing (`INFRA-01`).
  - `scripts/cf-auto-provision.ts` isolates `production` vs `preview` Cloudflare Pages `PATCH`es via `resolvePagesTargetEnvironments()` and preserves masked Dashboard `secret_text` vars (`INFRA-02`).
  - `src/core/apiEngine.ts` cold-start profile initialization runs cleanly when `defaultMode !== 'default'` and `!randomizeOnReload` without requiring `options.initialAppConfig`, while preserving existing persisted `profileConfig` (`INFRA-03`).
  - Synced `admin/CLOUDFLARE-DEPLOY.md` (`sessionStorage`), `CLOUDFLARE-DEPLOY.md` (`CF_R2_BUCKET_NAME=messenger-clone-r2`, `CF_AUTO_PROVISION_STRICT=false`, `148` tests), `docs/`, and simplified `admin/index.html:10` to `<body class="antialiased">` + rebuilt `admin/dist/` (`INFRA-04`, `INFRA-05`).

---

## 3. Intentional Static / Read-Only Surfaces (Not Bugs)
- TopNav tabs (`Video`, `Friends`, `Marketplace`, `Gaming`), read-only chat threads (no message composer/WebRTC calls), static right panel accordions, and `windowsLight` `"DemoDesk — Lorem Ipsum"` popups remain unchanged by design.
