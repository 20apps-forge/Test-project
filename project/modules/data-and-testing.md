# Data Layer & Automated Test Suites

## 1. Conversation Data & Selectors (`src/data/mockChats.ts`)

| Export | Type / Signature | Exact Role |
| :--- | :--- | :--- |
| `CHAT_LIST` | `ChatItem[]` (9 contacts) | Baseline conversations (`Hesham Qarawi`, `Omaran Koji`, `Wafaa Qarawi`, `Ahmed Mahmoud HAmmad` active default, `عيلة 7 نجوم 🥰🥰😂` `group`, `Hani Karawi`, `Refaat Alfar`, `اشرف الفقي` `community`, `سمير عسال`). |
| `CALL_HISTORY` | `CallHistoryItem[]` (6 items) | Baseline missed audio call records for Ahmed (`id: 4`). |
| `THREAD_ITEMS_BY_CHAT_ID` | `Record<number, ThreadItem[]>` | Per-chat timelines for chats `1–9` (shared links, missed calls, unavailable messages). |
| `ACCORDION_TITLES` | `readonly string[4]` | `'Chat info'`, `'Customize chat'`, `'Media, files and links'`, `'Privacy & support'`. |
| `filterChats(chats, query, filter)` | `ChatItem[]` | Filters `'All'`, `'Unread'`, `'Groups'` (`chatCategory === 'group'`), `'Communities'` (`chatCategory === 'community'`), and case-insensitive `.trim()` name search. |
| `getActiveChat(chats, activeChatId)` | `ChatItem \| null` | Null-safe lookup matching `activeChatId` -> `isActive` -> `chats[0]` -> `null`. |
| `getThreadItems(chatId, threadsByChatId)` | `ThreadItem[]` | Returns per-chat timeline array or `[]` when `chatId` is null/missing. |

---

## 2. Built-in USA Girls Profile Generator (`src/data/profileGenerator.ts`)

| Export | Exact Role |
| :--- | :--- |
| `USA_GIRL_FIRST_NAMES`, `USA_LAST_NAMES` | `100` unique US female first names × `100` unique US surnames (`10,000` unique full-name combinations). |
| `generateUsaGirlIdentities(count, seed, avatarPool)` | Deterministic Mulberry32 PRNG batch generator assigning unique USA girl names and local `globalAsset` avatars (`fallbackAvatar === avatar`). |
| `parseRandomUserResults(payload, avatarPool, seed)` | Strict runtime validator for `randomuser.me` API responses: enforces non-empty names and `https://` portrait URLs (rejects `http:`/`javascript:`), attaches local `fallbackAvatar`. |
| `mergeIdentitiesWithBuiltinFallback(...)` | Pads partial remote API batches with non-duplicate built-in USA girl identities. |
| `applyProfilesToChats(chats, identities, scope, baseline)` | Transforms cloned `ChatItem[]` preserving `id`, `chatCategory`, `isUnread`, `isMuted`, `isActive`; syncs `"You missed a call from <FirstName>."`; restores Group/Community rows on `'all' -> 'direct'` downgrade. |
| `restoreDefaultChatProfiles(currentChats, baseline)` | Restores baseline `CHAT_LIST` names/avatars and clears `fallbackAvatar` while preserving live user messages and mute state. |

---

## 3. Automated Test Suites (`148` Passing Tests Across `16` Files)

Run all suites together with:
```bash
npm test
```

