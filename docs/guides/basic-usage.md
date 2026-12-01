# Basic Usage Guide

Common developer workflows using the existing `core/` client SDK, reducer, and `data/` selectors.

---

## 1. Calling the Typed Client SDK (`src/core/apiClient.ts`)

Every function in `apiClient.ts` returns `Promise<ApiResult<T>>` and uses an internal `8000ms` abort timer, so callers handle `res.ok` deterministically without `try/catch`:

```ts
import {
  fetchChats,
  sendChatMessage,
  createWorkspaceTask,
} from '../core/apiClient';

async function loadAndReply(chatId: number, replyText: string) {
  const chatsRes = await fetchChats();
  if (!chatsRes.ok) {
    console.error(`[${chatsRes.code}] ${chatsRes.error}`);
    return;
  }

  const sendRes = await sendChatMessage(chatId, replyText);
  if (!sendRes.ok) {
    // Handles 400 INVALID_MESSAGE, 404 CHAT_NOT_FOUND, TIMEOUT, NETWORK_ERROR
    console.warn(`[${sendRes.code}] ${sendRes.error}`);
    return;
  }

  await createWorkspaceTask(`Follow up chat #${chatId}`, chatId);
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

// Pressing Escape returns from 'support' or 'workspace' back to 'chats'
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

Use `applyChatProfiles()` from `apiClient.ts` when connected to the API, or call the pure functions in `src/data/profileGenerator.ts` directly for deterministic offline testing:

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
