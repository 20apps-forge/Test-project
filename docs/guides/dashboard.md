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
Controls live routing across `src/runner/` and `src/trgCore/`:
- **`Trigger Entry Popup` button:** Opens `EntryPopup` immediately using `activeTrgPageId`.
- **`Open Support Page` button:** Navigates straight to `SupportPage` (`activeView: 'support'`) without showing the popup first.
- **`Active Entry Page (runner/entryRouting)` dropdown:** Switches `activeEntryPageId` between `Facebook Messenger (facebook-messenger)` and `Instagram Direct (instagram-direct)`.
- **`Active Target Page (trgCore/trgRouting)` dropdown:** Sets `activeTrgPageId` to `Messenger Help Center (support-help)`, `Privacy & Safety Support (support-privacy)`, or `Account & Provider Diagnostics (support-account)`.

### 3. Add Task Form
Creates persistent in-memory tasks via `POST /api/workspace/tasks` (falling back to reducer `ADD_TASK` if the request fails):
- **`Add follow-up task...` input** (`aria-label="Workspace task title"`): Required non-empty title (`1–200` characters). Submitting blank shows inline alert: `"Please enter a workspace task title."`
- **`Link conversation` dropdown** (`No linked chat` or any of the 9 chats): Optionally attaches `linkedChatId` so you can jump straight to that thread later.
- **`Add Task` button:** Prepends the new task (with initial status `'pending'` and priority `'normal'`) to the task list and resets the form.

### 4. Status Filter Pills
Filter displayed tasks by status without mutating server data:
- **`All Tasks`**
- **`Pending`** (`pending`)
- **`In Progress`** (`in_progress`)
- **`Done`** (`done`)

### 5. Task List Cards
Each task card displays:
- **Status toggle icon button** (`aria-label="Toggle status for <task title>"`): Calls `PATCH /api/workspace/tasks/:id` and cycles status in order:
  - `Pending` (gray circle) -> `In Progress` (amber clock) -> `Done` (green check, strikethrough title) -> `Pending`
- **Metadata subtitle:** Shows `Status: <Pending | In Progress | Done>` and `· Linked: <Chat Name>` if `linkedChatId` matches a chat.
- **`Open Chat` button:** Shown when `linkedChat` exists; clicking it selects that conversation, marks it read, and switches straight to `'chats'`.
