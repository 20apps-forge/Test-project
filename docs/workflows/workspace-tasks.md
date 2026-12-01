# Workspace Tasks Workflow

Follow-up tasks are managed in **`Task & Workspace Control`** (`src/entryPages/WorkspacePage.tsx`) and persisted in Express memory via `/api/workspace/tasks`.

---

## 1. Create a New Task
1. Open Workspace (`TopNav Menu`, sidebar `...`, `Workspace Tasks`, or `Open Workspace`).
2. Enter a title (`1–200` characters) in **`Add follow-up task...`**.
3. Optionally select a conversation from the **`Link conversation`** dropdown (`No linked chat` or one of the 9 chats).
4. Click **`Add Task`**:
   - Sends `POST /api/workspace/tasks`.
   - Newly created tasks start with `status: 'pending'` and `priority: 'normal'` at the top of the task list.
   - Note: Support tickets submitted on `SupportPage` also appear here automatically with prefix `[Support: <Category>]`.

## 2. Filter Tasks by Status
Click one of the four pill tabs:
- **`All Tasks`**
- **`Pending`**
- **`In Progress`**
- **`Done`**

## 3. Cycle Task Status
Click the circular status button on the left side of any task card:
- Calls `PATCH /api/workspace/tasks/:id`.
- Advances status cleanly in a 3-step loop:
  `Pending` -> `In Progress` -> `Done` -> `Pending`
- Completed (`Done`) tasks show a green check icon and strikethrough text.

## 4. Jump Directly to a Linked Conversation
If a task displays `· Linked: <Contact Name>`, click **`Open Chat`** on the right side of the card:
- Marks the linked chat read (`SELECT_CHAT` + `PATCH /api/chats/:id/read`).
- Switches `activeView` back to `'chats'` with that conversation selected.
