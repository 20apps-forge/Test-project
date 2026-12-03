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

## 3. Automated Test Suites (`58` Passing Tests Across `13` Files)

Run all suites together with:
```bash
npm test
```

| Test File | Tests | What It Verifies |
| :--- | :---: | :--- |
| `server.test.ts` | 11 | `/api/health` (`GET` & `HEAD`, `storageMode`), `OPTIONS /api/config`, `GET`/`PATCH /api/config` (`pages` persistence & `400` validation), `/api/chats`, `/api/chats/:id/{messages,read,mute}`, `/api/workspace/tasks`, `POST /api/chats/profiles`, `resolveNodePersistence()`, and cold-restart SQLite persistence. |
| `functions/api/cloudflareApi.test.ts` | 7 | Cloudflare Pages `createPagesApiHandler` parity (`OPTIONS`, `HEAD /api/health`, `storageMode`, `/api/chats`), cross-isolate mocked D1 SQL & `APP_STATE_KV` state persistence (`pages`), `DB -> DATABASE_URL -> APP_STATE_KV -> memory` precedence, edge purity (`0` `node:` imports), and corrupt/throwing DB/KV degradation. |
| `src/core/db/sqlStateStore.test.ts` | 3 | `0` `node:` imports in `sqlStateStore.ts`/`schema.ts`, cold-restart SQLite persistence (`pages`, chats, messages, tasks), schema-free future `page_configs` rows, corrupt JSON fallback, and broken-DB resilience. |
| `src/core/workspaceStore.test.ts` | 8 | Initial state defaults (including `profileConfig`), task add/validation/cycle, message append/mute/accordions/reset filters, `Escape` priority, `SET_ENTRY_PAGE` + `OPEN_ENTRY_POPUP` + `CONTINUE_FROM_POPUP`, `SET_PROFILE_CONFIG`, `clampRuntimeDelayMs`, and `formatRuntimeDisplay` (`sqlite`, `postgresql`, `cloudflare-d1`, `cloudflare-kv`, `memory`, offline). |
| `src/App.Config.test.ts` | 6 | Default `GLOBAL_APP_CONFIG` values (`autoTrgRouting`, `autoTrgRoutingDelayMs`, `pages` linked to all 5 `page.config.tsx` modules), `resolveGlobalAppConfig` (including per-page merge/fallback), `validateAppConfigPatch` bounds/types/nested `pages` schema, and runtime routing behavior. |
| `src/components/pageConfig.test.ts` | 3 | Existence, zero-import/zero-JSX/zero-DOM pure-JSON compliance, JSON roundtrip parity, 1:1 default string parity, and safe `resolve*PageConfig()` fallback across all 5 `page.config.tsx` files. |
| `src/data/mockChats.test.ts` | 4 | 9 seeded chats, `filterChats` across all 4 chips + search, null-safe `getActiveChat([])`, per-chat `getThreadItems`. |
| `src/data/profileGenerator.test.ts` | 5 | 10,000-name pool uniqueness, seeded generation, `direct` vs `all` scope + `all->direct` restoration, default restore preserving user edits, `randomuser.me` HTTPS parser & partial fallback merge. |
| `src/components/trgpages/windowsLight/windowsLight.test.ts` | 3 | `windowsLight` background image discovery, `trgPopup` registry resolution, and `noticeModel` rendering config. |
| `src/components/trgpages/SupportPage/trgPopup.test.ts` | 1 | `SUPPORT_TRG_POPUPS` multi-popup registry & `resolveSupportTrgPopup()` fallback. |
| `src/runner/entryRouting.test.ts` | 2 | `resolveEntryPageId`, `getEntryPageMeta`, and `buildEntryPopupConfig`. |
| `src/trgCore/trgRouting.test.ts` | 2 | `resolveTargetPage` fallback and `resolveTargetByTrigger` mappings (`manual -> windowsLight`). |
| `src/globalAsset/globalAsset.test.ts` | 3 | `GLOBAL_ASSET_REGISTRY` bundles, `getPageAssets`, `getPageAssetMediaPath`, on-disk media folders, and `12/12` unique JPEG SHA-256 local girl avatars. |
