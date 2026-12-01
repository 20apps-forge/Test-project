# 005 — Actual Implemented Features Tracker

Tracks **only verified, actually working behavior** from the current source code (no mocked claims).

---

## 1. Actually Working Right Now (Baseline)

| Feature | Exact Behavior Verified in Code | Code Reference |
| :--- | :--- | :--- |
| 3-Column Messenger Layout | Top nav + Left `360px` sidebar + Center chat + Right `340px` info panel (`lg:flex`) | `/src/App.tsx` lines 23–45 |
| 9 Imported Conversations | Renders all 9 contacts (English, Arabic, emojis, green/blue dots, missed call red text) | `/src/data/mockChats.ts` lines 22–104 |
| Active Chat Selection | Clicking any chat row updates `activeChatId`, highlight (`#ebf5ff`), header, and info panel | `/src/components/ChatSidebar.tsx` lines 91–98, `/src/App.tsx` line 15 |
| Messenger Search Input | Typing in `"Search Messenger"` filters chats live by case-insensitive `chat.name` | `/src/components/ChatSidebar.tsx` lines 55–62, `/src/data/mockChats.ts` lines 129–136 |
| `"All"` & `"Unread"` Filter Chips | `"All"` shows 9 chats; `"Unread"` filters to the 5 chats with `isUnread: true` | `/src/components/ChatSidebar.tsx` lines 65–84, `/src/data/mockChats.ts` line 131 |
| Controlled Message Draft Input | Typing in `"Aa"` updates `messageDraft` React state | `/src/components/ChatArea.tsx` lines 157–164, `/src/App.tsx` line 18 |
| Global UI Component Kit (`src/components/ui/`) | Centralized `IconButton`, `SearchInput`, `PillTab`, `Avatar`, `Card`, `Accordion` + `@theme` tokens | `/src/components/ui/*`, `/src/index.css` lines 3–7 |
| Avatar Image Error Fallback | Displays clean 2-letter initials badge if external avatar image fails to load | `/src/components/ui/Avatar.tsx` lines 23–59 |
| Modular Architecture (`layout/`, `sections/`, `pages/`, `core/`) | Clean domain separation + `workspaceReducer` + global `Escape` shortcut | `/src/components/{layout,sections}/*`, `/src/pages/*`, `/src/core/*` |
| Task & Workspace Control View | Add/filter/cycle workspace tasks & jump to linked chat via `Grid` Menu button (no Settings modal) | `/src/pages/WorkspacePage.tsx`, `/src/core/workspaceStore.ts` |
| Node.js Express Full-Stack Server (`server.ts`) | Serves `/api/health`, `/api/chats`, `/api/chats/:id/messages`, `/api/workspace/tasks` + `vite.middlewares` on port `3000` | `/server.ts`, `/package.json`, `/src/core/apiClient.ts` |
| Workspace Task API Persistence | Tasks created/updated in `WorkspacePage` persist on Express server across page reloads | `/src/App.tsx` lines 61–78, `/server.ts` lines 163–220 |
| `"Groups"` & `"Communities"` Filter Chips | Filters conversations accurately using `chatCategory` (`group` / `community`) | `/src/data/mockChats.ts` lines 217–232 |
| Per-Chat Message & Call Timelines | Selecting any contact loads its own `ThreadItem[]` timeline (Ahmed keeps 6 calls) | `/src/data/mockChats.ts` lines 124–207, `/src/components/sections/ChatArea.tsx` |
| Null-Safe Empty Conversation Guard | `getActiveChat` returns `ChatItem \| null` without crashing on empty lists | `/src/data/mockChats.ts`, `/src/components/sections/ChatArea.tsx` |
| Send Messages & Quick Like (`👍`) | Pressing `Enter`/Send or clicking `ThumbsUp` persists via `POST /api/chats/:id/messages` and updates sidebar preview | `/src/components/sections/ChatComposer.tsx`, `/server.ts`, `/src/App.tsx` |
| Read Receipt & Mute Toggle Sync | Opening unread chats calls `PATCH /api/chats/:id/read`; Mute button calls `PATCH /api/chats/:id/mute` | `/src/components/sections/ChatInfoPanel.tsx`, `/server.ts`, `/src/App.tsx` |
| InfoPanel Accordions & In-Chat Search | Expand/collapse 4 `Accordion` sections (`Chat info`, `Customize`, `Media`, `Privacy`) & filter thread via `"Search"` | `/src/components/sections/ChatInfoPanel.tsx`, `/src/components/sections/ChatArea.tsx` |
| TopNav Tabs & Global `Search Facebook` | TopNav tab switching (`aria-current="page"`) and global search input bound to `searchQuery` | `/src/components/layout/TopNav.tsx`, `/src/core/workspaceStore.ts` |
| `ErrorBoundary`, Empty Filter UI & Mobile Toggle | `<ErrorBoundary>`, `"No conversations match your filter."` + `"Reset filters"`, and `390x844` list/thread toggle | `/src/components/ui/ErrorBoundary.tsx`, `/src/components/sections/{ChatSidebar,ChatArea}.tsx` |

---

## 2. Production Readiness Verification (Completed in Phase 06)

| Feature / Check | Current Verified State | Target Phase |
| :--- | :--- | :--- |
| Full Production Build & Runtime Audit (`NODE_ENV=production`) | **Verified** (`vite build` + `startServer` serving `dist/`, `/api/health`, JSON 404, Desktop & Mobile E2E) | Phase 06 |

---

## 3. Update History by Phase

- **Baseline (2026-12-01):** 6 core layout/filter/selection behaviors active; 10 items queued across Phases `01–06`.
- **Phase 01 (2026-12-01):** Global UI Component Kit (`src/components/ui/*`), Tailwind v4 `@theme` tokens (`src/index.css`), and `Avatar` error-fallback initials implemented with 1:1 visual parity.
- **Phase 02 (2026-12-01):** Reorganized into `layout/`, `sections/`, `pages/`, and `core/` (`workspaceStore`, `keyboard`, `config`) + live `WorkspacePage` (`5/5` unit tests, 1:1 desktop parity).
- **Phase 03 (2026-12-01):** Node.js Express `server.ts` + `vite.middlewares` + `/api/*` + `apiClient.ts` implemented and verified (`8/8` tests, reload persistence confirmed).
- **Phase 04 (2026-12-01):** Fixed `Groups`/`Communities` filters, null-safe `getActiveChat`, and per-chat `ThreadItem[]` timelines (`10/10` tests, verified in browser).
- **Phase 05 (2026-12-01):** Interactive composer send/like, read/mute API sync, InfoPanel accordions & in-chat search, TopNav tabs, `ErrorBoundary`, empty filter reset, and `390x844` mobile layout verified (`12/12` tests, desktop + mobile screenshots).
- **Phase 06 (2026-12-01):** Finalized production `vite build`, `NODE_ENV=production` Express static + API runtime check, `12/12` test suite, `tsc --noEmit`, and desktop/mobile end-to-end verification (`0` errors).


