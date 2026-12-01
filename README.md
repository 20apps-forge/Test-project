# Messaging Workspace & Support Desk UI

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
![React 19](https://img.shields.io/badge/React-19-61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6)
![Express 4](https://img.shields.io/badge/Express-4.21-000000)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-38B2AC)

An open-source, modular **React 19 + TypeScript + Tailwind CSS v4 + Express** full-stack web application for multi-channel team messaging, customer support routing, and follow-up task management. Built as a clean developer reference and UI workspace with zero external database setup required.

---

## Key Features

- **Switchable Inbox Layouts (`src/entryPages/` & `src/runner/`):** Switch between a 3-column desktop Messenger layout (`ChatsPage`) and a compact 2-column Direct inbox view (`InstagramEntryPage`), backed by shared state and API routes.
- **Integrated Task & Workspace Control (`src/entryPages/WorkspacePage.tsx`):** Create follow-up tasks linked to specific conversations, cycle task statuses (`Pending` -> `In Progress` -> `Done`), switch active inbox/support views, and jump straight back to linked threads—without modal Settings dialogs.
- **Built-In Support Center (`src/trgpages/SupportPage.tsx` & `src/trgCore/`):** Browse categorized help topics (`General Support`, `Privacy & Safety`, `Account Diagnostics`) via an accessible confirmation dialog (`EntryPopup`) and log support requests directly into the Workspace task list.
- **Conversation Search, Filters & Actions:** Live sidebar search, category filtering (`All`, `Unread`, `Groups`, `Communities`), per-chat message/call timelines, in-conversation search, message composer (`Enter` / quick thumbs-up), read receipts, and mute toggles.
- **Single-Origin Node.js Full-Stack Server (`server.ts`):** Serves both `/api/*` JSON endpoints and Vite middleware in development (or compiled `dist/` static assets in production) on port `3000`.
- **Resilient & Tested:** Includes React `ErrorBoundary`, avatar initials fallback on image errors, `AbortController` API timeouts, and **19 automated unit & HTTP integration tests**.

---

## Quick Start

### Prerequisites
- Node.js (compatible with `@types/node@^22.14.0` and ES modules)
- npm

### Installation & Development
```bash
npm install
npm run dev
```
The Express + Vite server listens on `http://localhost:3000`. Verify health status at:
```bash
curl http://localhost:3000/api/health
```

### Production Build & Run
```bash
npm run build
npm start
```

### Lint & Automated Tests
```bash
npm run lint
npx --yes tsx --test src/data/mockChats.test.ts src/core/workspaceStore.test.ts src/trgCore/trgRouting.test.ts src/runner/entryRouting.test.ts src/globalAsset/globalAsset.test.ts server.test.ts
```

---

## Architecture Overview

| Directory / File | Responsibility |
| :--- | :--- |
| `server.ts` | Express API (`/api/health`, `/api/chats`, `/api/workspace/tasks`) + Vite dev middleware / static `dist/` serving |
| `src/core/` | Centralized `workspaceReducer` store, `apiClient.ts`, keyboard `Escape` handler, and initial task config |
| `src/components/shared/` | Shared cross-page resilience wrappers (`ErrorBoundary`) |
| `src/components/entryPages/` | Page-isolated UI/layout/sections for `ChatsPage/`, `InstagramEntryPage/`, and `WorkspacePage/` (`{layout,sections,ui}/`) |
| `src/components/trgpages/` | Page-isolated UI/layout/sections for `SupportPage/` (`{layout,sections,ui}/`) |
| `src/entryPages/` | Provider inbox views (`ChatsPage`, `InstagramEntryPage`) and `WorkspacePage` dashboard |
| `src/runner/` | Active view registry (`entryRouting.tsx`) and confirmation dialog (`entryPopup.tsx`) |
| `src/trgCore/` & `src/trgpages/` | Support Center routing (`trgRouting.ts`) and view (`SupportPage.tsx`) |
| `src/globalAsset/` | Centralized page media folders (`entryPages/*`, `trgpages/*` with `photos/`, `videos/`, `audio/`) and typed asset registry (`index.ts`) |
| `src/data/` | Seeded sample conversations, per-thread timelines, and pure filter/selector helpers |

---

## API Endpoints

- `GET /api/health` — Server health probe
- `GET /api/chats` — Conversation list and per-chat timelines
- `GET /api/chats/:id/messages` — Messages/events for a single conversation
- `POST /api/chats/:id/messages` — Send a new message (`1–2000` characters)
- `PATCH /api/chats/:id/read` — Mark a conversation as read
- `PATCH /api/chats/:id/mute` — Toggle mute status on a conversation
- `GET /api/workspace/tasks` — List workspace follow-up tasks
- `POST /api/workspace/tasks` — Create a workspace task or support ticket
- `PATCH /api/workspace/tasks/:id` — Cycle task status (`pending` -> `in_progress` -> `done`)

---

## Documentation

- **[User & Operator Manual (`docs/`)](./docs/index.md)** — Setup, UI guide, navigation, workflows, configuration, and troubleshooting.
- **[Engineering Reference (`project/`)](./project/README.md)** — Module inventory, API contract, state routing, and changelog.
- **[Development Notes (`notes/`)](./notes/README.md)** — Baseline snapshot, audit history, and phase completion logs.

---

## License

Released under the open-source **[MIT License](./LICENSE)**.
