# Basic Usage Guide

Common developer workflows using the existing `core/` client SDK, reducer, and `data/` selectors.

---

## 1. Calling the Read-Only Typed Client SDK (`src/core/apiClient.ts`)

Every function in `apiClient.ts` returns `Promise<ApiResult<T>>` and uses an internal `8000ms` abort timer (configurable via `setApiClientTimeoutMs`), so callers handle `res.ok` deterministically without `try/catch` (all mutating endpoints live under `/api/admin/*` and are called from `admin/src/api/adminApi.ts`):

```ts
import {
  fetchAppConfig,
  fetchChats,
  fetchChatMessages,
  setApiClientTimeoutMs,
} from '../core/apiClient';

async function loadPublicWorkspace(chatId: number) {
  const configRes = await fetchAppConfig();
  if (configRes.ok) {
    setApiClientTimeoutMs(configRes.data.config.profiles.apiTimeoutMs);
  }

  const chatsRes = await fetchChats();
  if (!chatsRes.ok) {
    console.error(`[${chatsRes.code}] ${chatsRes.error}`);
    return;
  }

  const threadRes = await fetchChatMessages(chatId);
  if (!threadRes.ok) {
    // Handles 400 INVALID_CHAT_ID, 404 CHAT_NOT_FOUND, TIMEOUT, NETWORK_ERROR
    console.warn(`[${threadRes.code}] ${threadRes.error}`);
  }
}
```

---

## 2. Managing State with `workspaceReducer`

`src/core/workspaceStore.ts` centralizes UI, chat, task, profile, and routing state:

```ts
import {
  createInitialWorkspaceState,
  workspaceReducer,
} from '../core/workspaceStore';

let state = createInitialWorkspaceState();

// Open a confirmation popup targeting windows-light
state = workspaceReducer(state, {
  type: 'OPEN_ENTRY_POPUP',
  sourceTrigger: 'manual',
});

// Continue navigates to activeView: 'support' and closes the popup
state = workspaceReducer(state, {
  type: 'CONTINUE_FROM_POPUP',
  trgPageId: 'windows-light',
});

// Pressing Escape returns from 'support' back to 'chats'
state = workspaceReducer(state, { type: 'HANDLE_ESCAPE' });
```

---

## 3. Filtering Conversations (`src/data/mockChats.ts`)

```ts
import { CHAT_LIST, filterChats, getActiveChat, getThreadItems } from '../data/mockChats';

const unread = filterChats(CHAT_LIST, '', 'Unread');
const active = getActiveChat(unread, 4); // safely returns first match or null if empty
const items = getThreadItems(active?.id, {});
```

---

## 4. Generating & Applying USA Girls Profiles

Use `POST /api/admin/chats/profiles` (`applyAdminProfiles()` in `admin/src/api/adminApi.ts`) when mutating server profiles from Admin Control Center V2, or call the pure functions in `src/data/profileGenerator.ts` directly for deterministic offline testing:

```ts
import { CHAT_LIST } from '../data/mockChats';
import {
  applyProfilesToChats,
  generateUsaGirlIdentities,
  restoreDefaultChatProfiles,
} from '../data/profileGenerator';

const identities = generateUsaGirlIdentities(CHAT_LIST.length, 42);
const updated = applyProfilesToChats(CHAT_LIST, identities, 'all');
const restored = restoreDefaultChatProfiles(updated);
```
