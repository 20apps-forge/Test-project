# Frequently Asked Questions (FAQ)

### Q: Why do messages or tasks reset when I restart the server?
Because `server.ts` stores chats, threads, and workspace tasks in process memory seeded from `src/data/mockChats.ts` and `src/core/config.ts`. Reloading the browser keeps changes while the server process stays running, whereas restarting `server.ts` resets state to the baseline seed.

### Q: Where is the Settings modal?
There is intentionally no Settings modal. Provider/target switching and task management live inside **`Task & Workspace Control`** (`WorkspacePage.tsx`), and defaults live in `src/runner/entryRouting.tsx`, `src/trgCore/trgRouting.ts`, `src/runner/entryPopup.tsx`, and `src/core/config.ts`.

### Q: How do I switch between Facebook Messenger and Instagram Direct?
1. Open Workspace (click the **Menu** grid icon in TopNav or `...` in the Chats sidebar).
2. Change **Active Entry Page (runner/entryRouting)** to `Instagram Direct (instagram-direct)` or `Facebook Messenger (facebook-messenger)`.
3. Click **Back to Chats**. Both entry pages share the same live conversations, threads, and API routes.

### Q: What happens when I submit a ticket on `SupportPage`?
`SupportPage` validates a non-empty subject and posts a new task titled `[Support: <Category>] <Subject>` (linked to `activeChat?.id`) via `POST /api/workspace/tasks`. It immediately appears in `WorkspacePage`.

### Q: How do I see the right-hand `Chat info` panel?
`ChatInfoPanel` uses `hidden lg:flex` (`>= 1024px` viewport width). Widen your browser window to at least `1024px` while using the `facebook-messenger` entry page.

### Q: How do I run the automated tests?
```bash
npx --yes tsx --test src/data/mockChats.test.ts src/core/workspaceStore.test.ts src/trgCore/trgRouting.test.ts src/runner/entryRouting.test.ts server.test.ts
```
