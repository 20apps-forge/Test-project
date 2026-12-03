# 06 — Cloudflare Production & Dual-Runtime Verified Forensic Baseline Freeze (Active Authoritative Continuation Snapshot)

**Freeze Timestamp:** `2026-12-03T07:36:00-08:00`  
**Baseline Role:** **Active Authoritative Continuation Baseline** (supersedes `05_CLOUDFLARE_DEV_DOCS_BASELINE_FREEZE.md`, `04_*`, `03_*`, `02_*`, `01_*`, and `00_*`)  
**Project Name:** `Messenger Clone` (`/metadata.json`, `/index.html`)  
**Runtime Stack:** React `19.0.1`, TypeScript `7.0.2`, Vite `8.4.0`, Tailwind CSS `4.3.5`, Express `4.22.3`, Wrangler `4.170.0`, Node `v22.23.5`, npm `10.9.9`, Bun `1.4.5`  
**VCS Status:** No `.git/` directory initialized; authoritative governance & forensic tracking lives in `/notes/`, `/project/`, and `/docs/`.  
**Verified Pre-Freeze Health Gate (Live Execution Before Freeze):**
- `npm run lint`: **Passed (`0` errors)** (`tsc --noEmit` + `tsc -p functions/tsconfig.json --noEmit`)
- `npm test`: **44 / 44 Passed** across `11` test files (`3,245.05 ms`)
- `npm run cf:build`: **Passed** (`vite build` `698 ms` -> `22` clean files in `dist/`, `0` leaked `.ts`/`.tsx`/`.gitkeep`/`aistudio`; `wrangler pages functions build` -> `.wrangler/functions-dist/index.js` `66,412 B`, **`0` `node:` imports**)
- **Package & Security Check:** `npm ci --dry-run` OK, `bun install --frozen-lockfile --dry-run` OK (`11.00 ms`), `bun audit` (`0` vulnerabilities across `291` packages)
- **Live Dual-Runtime HTTP Probes:** Both `NODE_ENV=production` Express (`GET /` `200`, `HEAD /api/health` `200`, `OPTIONS /api/config` `204`, `/api/health` `express-node`/`memory`, `/api/config`, `/api/chats` `9`) and `wrangler pages dev dist` (`GET /` `200`, `HEAD /api/health` `200`, `OPTIONS /api/config` `204`, `/api/health` `cloudflare-pages-functions`/`memory`, `/api/config`, `/api/chats` `9`) passed.
- **Disk File Count Snapshot (`exclude node_modules, dist, .wrangler, .aistudio`):** `261` total files (`2,992,372 B`): `src/` `112`, `docs/` `48`, `notes/` `40` (pre-freeze-06), `project/` `15`, `(root)` `17`, `public/` `12`, `functions/` `4`, `.playwright-cli/` `13` (`248` core files excluding `.playwright-cli/`).
- **Cross-Page Component Import Violations:** `0`
- **Docs Folder Governance (`README.md` + `MANIFEST.md` in every directory inside `notes/`, `project/`, `docs/`):** `17 / 17` passing (`0` missing).

---

## 1. Verified Delta Since Baseline `05` (`2026-12-03T06:31` -> `2026-12-03T07:36`)

All 4 phases of `notes/CLOUDFLARE-PRODUCTION-UPDATE/` (`Phase 01–04`) completed with zero regressions:

| Phase | Milestone Completed | Verified Files Touched | Verified Runtime / Artifact State |
| :-: | :--- | :--- | :--- |
| **Phase 01** | Core API Engine + Cloudflare KV Adapter + `OPTIONS`/`HEAD` | `/src/core/apiEngine.ts`, `/functions/api/kvStateStore.ts`, `/functions/api/[[path]].ts`, `/functions/api/cloudflareApi.test.ts`, `/server.test.ts` | Optional `APP_STATE_KV` persistence with corrupt/outage fallbacks, cast-free `ApiIncomingRequest`, `OPTIONS /api/*` `204`, `HEAD /api/health` `200`, `storageMode` telemetry |
| **Phase 02** | Dual CI Lockfile Parity & `wrangler.toml` KV Guide | `/package-lock.json` (`192` pkgs, `54,888 B`), `/wrangler.toml` | Both `npm ci --dry-run` and `bun install --frozen-lockfile --dry-run` pass; `wrangler.toml` includes commented `[[kv_namespaces]]` template |
| **Phase 03** | `WorkspacePage` Runtime Health & `App.Config` Control Card | `/src/core/apiClient.ts`, `/src/App.tsx`, `/src/entryPages/WorkspacePage.tsx`, `/src/core/workspaceStore.test.ts` | Inline non-modal **Runtime & App.Config Control** card (`Express Node.js` / `Cloudflare Pages Functions` + storage badges, `autoTrgRouting` & popup config save via `PATCH /api/config`, `+2` unit tests -> `44/44`) |
| **Phase 04** | Governance Sync & Dual Production Sign-Off | `/README.md`, `/AGENTS.md`, `/project/**`, `/notes/**` | Full docs/ledger parity verified (`17/17` directories), live `NODE_ENV=production` Express + `wrangler pages dev dist` verified |

