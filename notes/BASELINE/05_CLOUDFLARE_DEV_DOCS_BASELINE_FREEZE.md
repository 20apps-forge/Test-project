# 05 — Cloudflare-Ready & Developer-Docs Verified Forensic Baseline Freeze (Active Authoritative Continuation Snapshot)

**Freeze Timestamp:** `2026-12-03T06:31:00-08:00`  
**Baseline Role:** **Active Authoritative Continuation Baseline** (supersedes `04_FULL_FORENSIC_BASELINE_FREEZE.md`, `03_*`, `02_*`, `01_*`, and `00_*`)  
**Project Name:** `Messenger Clone` (`/metadata.json`, `/index.html`)  
**Runtime Stack:** React `19.0.1` (`dependencies`), TypeScript `7.0.2`, Vite `8.3.0` (`vite v8.4.0` installed), Tailwind CSS `4.3.3`, Express `4.21.2`, Wrangler `4.170.0`, Node `v22.23.5`, npm `10.9.9`  
**VCS Status:** No `.git/` directory initialized; source-verified engineering & audit governance lives in `/notes/`, `/project/`, and `/docs/`.  
**Verified Health Gate (Live Execution Before Freeze):**
- `npm run lint`: **Passed (`0` errors)** (`tsc --noEmit` + `tsc -p functions/tsconfig.json --noEmit`)
- `npm test`: **41 / 41 Passed** across `11` test files (`3,551.53 ms`)
- `npm run cf:build`: **Passed** (`vite build` `668 ms` -> `22` files in `dist/`, largest chunk `vendor-react` `404.37 kB`; `wrangler pages functions build` -> `.wrangler/functions-dist/index.js` `61,623 B`, **`0` `node:` imports**)
- **Trackable Non-Ignored Files (`exclude node_modules, dist, .wrangler, .aistudio`):** `237` files (`src/`: `112`, `docs/`: `48`, `notes/`: `31` pre-freeze-05, `project/`: `15`, `(root)`: `16`, `public/`: `12`, `functions/`: `3`)
- **Cross-Page Component Import Violations:** `0`
- **Docs Folder Governance (`README.md` + `MANIFEST.md` in every subfolder of `notes/`, `project/`, `docs/`):** `100%` passing

---

## 1. Verified Delta Since Baseline `04` (`2026-12-01T11:50` -> `2026-12-03`)

| # | Completed Milestone | Exact Verified Files Added / Modified | Verified Live Behavior |
| :-: | :--- | :--- | :--- |
| **1** | **Shared Web Standard API Engine & Express Adapter Parity** | `/src/core/apiEngine.ts` (`502` lines), `/server.ts` (`133` lines), `/server.test.ts` (`8` tests) | Extracted all `/api/*` handlers into runtime-agnostic Web Standard `createApiEngine()` (`11` route-methods, `100kb` payload limit, `3000ms` upstream timeout); `/server.ts` preserves `0.0.0.0:3000` dev/prod behavior with `runtimeLabel: 'express-node'`. |
| **2** | **Cloudflare Pages & Functions Base Setup** | `/functions/api/[[path]].ts` (`29` lines), `/functions/tsconfig.json`, `/functions/api/cloudflareApi.test.ts` (`3` tests), `/wrangler.toml`, `/public/_routes.json`, `/public/_headers`, `/.nvmrc`, `/.node-version`, `/.env.example`, `/.gitignore` | Catch-all Pages Function `onRequest` compiles cleanly (`61,623 B`, `0` `node:` imports); `_routes.json` scopes Workers strictly to `/api/*`; `_headers` applies `nosniff`, `Referrer-Policy`, immutable `/assets/*`, `86400s` `/src/globalAsset/*`, `no-store` `/api/*`. |
| **3** | **Package, Vite Asset & Lockfile Hygiene** | `/package.json`, `/bun.lock`, `/vite.config.ts`, `/tsconfig.json` | Added `cf:build`, `cf:dev`, `cf:deploy`, `lint:app`, `lint:functions`, `engines.node >= 22.12.0`, `ws >= 8.23.0` override; removed `@google/genai`, `motion`, `autoprefixer`, `esbuild`; Vite `copy-unbundled-src-assets` copies `src/globalAsset/` media while pruning `.ts/.tsx/.md/.gitkeep` and omitting `dist/assets/aistudio/`. |
| **4** | **Developer Documentation Suite (`docs/`) & Pre-Update Audit `008`** | `/docs/**` (`48` files across `8` dirs), `/notes/006-CLOUDFLARE-PAGES-SETUP.md`, `/notes/007-DEVELOPER-DOCS-AUDIT.md`, `/notes/008-CLOUDFLARE-FORENSIC-AUDIT-AND-UPDATE-PLAN.md` | Replaced legacy user docs with full Developer Documentation Suite (`0` broken relative links) and created source-verified Cloudflare hardening plan. |

---

## 2. Exact Frozen Inventory of Active Features, Routes & Modules

