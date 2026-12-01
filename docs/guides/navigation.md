# Navigation

All navigation inside **Messaging Workspace** happens client-side via `workspaceReducer` (`src/core/workspaceStore.ts`) without full page reloads, backed by Express `/api/*` calls where state changes.

---

## 1. Switching Between Primary Views (`AppView`)
There are three top-level views: `'chats'`, `'workspace'`, and `'support'`.

| From | Action / Button | Destination View |
| :--- | :--- | :--- |
| Any view | TopNav Grid button (`Menu` / `Back to Messenger chats`) | Toggles between `'workspace'` and `'chats'` |
| `ChatsPage` | `Chat options` (`...` button in sidebar) or `Workspace Tasks` (inside `Customize chat` accordion) | `'workspace'` |
| `InstagramEntryPage` | `Open Workspace` (`Info` icon in thread header) | `'workspace'` |
| `WorkspacePage` | `Back to Chats` button or clicking `Open Chat` on a linked task | `'chats'` |
| `WorkspacePage` | `Open Support Page` button | `'support'` |
| `EntryPopup` | `Workspace` shortcut button | `'workspace'` |
| `EntryPopup` | `Continue` button | `'support'` |
| `SupportPage` | `Back to Entry` button | `'chats'` |
| `SupportPage` | `Workspace Tasks` or `View in Workspace` button | `'workspace'` |
| Any view | Any TopNav center tab (`Home`, `Video`, `Friends`, `Marketplace`, `Gaming`) | `'chats'` (updates `activeTopTab`) |

---

## 2. Switching Entry Providers (`facebook-messenger` <-> `instagram-direct`)
1. Open **Task & Workspace Control** (`WorkspacePage`).
2. Change **Active Entry Page (runner/entryRouting)** between:
   - `Facebook Messenger (facebook-messenger)`
   - `Instagram Direct (instagram-direct)`
3. Selecting an option updates `activeEntryPageId` immediately while keeping you inside Workspace so you can adjust target settings too.
4. Click **Back to Chats** (or press `Escape`) to render the selected provider view.

---

## 3. Opening `EntryPopup` & Target Support Routing (`trgCore`)
Each trigger source maps to a specific default `trgpages/` variant via `resolveTargetByTrigger()` (`src/trgCore/trgRouting.ts`):
- **TopNav `Account profile` avatar** (`sourceTrigger: 'account-help'`) -> preselects **`support-account`** (*Account & Provider Diagnostics*).
- **ChatInfoPanel `Privacy & support` -> `Open Support Center`** (`sourceTrigger: 'privacy-support'`) -> preselects **`support-privacy`** (*Privacy & Safety Support*).
- **Instagram `Support` / `Support Center`** (`sourceTrigger: 'instagram-support'`) -> preselects **`ACTIVE_TRG_PAGE_ID`** (`support-help`, *Messenger Help Center*).
- **Workspace `Trigger Entry Popup`** (`sourceTrigger: 'manual'`) -> preselects whichever `activeTrgPageId` is currently chosen in Workspace.

---

## 4. Mobile Responsive Navigation (`< 768px` / below `md`)
On mobile screens, the sidebar and active thread cannot display side by side:
- Initially, `mobileShowThread` is `false`, so the conversation list (`ChatSidebar` or `Direct Messages` aside) fills the screen and the thread pane is hidden (`hidden md:flex`).
- Tapping any conversation dispatches `SELECT_CHAT`, setting `mobileShowThread: true` and revealing the thread header & messages (`flex`) while hiding the sidebar (`hidden md:flex`).
- Tapping the top-left **`Back to chats`** arrow button returns to the conversation list (`SET_MOBILE_THREAD`, `show: false`).
- On `ChatsPage`, the right-hand `ChatInfoPanel` is hidden below `1024px` (`hidden lg:flex`).

---

## 5. `Escape` Key Priority (`HANDLE_ESCAPE`)
Pressing `Escape` anywhere in the window executes the highest-priority dismissal in order (`src/core/workspaceStore.ts` + `src/core/keyboard.ts`):
1. If `EntryPopup` is open -> closes `EntryPopup`.
2. Else if in-chat search (`isInChatSearchOpen`) is open -> closes in-chat search and clears `inChatSearchQuery`.
3. Else if conversation list `searchQuery` is non-empty -> clears `searchQuery`.
4. Else if `activeView` is `'workspace'` or `'support'` -> returns to `'chats'`.
