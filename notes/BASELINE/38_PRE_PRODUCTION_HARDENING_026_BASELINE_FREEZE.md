# Baseline 38 — Pre-`PRODUCTION-HARDENING-026-UPDATE` Freeze (`2026-12-04`)

- **Baseline ID:** `Baseline 38`
- **Timestamp:** `2026-12-04`
- **Status:** **Active Pre-Update Baseline Freeze** (matched 1:1 against [`notes/026-POST-HARDENING-025-FULL-PROJECT-FORENSIC-AUDIT-REPORT.md`](../026-POST-HARDENING-025-FULL-PROJECT-FORENSIC-AUDIT-REPORT.md))
- **Supersedes:** `Baseline 37` (`notes/BASELINE/37_PRE_PRODUCTION_HARDENING_025_BASELINE_FREEZE.md`) — captures the verified completed state of `PRODUCTION-HARDENING-025-UPDATE` (`Phase 01–04`, `4/4` complete)
- **Upcoming Update Track:** [`notes/PRODUCTION-HARDENING-026-UPDATE/`](../PRODUCTION-HARDENING-026-UPDATE/README.md) (`Phase 01`–`Phase 04`, `AUDIT26-01`–`AUDIT26-16`, `DOC26-01`–`DOC26-08`)

---

## 1. Live Command Verification Snapshot at Freeze Time

Every verification gate below was executed live prior to freezing `Baseline 38`:

| Command | Exit Status | Verified Live Result |
| :--- | :---: | :--- |
| `npm run pages:sync` | `0` (PASS) | `Generated registries for 2 entry + 2 trg pages.` (`facebook-messenger`, `instagram-direct`, `support-center`, `windows-light-page`) |
| `npm run lint` (`lint:app` + `lint:functions` + `lint:admin`) | `0` (PASS) | `0` TypeScript errors across root `src/`, `functions/`, and `admin/` |
| `npm test` | `0` (PASS) | **`107 / 107` tests PASS** (`0` fail, `0` skipped, `duration_ms: 5990.15`) |
| `npm run build` | `0` (PASS) | `1720` modules (`679ms`) -> `dist/` |
| `npm run build:admin` | `0` (PASS) | `1671` modules (`512ms`) -> `admin/dist/` |
| `npm run cf:build` | `0` (PASS) | `1720` modules (`695ms`) + Wrangler Worker compiled cleanly (`0` `node:`/`react` imports) |
| `npm audit --omit=dev` (root) | `0` (PASS) | `found 0 vulnerabilities` |
| `npm --prefix admin audit --omit=dev` | **`1` (FAIL)** | **`ENOLOCK`** — `admin/package-lock.json` is missing (`AUDIT26-06`) |

---

## 2. Locked Inventory Matched Against Report `026`

| Area | Frozen State at `Baseline 38` | Matched Audit IDs |
| :--- | :--- | :--- |
| **Edge Security & Fail-Closed Persistence** | `functions/api/[[path]].ts:106-130` gates `requireAdminAuth` on `env.NODE_ENV === 'production'` (never auto-set on Cloudflare Pages -> fails OPEN if `API_AUTH_TOKEN` unset); `functions/api/[[path]].ts:193-223` swallows Neon init exceptions and silently falls through to KV/memory; `apiEngine.ts:141-147, 366` + `.env.example:19` + `wrangler.toml:20` permit/recommend `CORS_ALLOWED_ORIGIN=*` alongside `API_AUTH_TOKEN`. | `AUDIT26-01`, `AUDIT26-03`, `AUDIT26-04` |
| **SQL Persistence & Data Integrity** | `sqlStateStore.ts:311-336` omits `snapshot.messagesByChatId` when `chat_messages` is empty, resurrecting seeded `THREAD_ITEMS_BY_CHAT_ID` on reload; `sqlStateStore.ts:149-154` runs unconditional `ALTER TABLE workspace_tasks ADD COLUMN details TEXT` on every cold start. | `AUDIT26-02`, `AUDIT26-14` |
| **Backend API Locking & Validation** | `GET /api/admin/health` (`apiEngine.ts:661`) runs `persistence.ping()` outside `withMutationLock`; `DELETE /api/admin/chats/:id/messages/:messageId` (`943-958`) leaves stale `chat.time`; `POST /api/admin/{chats/profiles, chats/:id/messages, tasks}` (`985-1015, 1165-1177, 1276-1332`) omit `'__nonObjectPayload'` & unknown-key guards. | `AUDIT26-10`, `AUDIT26-11`, `AUDIT26-12` |
| **Public App & Config Reactivity** | `site.appName` (`src/App.Config.ts:92, 162`) is persisted in DB/Admin V2 but never applied to `document.title` in `src/App.tsx`; `ChatsPage` (`src/pages/entry/ChatsPage/Page.tsx:76-86`) mutates `<link rel="icon">` without cleanup; `SupportPage` live topic copy (`src/trgCore/trgRouting.ts:47, 59, 76, 88, 111, 117`) still claims deleted composer/mute/ticket/Workspace features. | `AUDIT26-05`, `AUDIT26-16`, `DOC26-01` |
| **Admin V2 Forms, State & Preview** | `ConfigSection.tsx:183` (`basePath.length < 2`) dumps all per-page nested config sections into raw `<textarea>` JSON blobs and does not block Save on invalid JSON; `fetchConfigHistory` (`admin/src/api.ts:160-174`) wipes history to `[]` on error; `handleRefresh` discards `dirty` edits silently; `LiveDataSection` lacks `ConfirmBar`/busy locks on Delete and leaves stale `taskDrafts`; `LivePreviewPane` has no cross-origin `X-Frame-Options` hint; `admin/package-lock.json` is missing. | `AUDIT26-06`, `AUDIT26-07`, `AUDIT26-08`, `AUDIT26-09` |
| **`/manage/`, Dev Middleware & Dead Assets** | `manage/app.js:2-9` fails to exclude `admin/node_modules/` and `admin/dist/`; `vite.config.ts:57-63` maps only 5 MIME types; deleted `WorkspacePage` remains in `src/globalAsset/index.ts:7, 58-65` + empty folders; unmounted `SupportTrgPopup` (`162` lines); stale `workspace-control` filter (`ConfigSection.tsx:15`) & empty `PROTECTED_CORE_PAGE_IDS` (`manage/app.js:105`). | `AUDIT26-13`, `AUDIT26-15`, `AUDIT26-16` |
| **Developer & `/manage/` Docs Parity** | 7 outdated doc files (`docs/api/types.md`, `docs/guides/{configuration,README,index,advanced-usage}.md`, `docs/architecture/{overview,internal-systems,execution-flow}.md`, `docs/help/troubleshooting.md`, `manage/docs/{01-PAGES-ARCHITECTURE,05-AI-AGENT-WORKFLOW-AND-CHECKLIST}.md`) still reference deleted `WorkspacePage`, public `PATCH /api/config`, `POST /api/chats/profiles`, `GET /api/workspace/tasks`, and outdated types/error codes. | `DOC26-02`–`DOC26-08` |

---

## 3. Freeze Contract

No source code file may be modified outside the explicit **Scope Lock** of an approved phase inside `notes/PRODUCTION-HARDENING-026-UPDATE/`. Every phase must preserve all existing working features, UI design, layouts, and API contracts while resolving only its locked finding IDs, and must pass the full verification gate (`npm run pages:sync && npm run lint && npm test && npm run build && npm run build:admin && npm run cf:build`).
