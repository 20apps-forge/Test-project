# Baseline 18 — Production-Ready Authoritative Continuation Freeze

> **Status:** **ACTIVE AUTHORITATIVE BASELINE**  
> **Freeze Timestamp:** `2026-12-04T07:11:41+06:00`  
> **Repository:** [`ha4k/Test-project`](https://dev.vib.tools/ha4k/Test-project/src/branch/main) (Branch: `main`)  
> **Open Critical / High / Medium / Doc-Parity Bugs:** **`0` (Zero)**

---

## 1. Verified Architecture & Production Pillars

| Domain | Authoritative Source Files | Verified State |
| :--- | :--- | :--- |
| **Express + Node.js API** | [`server.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/server.ts) (L20–120), [`src/core/apiEngine.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/core/apiEngine.ts) | Security headers, `API_AUTH_TOKEN`, `REQUIRE_AUTH_FOR_READS`, `FORCE_SYNC_ON_READ` (`true` default for `postgresql`/`neon`), `CORS_ALLOWED_ORIGIN`, `RATE_LIMIT_MAX_MUTATING_PER_MIN` |
| **Cloudflare Pages Functions** | [`functions/api/[[path]].ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/functions/api/%5B%5Bpath%5D%5D.ts) (L31–120), [`functions/api/edgeDbAdapter.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/functions/api/edgeDbAdapter.ts) | D1 (`env.DB`), Neon Postgres (`env.DATABASE_URL`), KV (`env.APP_STATE_KV`), `FORCE_SYNC_ON_READ` (`true` when persistent binding exists), `REQUIRE_AUTH_FOR_READS` |
| **Multi-DB (`db0`) Persistence** | [`src/core/db/schema.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/core/db/schema.ts) (L22–78), [`src/core/db/sqlStateStore.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/core/db/sqlStateStore.ts) (L1–105+) | `app_config`, `page_configs` (`ENTRY_PAGE_IDS` group parity), `chats`, `chat_messages`, `workspace_tasks`, `profile_state` across `node:sqlite`, `pg.Pool`, D1, KV |
| **Global Config & Routing** | [`src/App.Config.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/App.Config.ts), [`src/runner/entryRouting.tsx`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/runner/entryRouting.tsx), [`src/trgCore/trgRouting.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/trgCore/trgRouting.ts), [`src/trgCore/TrgPageRenderer.tsx`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/trgCore/TrgPageRenderer.tsx) | Typed `ENTRY_PAGE_IDS`, `PROVIDER_ENTRY_PAGE_IDS`, `TRG_PAGE_IDS`, `TRG_ROUTE_IDS`, `PAGES_CONFIG`, `GLOBAL_APP_CONFIG`, URL overrides, timed auto-routing |
| **Page Packages & Codegen** | [`src/pages/{entry,trg}/*`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/pages), [`scripts/sync-pages.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/scripts/sync-pages.ts) (L15–98), [`src/core/pageManifest.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/core/pageManifest.ts) (L75–190+) | `5` live page packages (`ChatsPage`, `InstagramEntryPage`, `WorkspacePage`, `SupportPage`, `windowsLight`), `group` + `folderName` parity enforcement, array-safe config validation |
| **`/manage/` Standalone & Docs** | [`manage/AGENTS.md`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/manage/AGENTS.md), [`manage/agent-index.json`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/manage/agent-index.json), [`manage/app.js`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/manage/app.js), [`manage/docs/*`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/manage/docs), [`manage/schema/*`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/manage/schema) | `100%` parity (`config.pageId === pageId`, `onDecision` props contract, `PROVIDER_ENTRY_PAGE_IDS` / `GLOBAL_APP_CONFIG.pages`, `TRG_PAGE_IDS` / `TRG_ROUTE_IDS`, `page_configs` DB schema) |

---

## 2. Explicitly Labeled Demo-Only Controls (`DEMO-01`–`DEMO-05`)
These UI elements are intentionally labeled `(Demo)` and are **not** defects:
1. **`DEMO-01`:** Audio/Video call buttons (`ChatArea.tsx`, `InstagramEntryPage/Page.tsx`).
2. **`DEMO-02`:** Composer media attachment placeholders (`ChatComposer.tsx`, `InstagramEntryPage/Page.tsx`).
3. **`DEMO-03`:** `TopNav` center navigation tabs (`TopNav.tsx`).
4. **`DEMO-04`:** `WindowsLightPage` mockup (`src/pages/trg/windowsLight/Page.tsx`).
5. **`DEMO-05`:** `SupportPage` static help center cards (`trgRouting.ts`, `SupportPage/Page.tsx`).

---

## 3. Completed Update Tracks Leading to Baseline 18
1. `GLOBAL-APP-CONFIG-UPDATE` (`4/4` phases)
2. `USA-GIRLS-PROFILE-UPDATE` (`5/5` phases)
3. `CLOUDFLARE-PRODUCTION-UPDATE` (`4/4` phases)
4. `PAGE-CONFIG-UPDATE` (`4/4` phases)
5. `DATABASE-UPDATE` (`4/4` phases)
6. `PRODUCTION-READY-UPDATE` (`6/6` phases, `F-01`–`F-18`)
7. `JSON-PAGE-MANAGER-UPDATE` (`6/6` phases)
8. `PRODUCTION-BUGFIX-UPDATE` (`4/4` phases, `BUG-01`–`BUG-10`)
9. `POST-PHASE-04-PRODUCTION-FIXES` (`3/3` phases, `F-01`–`F-09`)
10. `FINAL-PRODUCTION-POLISH-UPDATE` (`2/2` phases, `P-01`–`P-04`)
11. `MANAGE-SCHEMA-PARITY-UPDATE` (`1/1` phase, `MS-01`–`MS-03`)
12. `MANAGE-DOCS-PARITY-UPDATE` (`1/1` phase, `MD-01`–`MD-04`)

---

## 4. Continuation Rules for Future Developers & AI Agents
1. **Never edit generated files directly:** Always run `npm run pages:sync` after modifying `src/pages/{entry,trg}/*`.
2. **Follow `manage/AGENTS.md` + `manage/agent-index.json`:** Keep `group`, `folderName`, `pageId`, `routeIds`, `config.pageId === pageId`, and `export default` strictly aligned.
3. **Verify locally before production release:**
   ```bash
   npm run pages:sync && npm run lint && npm test && npm run build
   ```