### A. Entry & Target Pages (`src/entryPages/` & `src/trgpages/`)
1. `src/entryPages/ChatsPage.tsx` (`CHATS_ENTRY_PAGE_ID = 'facebook-messenger'`): 3-column Messenger workspace + dynamic `logo.webp` favicon + auto-timed `ChatsEntryPopup` (`2500ms`, backdrop click locked, `Accept` -> `activeTrgPageId`).
2. `src/entryPages/InstagramEntryPage.tsx` (`INSTAGRAM_ENTRY_PAGE_ID = 'instagram-direct'`): 2-column Direct inbox + thread view + Support triggers.
3. `src/entryPages/WorkspacePage.tsx` (`WORKSPACE_ENTRY_PAGE_ID = 'workspace-control'`): Non-modal Task & Workspace Control managing entry/target selectors, Mockup Chat Profiles (`auto`/`builtin`/`default`), and follow-up tasks.
4. `src/trgpages/SupportPage.tsx` (`SUPPORT_TRG_PAGE_ID = 'support-center'`): Multi-topic Support Center (`support-help`, `support-privacy`, `support-account`) + ticket submission to `/api/workspace/tasks`.
5. `src/trgpages/windowsLight.tsx` (`WINDOWS_LIGHT_TRG_PAGE_ID = 'windows-light-page'`, route `'windows-light'`): `DemoDesk` light mockup target with `/bg.<ext>` local override + remote fallback (`object-cover object-top md:object-fill`), 2 compact `trgPopups`, and 2 compact `noticeModels`.

### B. Routing, Config, State & API Contracts
- `src/App.Config.ts` (`550` lines): `APP_CONFIG_SCHEMA_VERSION = 1`, `ROUTING_CONFIG` (`defaultView: 'chats'`, `activeEntryPageId: 'facebook-messenger'`, `activeTrgPageId: 'windows-light'`, `autoTrgRouting: false`, `autoTrgRoutingDelayMs: 5000`), `POPUP_CONFIG` (`enabled: true`, `autoShowOnEntry: true`, `autoShowDelayMs: 2500`), `PROFILE_CONFIG_DEFAULTS` (`defaultMode: 'auto'`, `defaultScope: 'all'`, `randomizeOnReload: true`, `apiTimeoutMs: 3000`).
- `src/core/workspaceStore.ts` (`341` lines): `28` reducer actions + `resolveEscapeAction()` priority (`entryPopup` -> `inChatSearch` -> `searchQuery` -> `'chats'`).
- `src/core/apiEngine.ts` (`502` lines) & `src/core/apiClient.ts` (`145` lines): `11` HTTP/Worker endpoint handlers (`GET /api/health`, `GET/PATCH /api/config`, `GET /api/chats`, `POST /api/chats/profiles`, `GET/POST /api/chats/:id/messages`, `PATCH /api/chats/:id/read`, `PATCH /api/chats/:id/mute`, `GET/POST /api/workspace/tasks`, `PATCH /api/workspace/tasks/:id`).
- `src/App.tsx` (`630` lines): Boot hydration (`/api/chats`, `/api/workspace/tasks`, `/api/config`), URL overrides (`?entry=&trg=&view=`), reload profile shuffle, one-shot `autoTrgRouting`, `<TopNav />` isolated strictly to `ChatsPage`.

---

## 3. Baseline-Matched Open Gaps & Mismatches (Matched with `CLOUDFLARE-PRODUCTION-UPDATE/001`)

The following verified gaps exist cleanly inside this frozen snapshot and form the exact input to `notes/CLOUDFLARE-PRODUCTION-UPDATE/`:
1. **Worker Memory Volatility (`functions/api/[[path]].ts:6-20`, `wrangler.toml:1-4`, `src/core/apiEngine.ts:163-190`):** No optional Cloudflare KV persistence binding (`CloudflarePagesEnv` empty index signature).
2. **Missing `package-lock.json` Alongside `bun.lock` (`bun.lock` present, `package-lock.json` missing vs `package.json:17,21` `npm run ...` scripts):** Cloudflare Pages `npm ci` builds fail without `package-lock.json`.
3. **Unwired SDK & Missing Runtime/`App.Config` Card in `WorkspacePage.tsx` (`apiClient.ts:71,100`, `App.tsx:158-162,500-505`, `WorkspacePage.tsx:130-202`):** `updateAppConfig()` has `0` callers; `GET /api/health` is never fetched; Workspace switches don't persist via `/api/config`.
4. **Missing `OPTIONS` / `HEAD /api/health` & `storageMode` Telemetry in `apiEngine.ts:192-206` + `as unknown as Request` Cast in `functions/api/[[path]].ts:19`.**
5. **Unwired / Legacy-Styled Helper Popups (`InstagramEntryPopup`, `WorkspaceEntryPopup`, `SupportTrgPopup`) — Non-blocking.**
6. **Out-of-Sync `README.md`, `AGENTS.md`, `notes/README.md`, and `project/*` Documentation (referencing `19`/`29` tests instead of `41`, omitting `functions/`, `apiEngine.ts`, `windowsLight`, `App.Config.ts`, and listing deleted `docs/workflows/`, `docs/settings/`).**
