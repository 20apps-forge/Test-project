# Task & Workspace Control Dashboard

**Task & Workspace Control** (`src/entryPages/WorkspacePage.tsx`) serves as the single operational dashboard and configuration surface for **Messaging Workspace** (replacing any modal Settings dialog).

## How to Open
- Click the TopNav **Grid (`Menu`)** icon, OR
- Click **`Chat options`** (`...`) in the Chats sidebar, OR
- Click **`Workspace Tasks`** inside `Customize chat` (`ChatInfoPanel`) or `SupportPage`, OR
- Click **`Open Workspace`** (`Info` icon) in `InstagramEntryPage`, OR
- Click **`Workspace`** inside the `EntryPopup` footer.

---

## Dashboard Sections & Controls

### 1. Header Bar
- **Title:** `Task & Workspace Control`
- **`Back to Chats` button:** Returns `activeView` to `'chats'`.

### 2. Entry Provider & Target Support Runner Card
Controls live routing across `src/App.Config.ts`, `src/runner/`, and `src/trgCore/`:
- **Central Global Config (`src/App.Config.ts` & `/api/config`):** Default entry page (`facebook-messenger` / `instagram-direct`), default target page (`support-help` / `support-privacy` / `support-account`), popup flags (`enabled`, `continueLabel`, `showTargetSelector`, `showWorkspaceShortcut`), and `triggerTargetMap` are configured centrally in `src/App.Config.ts` (and can also be read/updated via `GET /api/config` and `PATCH /api/config`, ready for future Database storage).
- **Optional URL Query Override:** When `ROUTING_CONFIG.allowUrlOverride` is `true`, opening `/?entry=instagram-direct&trg=support-privacy&view=chats` overrides initial entry/target routing cleanly using registered unique Page IDs.
- **`Trigger Entry Popup` button:** Opens `EntryPopup` immediately using `activeTrgPageId` (or jumps directly to `<TrgPageRenderer />` if `POPUP_CONFIG.enabled` is `false`).
- **`Open Support Page` button:** Navigates straight to `<TrgPageRenderer />` (`SupportPage`, `SUPPORT_TRG_PAGE_ID = 'support-center'`) without showing the popup first.
- **`Active Entry Page (runner/entryRouting)` dropdown:** Switches `activeEntryPageId` between `Facebook Messenger (facebook-messenger)` and `Instagram Direct (instagram-direct)`.
- **`Active Target Page (trgCore/trgRouting)` dropdown:** Sets `activeTrgPageId` to `Messenger Help Center (support-help)`, `Privacy & Safety Support (support-privacy)`, or `Account & Provider Diagnostics (support-account)`.

### 3. Mockup Chat Profiles Card
Automatically randomizes all 9 chat profiles on every page load/reload (`Auto` mode + `All Chats` scope by default, with instant zero-flash local boot and live `randomuser.me` hydration) and lets you customize or reset profiles via `POST /api/chats/profiles` (no Settings modal):
- **`Profile Source Mode` dropdown (`#profile-mode-select`):**
  - `Auto (randomuser.me API + Built-in Fallback)`: Fetches live USA female names and portraits from `randomuser.me` (`3000ms` timeout) with local `globalAsset` fallback URLs; automatically falls back to the built-in 10,000-name USA Girls generator + local avatars if the API is unreachable or slow.
  - `Built-in Offline (Local Assets)`: Generates USA girl profiles 100% locally using `/src/globalAsset/entryPages/ChatsPage/photos/avatars/girl-{01..12}.jpg`.
  - `Baseline Default`: Restores the original 9 seeded baseline contacts (`CHAT_LIST`) while keeping live messages and mute states intact.
- **`Profile Scope` dropdown (`#profile-scope-select`):**
  - `Direct Chats Only (Recommended)`: Updates direct conversations while keeping Group (`عيلة 7 نجوم 🥰🥰😂`) and Community (`اشرف الفقي`) threads unchanged.
  - `All Chats (Include Groups)`: Applies generated USA girl profiles across all 9 conversations.
- **`Shuffle Profiles` button:** Generates a fresh batch of USA girl names and portraits (automatically switches from `Baseline Default` to `Auto` when clicked from default mode).
- **`Reset Default` button:** Restores `Baseline Default` profiles cleanly.
- **`Active Source` status bar:** Shows the current active data source (`Live randomuser.me API`, `Built-in Fallback (API Offline)`, `Built-in Local Assets`, or `Baseline Default`) and any offline fallback notice.

### 4. Add Task Form
Creates persistent in-memory tasks via `POST /api/workspace/tasks` (falling back to reducer `ADD_TASK` if the request fails):
- **`Add follow-up task...` input** (`aria-label="Workspace task title"`): Required non-empty title (`1–200` characters). Submitting blank shows inline alert: `"Please enter a workspace task title."`
- **`Link conversation` dropdown** (`No linked chat` or any of the 9 chats): Optionally attaches `linkedChatId` so you can jump straight to that thread later.
- **`Add Task` button:** Prepends the new task (with initial status `'pending'` and priority `'normal'`) to the task list and resets the form.

### 5. Status Filter Pills
Filter displayed tasks by status without mutating server data:
- **`All Tasks`**
- **`Pending`** (`pending`)
- **`In Progress`** (`in_progress`)
- **`Done`** (`done`)

### 6. Task List Cards
Each task card displays:
- **Status toggle icon button** (`aria-label="Toggle status for <task title>"`): Calls `PATCH /api/workspace/tasks/:id` and cycles status in order:
  - `Pending` (gray circle) -> `In Progress` (amber clock) -> `Done` (green check, strikethrough title) -> `Pending`
- **Metadata subtitle:** Shows `Status: <Pending | In Progress | Done>` and `· Linked: <Chat Name>` if `linkedChatId` matches a chat.
- **`Open Chat` button:** Shown when `linkedChat` exists; clicking it selects that conversation, marks it read, and switches straight to `'chats'`.
