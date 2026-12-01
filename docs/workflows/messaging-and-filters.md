# Messaging, Search & Filters Workflow

Applies to `ChatsPage` (`facebook-messenger`) and `InstagramEntryPage` (`instagram-direct`).

---

## 1. Filtering & Searching Conversations
1. **By Filter Pill (`ChatsPage` sidebar):**
   - `All`: displays all 9 conversations.
   - `Unread`: shows only threads where `isUnread === true` (initially chats `5`, `6`, `7`, `8`, `9`).
   - `Groups`: shows only threads where `chatCategory === 'group'` (chat `5`: `عيلة 7 نجوم 🥰🥰😂`).
   - `Communities`: shows only threads where `chatCategory === 'community'` (chat `8`: `اشرف الفقي`).
2. **By Name Search (`Search Facebook` in TopNav, `Search Messenger`, or `Search Direct`):**
   - Type any substring; `filterChats()` matches `chat.name` case-insensitively and combines with the active filter pill.
3. **Empty Results Recovery:**
   - If zero chats match, the sidebar renders `"No conversations match your filter."` (or `"No Direct threads match your search."` in Instagram Direct) with a **`Reset filters`** / **`Reset search`** button that clears `searchQuery` and sets `activeFilter` back to `'All'`.

---

## 2. Opening a Thread & Auto Read Sync
1. Click any conversation item in the sidebar.
2. Client dispatches `SELECT_CHAT`, clearing `isUnread` and `hasBlueDot` locally, switching to thread view on mobile (`mobileShowThread: true`), and resetting any open in-chat search bar.
3. Client sends `PATCH /api/chats/:id/read` to update server state so unread status remains cleared across reloads (while the Express server process stays running).

---

## 3. Searching Inside the Active Conversation (`ChatsPage`)
1. Click **`Conversation information`** (`Info` icon in the chat header) or **`Search`** in `ChatInfoPanel`.
2. Type into **`Search in conversation`**: `ChatArea` filters timeline items matching `item.text` (or `"Missed audio call"` for call entries) or `item.date`.
3. Click **`Close conversation search`** (`X`) or press `Escape` to close the bar and restore the full timeline.

---

## 4. Sending Messages & Reactions
- **Text message (`1–2000` characters):**
  1. Type into **`Aa`** (`ChatsPage`) or **`Message...`** (`InstagramEntryPage`).
  2. Press `Enter` or click **`Send message`**.
  3. Client posts `POST /api/chats/:id/messages`; on HTTP `201`, appends the blue outgoing bubble (or dark Instagram bubble), updates `lastMsg` and `time: "Just now"` in the sidebar, clears the draft, and auto-scrolls the timeline to the bottom.
  4. If the API returns an error (e.g., over `2000` characters or network error), an error banner (`role="alert"`) appears above the thread with a `Dismiss` button.
- **Quick Like / Heart (when draft is empty):**
  - Click **`Send a like`** (thumbs-up in Messenger) or **`Send heart`** (heart icon in Instagram Direct) -> posts `'👍'` via `POST /api/chats/:id/messages` without overwriting any untouched state.

---

## 5. Muting Notifications & Inspecting Info Accordions (`ChatsPage` Desktop `>= 1024px`)
1. In `ChatInfoPanel` (right panel), click **`Mute`** (or **`Mute`/`Unmute`** inside the `Privacy & support` accordion).
   - Updates `isMuted` optimistically and persists via `PATCH /api/chats/:id/mute`.
2. Click **`Profile`** or any accordion header (`Chat info`, `Customize chat`, `Media, files and links`, `Privacy & support`) to expand/collapse details:
   - `Chat info`: shows category (`direct`/`group`/`community`), total item count, and mute status.
   - `Customize chat`: shows theme accent (`Classic Blue`) and a **`Workspace Tasks`** button.
   - `Media, files and links`: extracts and lists messages containing `http` in the active thread.
   - `Privacy & support`: provides **`Mute`/`Unmute`** and **`Open Support Center`**.
