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

## 2. Automated Test Suites (19 Passing Tests)

Run all suites together with:
```bash
npx --yes tsx --test src/data/mockChats.test.ts src/core/workspaceStore.test.ts src/trgCore/trgRouting.test.ts src/runner/entryRouting.test.ts src/globalAsset/globalAsset.test.ts server.test.ts
```

| Test File | Tests | What It Verifies |
| :--- | :---: | :--- |
| `server.test.ts` | 4 | `/api/health`, `/api/chats`, invalid IDs/blank body/`/api` 404 JSON errors, workspace task POST/PATCH, chat message POST & read/mute PATCH. |
| `src/core/workspaceStore.test.ts` | 5 | Initial state defaults, task add/validation/cycle, message append/mute/accordions/reset filters, `Escape` priority, `SET_ENTRY_PAGE` + `OPEN_ENTRY_POPUP` + `CONTINUE_FROM_POPUP`. |
| `src/data/mockChats.test.ts` | 4 | 9 seeded chats, `filterChats` across all 4 chips + search, null-safe `getActiveChat([])`, per-chat `getThreadItems`. |
| `src/runner/entryRouting.test.ts` | 2 | `resolveEntryPageId`, `getEntryPageMeta`, and `buildEntryPopupConfig`. |
| `src/trgCore/trgRouting.test.ts` | 2 | `resolveTargetPage` fallback and `resolveTargetByTrigger` mappings. |
| `src/globalAsset/globalAsset.test.ts` | 2 | `GLOBAL_ASSET_REGISTRY` bundles, `getPageAssets`, `getPageAssetMediaPath`, and on-disk media folders. |
