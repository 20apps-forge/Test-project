# 005 — Actual Implementation Status Tracker (`Baseline 06 -> Page Config Plan`)

Tracks **all verified working features across `Baseline 06` and completed `Phase 01–04` `page.config.tsx` updates (`4 / 4` Done)**.

---

## A. Currently Verified Working Features (`Baseline 06`)

| Feature / Subsystem | Verified Live Behavior | Code Proof |
| :--- | :--- | :--- |
| Entry Pages (`ChatsPage`, `InstagramEntryPage`, `WorkspacePage`) | 3-column Messenger workspace (`TopNav` isolated to `ChatsPage`), Instagram Direct inbox/thread, non-modal Task & Workspace Control | `src/entryPages/*.tsx`, `src/runner/entryRouting.tsx` |
| Target Pages (`SupportPage`, `windowsLight`) | Support Center (`support-help`, `support-privacy`, `support-account`) + ticket API logging; `DemoDesk` `windowsLight` fixed full-viewport BG + 2 `trgPopups` + 2 `noticeModels` | `src/trgpages/*.tsx`, `src/trgCore/*` |
| Popups (`ChatsEntryPopup`, `EntryPopup`) | Timed `ChatsEntryPopup` (`2500ms`, backdrop click locked, `Accept` -> `activeTrgPageId`) + multi-trigger `EntryPopup` dialog | `src/components/entryPages/ChatsPage/entryPopup.tsx`, `src/runner/entryPopup.tsx` |
| Global Config & Runtime Telemetry (`/api/config`, `/api/health`) | Schema v1 (`site`, `routing`, `popup`, `profiles`), URL overrides, one-shot `autoTrgRouting`, inline **Runtime & App.Config Control** card in `WorkspacePage` | `src/App.Config.ts`, `src/core/apiClient.ts`, `src/entryPages/WorkspacePage.tsx` |
| Dual Backend Parity (Express + Cloudflare Pages Functions + KV) | Shared `apiEngine.ts`, Express `server.ts`, `functions/api/[[path]].ts` + `kvStateStore.ts` (`APP_STATE_KV` or `'memory'`), `OPTIONS`/`HEAD /api/health` | `src/core/apiEngine.ts`, `server.ts`, `functions/api/*` |
| Hybrid USA Girls Profile Engine & `globalAsset/` Media | Instant boot + `randomuser.me` (`3000ms` timeout + built-in fallback), `12` avatars, `logo.webp`, `/bg.<ext>` override | `src/data/profileGenerator.ts`, `src/globalAsset/index.ts` |
| Build, Lint, Tests & Governance Docs (`Phase 04`) | `50/50` tests (`12` files), `0`-error dual `tsc`, `npm run cf:build` clean (`685ms`, `22` `dist/`, Worker `88,869 B` with `0` `node:`/`react`), `npm ci` + `bun` frozen dry-runs OK, `bun audit` `0` vuln, `18/18` governed doc dirs (`README.md` + `MANIFEST.md`) synced | `README.md`, `AGENTS.md`, `docs/`, `project/`, `notes/` |
| Per-Page `page.config.tsx` Files & Exports (`Phase 01`) | All 5 pure JSON-serializable `page.config.tsx` configs (`ChatsPage`, `InstagramEntryPage`, `WorkspacePage`, `SupportPage`, `windowsLight`), safe `resolve*PageConfig()` helpers, 5 `index.ts` re-exports, and `3` automated parity/zero-JSX tests | `src/components/{entryPages,trgpages}/*/page.config.tsx`, `src/components/pageConfig.test.ts` |
| Root `App.Config.ts` `pages` Link, Validator & Edge KV Parity (`Phase 02`) | `GLOBAL_APP_CONFIG.pages` linked to all 5 page configs, `resolveGlobalAppConfig()` per-page cascade, strict `validateAppConfigPatch()` `pages` validation, `"jsx": "react-jsx"` Worker `tsc` parity, and Express + KV `PATCH /api/config` persistence verified | `src/App.Config.ts`, `functions/tsconfig.json`, `src/App.Config.test.ts`, `server.test.ts`, `functions/api/cloudflareApi.test.ts` |
| Non-Breaking Optional Prop UI Wiring (`Phase 03`) | `App.tsx` passes `appConfig.pages` -> `EntryPageRenderer`, `TrgPageRenderer`, `TopNav`, `WorkspacePage` -> all 5 pages, popups & `NoticeModels` with 1:1 `page.config.tsx` fallbacks; verified live `PATCH /api/config` overrides on Express & Cloudflare Worker (`0` console errors, `overflowX: 0`) | `src/App.tsx`, `src/runner/entryRouting.tsx`, `src/trgCore/TrgPageRenderer.tsx`, `src/entryPages/*.tsx`, `src/trgpages/*.tsx`, `src/components/{entryPages,trgpages}/*` |

---

## B. Planned Updates Still Remaining (`PAGE-CONFIG-UPDATE` — `4 / 4` Complete)

*None — All 4 phases of `PAGE-CONFIG-UPDATE` are complete and verified.*