---

## 2. Exact Frozen Architecture & Active File Inventory

### A. Entry & Target Pages (`src/entryPages/` & `src/trgpages/`) + Component Roots (`src/components/`)
1. **Chats Entry (`facebook-messenger`):**
   - Page orchestrator: `src/entryPages/ChatsPage.tsx` (`CHATS_ENTRY_PAGE_ID = 'facebook-messenger'`)
   - Page components: `src/components/entryPages/ChatsPage/{layout,sections,ui}/`, `entryPopup.tsx` (`ChatsEntryPopup`), `index.ts`
2. **Instagram Direct Entry (`instagram-direct`):**
   - Page orchestrator: `src/entryPages/InstagramEntryPage.tsx` (`INSTAGRAM_ENTRY_PAGE_ID = 'instagram-direct'`)
   - Page components: `src/components/entryPages/InstagramEntryPage/ui/`, `entryPopup.tsx` (`InstagramEntryPopup`), `index.ts`
3. **Workspace Control Entry (`workspace-control`):**
   - Page orchestrator: `src/entryPages/WorkspacePage.tsx` (`WORKSPACE_ENTRY_PAGE_ID = 'workspace-control'`)
   - Page components: `src/components/entryPages/WorkspacePage/ui/`, `entryPopup.tsx` (`WorkspaceEntryPopup`), `index.ts`
4. **Support Center Target (`support-center`):**
   - Page orchestrator: `src/trgpages/SupportPage.tsx` (`SUPPORT_TRG_PAGE_ID = 'support-center'`)
   - Page components: `src/components/trgpages/SupportPage/ui/`, `trgPopup.tsx` (`SupportTrgPopup`), `trgPopup.test.ts`, `index.ts`
5. **Windows Light Target (`windows-light-page`, route `'windows-light'`):**
   - Page orchestrator: `src/trgpages/windowsLight.tsx` (`WINDOWS_LIGHT_TRG_PAGE_ID = 'windows-light-page'`)
   - Page components: `src/components/trgpages/windowsLight/{backgroundResolver.ts,trgPopup.tsx,sections/NoticeModels.tsx,windowsLight.test.ts,index.ts}`

### B. Root Config, Routing, API Engine & TypeScript Boundaries
- `src/App.Config.ts` (`550` lines): `APP_CONFIG_SCHEMA_VERSION = 1`, `ALLOWED_TOP_LEVEL_KEYS = ['site', 'routing', 'popup', 'profiles']`. Currently has **no `pages` namespace** for per-page `page.config.tsx` files.
- `src/core/apiEngine.ts` (`634` lines): Imports `src/App.Config.ts` (`GLOBAL_APP_CONFIG`, `resolveGlobalAppConfig`, `validateAppConfigPatch`); consumed by both `server.ts` and `functions/api/[[path]].ts`.
- `tsconfig.json` vs `functions/tsconfig.json`:
  - `tsconfig.json` enables `"jsx": "react-jsx"` and `"allowImportingTsExtensions": true`.
  - `functions/tsconfig.json` uses `"lib": ["ES2022"]`, `"types": ["@cloudflare/workers-types"]`, and currently omits `"jsx"` and `"allowImportingTsExtensions"`.
- `src/App.tsx` (`690` lines), `src/runner/entryRouting.tsx` (`161` lines), `src/runner/entryPopup.tsx` (`209` lines), `src/trgCore/TrgPageRenderer.tsx` (`54` lines), `src/trgCore/trgRouting.ts` (`176` lines).

---

## 3. Baseline-Matched Scope Input for `notes/PAGE-CONFIG-UPDATE/`

Inside this frozen state, every page's UI/popup/notice strings are currently hardcoded inside component files rather than centralized in per-page `page.config.tsx` files linked to `src/App.Config.ts`:
1. None of the 5 component page folders contain `page.config.tsx` (`PC-01`).
2. `ChatsPage`, `InstagramEntryPage`, and `WorkspacePage` hardcode popup titles, messages, button labels, placeholders, and section headings (`PC-02`).
3. `SupportPage` (`SUPPORT_TRG_POPUPS`, form/overview copy) and `windowsLight` (`TopBannerTrgPopup`, `MainDialogTrgPopup`, `FloatingCardNoticeModel`, `BottomBarNoticeModel`, `allowFeedback`/`denyFeedback`, `reopenLabel`) hardcode target popup & notice copy (`PC-03`).
4. `src/App.Config.ts` rejects any `"pages"` key inside `validateAppConfigPatch()` (`PC-04`).
5. `functions/tsconfig.json` compiles `apiEngine.ts` -> `App.Config.ts`; any `page.config.tsx` imported into `App.Config.ts` must remain 100% pure JSON-serializable TypeScript (zero JSX/React/DOM) and compile cleanly under `lint:functions` (`PC-05`).
6. `App.tsx`, `EntryPageRenderer`, and `TrgPageRenderer` do not yet pass per-page `appConfig.pages[...]` props downward (`PC-06`).
