# Baseline 43 — Post-`PRODUCTION-HARDENING-029-UPDATE` Verified Production Freeze (`2026-12-04`)

- **Baseline ID:** `Baseline 43`
- **Timestamp:** `2026-12-04T22:00:00-08:00`
- **Status:** **Active Verified Post-Update Baseline Freeze (`PRODUCTION-HARDENING-029-UPDATE` 4 / 4 Phases Complete)**
- **Supersedes:** `Baseline 42` (`notes/BASELINE/42_PRE_PRODUCTION_HARDENING_029_BASELINE_FREEZE.md`)
- **Resolved Audit Track:** [`notes/PRODUCTION-HARDENING-029-UPDATE/`](../PRODUCTION-HARDENING-029-UPDATE/README.md) (`Phase 01` → `Phase 04`, all `14` Bugs `BUG-01`..`BUG-14` + `8` Docs/Metadata items `DOC-01`..`DOC-08` resolved; `DEMO-01`..`DEMO-06` preserved)

---

## 1. Live Command Verification Snapshot at Freeze Time

Every verification check below was executed directly against the final `Baseline 43` codebase:

| Command | Exit Status | Verified Live Result |
| :--- | :---: | :--- |
| `npm run pages:sync` | `0` (PASS) | `Generated registries for 2 entry + 2 trg pages.` (`facebook-messenger`, `instagram-direct`, `support-center`, `windows-light-page`) |
| `npm test` (`tsx --test`) | `0` (PASS) | **`122 / 122` tests PASS** (`0` fail, `0` cancelled, `0` skipped, `duration_ms 5820.97` across `16` test files) |
| `npm run lint` (`lint:app` + `lint:functions` + `lint:admin`) | `0` (PASS) | `0` TypeScript errors across root `src/`, `functions/`, and `admin/` |
| `npm run build` | `0` (PASS) | Public Vite app built -> `dist/` in `786ms` (`1717` modules; `vendor-react` `404.37 kB`, `index` `130.07 kB`, zero warnings) |
| `npm run build:admin` | `0` (PASS) | Admin V2 built -> `admin/dist/` in `621ms` (`1682` modules; `vendor-react` `404.37 kB`, `index` `82.46 kB`, zero warnings) |
| `npm run cf:build` | `0` (PASS) | `vite build` (`820ms`) + `wrangler pages functions build` (`Compiled Worker successfully`) |
| `node --check manage/app.js manage/zip.js` | `0` (PASS) | Valid browser JavaScript syntax |
| `npm --prefix admin audit --omit=dev` | `0` (PASS) | `0` production dependency vulnerabilities |

---

## 2. Verified Hardening & Architecture Summary (`4 / 4` Phases Complete)

1. **Phase 01 — Core Config, Profile Hydration & Public/Popup Routing (`BUG-01`, `BUG-03`, `BUG-04`, `BUG-11`, `BUG-14`):**
   - `resolveGlobalAppConfig()` cleanly replaces `triggerTargetMap` keys; conditional non-sticky URL history sync keeps `/` reflecting Admin changes; server boot/`PATCH` & client `randomizeOnReload` honor `profiles.defaultMode` (`auto` + `builtin`) and `defaultScope`; `ChatListItem` binds `isOnline={chat.isActive}`; `WindowsLight` <-> `SupportPage` two-way nav works cleanly; `EntryPopup` updates title/subtitle dynamically per target; and `?chat=` resolves dynamically post-hydration.
2. **Phase 02 — Admin V2 Form Stability, LiveData Concurrency & UI Hardening (`BUG-02`, `BUG-07`, `BUG-08`, `BUG-10` Admin, `BUG-13` Admin):**
   - `ConfigSection` keeps stable mapping row IDs across keystrokes, non-blocking draft mapping rows, and numeric empty/invalid Save guards; `LiveDataSection` preserves unsaved `taskDrafts` across status updates with per-row busy locks and empty-submit toast validation; `admin/` is wrapped in React `ErrorBoundary`, chunk-split `<405 kB` (eliminating the `510.49 kB` Vite warning), initialized to `site.defaultChatId`, and rebranded to `messenger-clone-admin` / `Messenger Clone`.
3. **Phase 03 — Backend Security, Edge Adapters, DB Optimization & Infra (`BUG-05`, `BUG-09`, `BUG-10` Infra, `BUG-13` API/SPA):**
   - Cloudflare Pages Workers `/api/admin/*` fail closed by default (`503 ADMIN_AUTH_NOT_CONFIGURED`) until `API_AUTH_TOKEN` is configured; `readJsonBody()` streams `ReadableStream` chunks and aborts at `>100 KB`; `/api/{,admin/}health` runs `checkStorageHealthyNonBlocking()` (`3s` timeout) outside `withMutationLock()`; `pg` pool `.all()`/`.get()` use pinned `txClient`; Edge & Node Neon HTTP connectors enforce `10s` `AbortController` timeouts; D1 saves use `INSERT ... ON CONFLICT DO UPDATE` + differential pruning (`<= 90` binds); `kvStateStore` guards `_kvRev` optimistic concurrency; `GET /api/config`, `/api/chats`, `/api/chats/:id/messages`, and `/api/admin/chats/:id/messages` emit `ETag`/`304`; `App.tsx` surfaces combined dual boot errors; and Express supports optional `ENABLE_ADMIN_STATIC=true`.
4. **Phase 04 — Modular Page Decoupling, `/manage/` Parity & Docs Sync (`BUG-06`, `BUG-12`, `DOC-01`..`DOC-08`):**
   - Shared `MainLayout` extracted to `src/components/shared/MainLayout.tsx`; `App.tsx`, `entryRouting.tsx`, `TrgPageRenderer.tsx`, and `App.Config.ts` decoupled from hardcoded built-in page imports (`resolveEntryComponent`/`resolveTrgComponent` fall back cleanly to installed `PAGE_MANIFESTS`); `/manage/` supports validated `meta` editing, accurate `Core (Read-only ref)` / `read-only` file status, null-safe `loadLiveDevRuntimeStatus()` (`health.service || 'local-api'` + active page count), and `admin/{node_modules,dist}` export documentation; and all `docs/**`, `manage/docs/**`, `admin/CLOUDFLARE-DEPLOY.md`, and `project/**` documents match live code (`metadata.json` preserves `MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API` per platform `<environment_constraints>`).
5. **Preserved Read-Only Demo Surfaces (`DEMO-01`..`DEMO-06`):**
   - `TopNav` demo tabs, read-only public chats, local unread clear, static `"Customize chat"` accordion, `windowsLight` local feedback banners, and seeded `9`-chat roster remain intentionally preserved per `/AGENTS.md` Rule #1.
