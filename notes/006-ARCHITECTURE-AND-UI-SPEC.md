# 006 — Target Node.js Architecture & Global UI Kit Specification

This spec aligns your requested compact architecture with the verified runtime environment (`/package.json`: Vite 8 + React 19 + Tailwind CSS v4 + TypeScript + Express 4 + `tsx`).

---

## 1. Why Express `server.ts` + Vite (Instead of Next.js)
- `/package.json` already ships `express@^4.21.2`, `tsx@^4.21.0`, `dotenv@^17.2.3`, `vite@^8.3.0`, and `@tailwindcss/vite@^4.3.3`.
- Mounting `vite.middlewares` inside `server.ts` on port `3000` turns the app into a genuine **single-origin Node.js full-stack server**:
  - `GET /api/health` -> server status
  - `GET /api/chats` -> conversation list + unread counts + categories
  - `GET /api/chats/:id/messages` & `POST /api/chats/:id/messages` -> per-chat messages/call logs
  - `PATCH /api/chats/:id/read` & `PATCH /api/chats/:id/mute` -> chat state updates
  - `GET /api/workspace/tasks` & `POST/PATCH /api/workspace/tasks` -> Task/Workspace control state
- Zero visual breakage: port `3000` serves the exact same React UI in dev and `dist/` in production.

---

## 2. Global UI Component Contract (`src/components/ui/`)

All repeated Tailwind styles extracted into one centralized UI kit:

| Component | Replaces Current Repeated Pattern In | Variants / Props |
| :--- | :--- | :--- |
| `IconButton.tsx` | `TopNav`, `ChatSidebar`, `ChatArea`, `ChatInfoPanel` | `size`: `'sm' \| 'md' \| 'lg'`, `variant`: `'neutral' \| 'ghost' \| 'accent'`, `badgeCount?: number` |
| `SearchInput.tsx` | `TopNav` (`Search Facebook`), `ChatSidebar` (`Search Messenger`) | `value`, `onChange`, `placeholder`, `ariaLabel`, optional `onClear` |
| `PillTab.tsx` | `ChatSidebar` (`All`, `Unread`, `Groups`, `Communities`) | `active: boolean`, `children`, `onClick` |
| `Avatar.tsx` | `TopNav`, `ChatSidebar`, `ChatArea`, `ChatInfoPanel` | `src`, `alt`, `size`: `'xs' \| 'sm' \| 'md' \| 'lg' \| 'xl'`, `isOnline?: boolean`, initials fallback on error |
| `Card.tsx` | `ChatArea` call/message bubbles & `WorkspacePage` task cards | `variant`: `'bubble' \| 'surface'`, `rounded` |
| `Accordion.tsx` | `ChatInfoPanel` (`Chat info`, `Customize chat`, `Media...`, `Privacy...`) | `title`, `isOpen`, `onToggle`, `children` |
| `ErrorBoundary.tsx` | Root `<App />` | `fallback` with reload action |

---

## 3. Task / Workspace Control Layer (`src/core/` — No Settings Modal)
- **Strict Rule:** Do **not** build any Settings modal or popup dialog for configuration.
- Instead, `src/core/workspaceStore.ts` manages:
  1. Active workspace view (`'chats'` vs `'workspace'` / TopNav tabs).
  2. Active conversation state (selected chat, muted chats, unread counts, search query, category filter, expanded info accordions).
  3. Task/Workspace items (e.g., follow-up tasks tied to conversations like `"Call back Ahmed Mahmoud HAmmad"` or workspace workflow status) accessible directly from the Workspace view/panel.
- `src/core/keyboard.ts` handles `Escape` (clear search / close active drawer) and quick focus shortcuts cleanly.