| Test File | Tests | What It Verifies |
| :--- | :---: | :--- |
| `server.test.ts` | 27 | `/api/health` & `/api/admin/health` (`GET` & `HEAD`, non-blocking ping), `OPTIONS /api/config`, `GET /api/config` & `/api/chats` (`ETag`/`304`, `Cache-Control`, `Vary`), `/api/admin/*` CRUD + rollback + config history, `403 ADMIN_ONLY` legacy locks, `ReadableStream` >100 KB early abort, pre-auth brute-force `429`, `ENABLE_ADMIN_STATIC=true`, `Permissions-Policy`, `resolveNodePersistence()`, cold-start `defaultMode` profile initialization (`INFRA-03`), and cold-restart SQLite persistence. |
| `functions/api/cloudflareApi.test.ts` | 22 | Cloudflare Pages `createPagesApiHandler` parity (`OPTIONS`, `HEAD /api/health`, `/api/chats`), default fail-closed `/api/admin/*` (`503 ADMIN_AUTH_NOT_CONFIGURED`), `DB + APP_R2 -> DB -> DATABASE_URL -> APP_R2 -> APP_STATE_KV -> memory` precedence, `cloudflare-d1+r2` dual primary/mirror failover, `cloudflare-r2` standalone `_r2Rev` optimistic concurrency (`409 KV_REVISION_CONFLICT`), idempotent 1st-build create vs 2nd-build reuse + branch-isolated Pages PATCH & masked `secret_text` preservation (`INFRA-02`) in `scripts/cf-auto-provision.ts`, `.env` quote sanitization & local `cf:d1:init`, single-line D1 schema & `workspace_tasks` column probe (`D1-HEALTH-01..04`), differential D1 batching (`105+` rows), Neon HTTP timeout, `KvRevisionConflictError` -> HTTP `409 KV_REVISION_CONFLICT`, `migrations/0001_initial.sql` D1 schema parity, `public/_headers` + build-time `ADMIN_FRAME_ANCESTORS` CSP transform, `ETag`/`304`, edge purity (`0` `node:` imports), and corrupt/throwing DB/KV degradation. |
| `scripts/manageApp.test.ts` | 17 | Isolated `node:vm` sandbox tests for dev-only & standalone `manage/{app,zip}.js` plus schema/docs parity: manifest schema parity (`MDOC-01`–`MDOC-04`), `meta` editor + validation, read-only & pre-import `not loaded` config badges (`MNG-07`), `loadLiveDevRuntimeStatus()` real `/api/health` `api-online` vs `'standalone · cloudflare-pages'` mode (`MNG-01`), `doDeletePage()` `modifiedFiles` / `added->removed` / compat barrel cleanup (`MNG-02`), Flat Editor `null` preservation & blur in-place cell commit (`MNG-03`), `installPageEntries()` exclusions / `Page.tsx` `export default` + zero `node:*` validation / stale cleanup (`MNG-04`), `sync-pages.ts`-aligned codegen (`MNG-06`), `<button>` sidebar nav (`MNG-09`), path traversal guard, CRC-32/ZIP-bomb/ZIP32 bounds caps (`MNG-08`), and expanded ZIP exclusions (`MNG-05`). |
| `src/core/db/sqlStateStore.test.ts` | 12 | `0` `node:` imports in `sqlStateStore.ts`/`schema.ts`, `7`-table persistence (`config_history` included), cold-restart SQLite roundtrips, pinned `pg` `txClient` reads, Neon HTTP timeouts, non-blocking health probe, D1 `LIMIT 0` schema probing & single-line `db.exec()`, differential D1 pruning, corrupt JSON fallback, and broken-DB resilience. |
| `src/App.Config.test.ts` | 11 | Default `GLOBAL_APP_CONFIG` values (`autoTrgRouting`, `autoTrgRoutingDelayMs`, `apiTimeoutMs` `500..60000`, `pages`), `resolveGlobalAppConfig` (`triggerTargetMap` exact replacement & uninstalled manifest filtering), `validateAppConfigPatch` bounds/types/nested `pages` schema & rejection of removed dead keys (`PUB-02`–`PUB-03`), mixed-type per-entry `entryPopup` validation (`CFG-01`), shared `popup` UX defaults + `windows-light-page` mixed-type per-popup validation (`POP-01`, `POP-03`, `ERR-POP-01..02`), and `lockPopup` / `showIgnoreButton` / `allowEscapeClose` + `resolvePopupDismissPolicy()`. |
| `scripts/adminApp.test.ts` | 11 | Admin Control Center V2 source & runtime contracts: React `ErrorBoundary`, `sessionStorage` reload persistence & `Disconnect`/`401`/`403` cleanup (`ADMIN-V2-SESSION-PERSISTENCE-UPDATE`), Sidebar groupwise collapsible dropdowns & Mobile Drawer ARIA (`SBA-01`..`SBA-05`), exact page `folderName` resolution in `Sidebar.tsx` & `App.tsx` (`PageN-01`..`PageN-04`), `Global App Config` (`Shared Popup & Redirect Runner` incl. `lockPopup`/`showIgnoreButton`/`allowEscapeClose`) vs `Chat & Profile Defaults` separation + rebuilt `admin/dist/` (`CFG-01..02`, `POP-04`, `ERR-POP-06`), flat `--radius: 0rem` tokens, `ConfigSection` key stability/guards, `LiveDataSection` concurrency & toast validation, `npx wrangler` CLI scripts, `admin/.env.example` + `VITE_API_BASE_URL` fallback, cross-origin `CORS_ALLOWED_ORIGIN` error hint, and isolated Vite vendor chunking. |
| `src/core/workspaceStore.test.ts` | 7 | Initial state defaults (`profileConfig`), `21` reducer actions (`SELECT_CHAT` `preserveMobileView` & local unread clear, `SET_ENTRY_PAGE` + `OPEN_ENTRY_POPUP` + `CONTINUE_FROM_POPUP`, `MERGE_CHAT_THREAD`, `HANDLE_ESCAPE`), and `clampRuntimeDelayMs`. |
| `src/data/profileGenerator.test.ts` | 5 | 10,000-name pool uniqueness, deterministic seeded generation, `direct` vs `all` scope + `all -> direct` restoration, default restore preserving user edits, `randomuser.me` HTTPS parser & partial fallback merge. |
| `src/trgCore/trgRouting.test.ts` | 5 | `buildTargetRegistry`, `mergeInstalledTargetManifests`, `resolveTargetPage`, `resolveTargetByTrigger`, `resolveTrgComponent` decoupled fallback (`0` static `trgpages` imports), and uninstalled built-in route exclusion. |
| `src/runner/entryRouting.test.ts` | 7 | `resolveEntryPageId`, `getEntryPageMeta`, `resolveEntryComponent` modular removal fallback, `App.tsx` shared `MainLayout` decoupling, `buildEntryPopupConfig`, independent per-entry timed auto-popup settings (`resolveTimedEntryPopupSettings`, `CFG-01`), shared popup UX defaults + `InstagramEntryPopup` `showCloseIcon`/`closeAriaLabel` parity (`PUB-01`) + `sessionStorage` guards (`POP-01..02`, `ERR-POP-03..04`), `lockPopup`/`showIgnoreButton`/`allowEscapeClose` enforcement, and `shouldSuppressEntryAutoPopup`/`shouldScheduleAutoTargetRouting` (`AUTO-TRG-ROUTING-ENTRY-POPUP-FIX`). |
| `src/components/trgpages/windowsLight/windowsLight.test.ts` | 6 | `windowsLight` background image discovery (`bg.png` built-in vs fallback), continuous background music resolver (`audio/win.mp3` local-first vs Cloudinary fallback + full-volume looping `<audio>` & zero mute UI), `trgPopup` & `noticeModel` registry resolution, `GLOBAL_ASSET_REGISTRY` favicon/logo/popup icon wiring, removal of back/cross-page routing buttons in `trgpages`, fixed bottom-right `FloatingCardNoticeModel` positioning, and per-popup controls + shared `resolvePopupDismissPolicy` (`showCloseIcon`, `showIgnoreButton`, `allowEscapeClose`). |
| `src/components/pageConfig.test.ts` | 4 | Zero-import/zero-JSX pure-JSON compliance, roundtrip parity, 1:1 default string parity (incl. `InstagramEntryPage` `closeAriaLabel` & removal of unused `backToEntryLabel`/`backLabel`, `PUB-01`–`PUB-03`), per-entry `entryPopup` & `windowsLight` mixed-type manifest validation & fallback parity (`CFG-01`, `POP-03`), `notificationsLabel` accuracy, and safe `resolve*PageConfig()` fallback across all per-page `page.config.ts` modules. |
| `src/core/pageManifest.test.ts` | 4 | Strict `validatePageManifest()` rules, `resolveConfigFromShape()`, and `validateConfigPatchAgainstShape()` including array prototype-key & element-type rejection. |
| `src/data/mockChats.test.ts` | 4 | 9 seeded chats, `filterChats` across all 4 chips + search, null-safe `getActiveChat([])`, per-chat `getThreadItems`. |
| `src/core/apiClient.test.ts` | 3 | Read-only typed HTTP client timeout guards (`apiTimeoutMs`), HTTP `status` propagation, and `extractSafeHttpUrl()` parsing. |
| `src/globalAsset/globalAsset.test.ts` | 3 | `GLOBAL_ASSET_REGISTRY` bundles (including `windowsLight` `bg.png`, `logo.png`, `icon.svg`, popup SVG icons, and `audio/win.mp3` verified on disk), `getPageAssets`, `getPageAssetMediaPath`, on-disk media folders, and `12/12` unique JPEG SHA-256 local girl avatars. |
