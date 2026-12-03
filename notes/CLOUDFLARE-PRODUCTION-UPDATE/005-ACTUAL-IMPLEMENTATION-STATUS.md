# 005 — Actual Implementation Status Tracker (Baseline 05 -> Phase 04 Complete)

Tracks **all verified working capabilities** after completing Phases `01–04`.

---

## A. Currently Verified Working Features (`Baseline 05 + Phase 01–04 Completed`)

| Feature / Subsystem | Verified Live Behavior | Code Proof |
| :--- | :--- | :--- |
| Web Standard API Engine (`createApiEngine`) | All `/api/*` endpoints + `OPTIONS /api/*` (`204`) + `HEAD /api/health` (`200`) + `storageMode` + optional persistence hooks (`syncFromPersistence`/`persistState`) | `src/core/apiEngine.ts`, `npm test` (`44/44`) |
| **Cross-Isolate Cloudflare KV Persistence** *(Added Phase 01)* | When `env.APP_STATE_KV` is bound, `createPagesApiHandler()` shares & persists `/api/config`, chats, messages, tasks, and profile batches across Worker isolates with safe corrupt/outage fallback (`storageMode: 'cloudflare-kv'`, unbound `'memory'`) | `functions/api/kvStateStore.ts`, `functions/api/[[path]].ts`, `functions/api/cloudflareApi.test.ts` |
| **Dual CI Lockfile Parity & `wrangler.toml` KV Guide** *(Added Phase 02)* | Both `package-lock.json` (`54,888 B`, `lockfileVersion: 3`) and `bun.lock` pass `--dry-run` frozen installs; `wrangler.toml` preserves Pages build output `dist` and includes commented optional `APP_STATE_KV` binding guide | `package-lock.json`, `bun.lock`, `wrangler.toml`, `npm ci --dry-run` |
| **Workspace Runtime Telemetry & Persistent `App.Config` Card** *(Added Phase 03)* | `WorkspacePage` displays live `/api/health` (`Express Node.js` / `Cloudflare Pages Functions` + storage mode) and persists `autoTrgRouting`, `autoTrgRoutingDelayMs`, `popup.*`, and selected entry/target defaults via `PATCH /api/config` without any modal | `src/core/apiClient.ts`, `src/App.tsx`, `src/entryPages/WorkspacePage.tsx` |
| **Governance & Docs Parity + Dual Production Sign-Off** *(Completed Phase 04)* | `README.md`, `AGENTS.md`, `project/**`, `notes/**` synced (`17/17` governed directories verified); `npm run cf:build` (`698ms`, `22` dist files, `66,412 B` Worker, `0` `node:` imports) and live `NODE_ENV=production` Express + `wrangler pages dev dist` probes passed | `README.md`, `AGENTS.md`, `project/**`, `notes/**` |
| Dual Server Adapters (Express Node + Cloudflare Functions) | Local `server.ts` (`0.0.0.0:3000`, `runtime: 'express-node'`) and `functions/api/[[path]].ts` (compiled Worker `66,412 B`, `0` `node:` imports, `runtime: 'cloudflare-pages-functions'`) | `server.ts`, `functions/api/[[path]].ts` |
| Entry & Target Pages (`ChatsPage`, `InstagramEntryPage`, `WorkspacePage`, `SupportPage`, `windowsLight`) | All entry/target UI, popups, notice models, and `TopNav` isolation unchanged & working | `src/entryPages/*.tsx`, `src/trgpages/*.tsx` |
| Global Config & Hybrid USA Girls Profile Engine | Schema v1, `?entry=&trg=&view=`, `ChatsEntryPopup`, one-shot `autoTrgRouting`, `10,000` names + `12` local portraits + `randomuser.me` fallback | `src/App.Config.ts`, `src/data/profileGenerator.ts` |
| Cloudflare Static Config & Developer Docs (`docs/`) | `wrangler.toml`, `public/_routes.json`, `public/_headers`, `.nvmrc`/`.node-version` (`22`), Vite `dist/` clean filter, `48` `docs/` files | `npm run cf:build` (`698ms`, `22` dist files) |

---

## B. Remaining Updates (`0 / 4 Remaining — Track Complete`)

- *None. All 4 phases of `CLOUDFLARE-PRODUCTION-UPDATE` (`Phase 01` through `Phase 04`) are complete and verified for both Cloudflare Pages & Functions and Express Node.js production deployment.*
