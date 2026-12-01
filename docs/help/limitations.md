# Current Limitations

This document records verified architectural boundaries and visual-only UI controls in the current version so operators know exactly what is live versus mocked.

## 1. Storage & Persistence
- **In-Memory Backend Only:** `server.ts` does not connect to a database (no SQL, Firestore, or disk persistence). Changes made via `/api/*` survive browser reloads while the Node/Express server remains up, and reset when the server restarts.
- **No Authentication or Multi-User Sync:** There is no login flow, OAuth session, or WebSocket broadcast across separate browser clients.

## 2. Visual-Only / Placeholder UI Controls
The following controls render accurately for UI completeness and accessibility, **without live backend handlers**:
- **TopNav (`TopNav.tsx`):**
  - Center tabs (`Video`, `Friends`, `Marketplace`, `Gaming`) return `activeView` to `'chats'` and highlight the tab underline, without switching to separate video/friends/marketplace/gaming feeds.
  - Bell button (`Notifications, 13 unread`) displays the static `13` badge with no dropdown panel.
- **Messenger `ChatSidebar` (`ChatSidebar.tsx`):**
  - `New message` (edit/pencil button) has no compose modal or contact picker attached.
- **Messenger `ChatArea` & `ChatComposer` (`ChatArea.tsx`, `ChatComposer.tsx`):**
  - `Start a voice call` and `Start a video call` buttons have no WebRTC/call action.
  - `More options` hover button on incoming timeline items has no context menu.
  - Composer media buttons (`Open more actions`, `Attach a photo or video`, `Choose a sticker`, `Choose a GIF`, `Choose an emoji`) do not open pickers or upload files.
- **Instagram Direct (`InstagramEntryPage.tsx`):**
  - `Voice call` and `Video call` icons in the header and the left `Camera` icon in the composer are visual elements only.

## 3. Responsive Panel Visibility
- **Right `ChatInfoPanel` (`ChatsPage`):** Hidden below `1024px` (`hidden lg:flex`).
- **TopNav `Search Facebook` input:** Hidden below `768px` (`hidden md:block`); mobile users search inside `ChatSidebar` (`Search Messenger`) or `InstagramEntryPage` (`Search Direct`).
- **TopNav `Account profile` avatar button:** Hidden below `640px` (`hidden sm:block`).
