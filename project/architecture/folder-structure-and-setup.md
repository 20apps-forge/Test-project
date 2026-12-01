# Folder Structure, Environment & Build Setup

## 1. Complete Workspace File Map (Verified)

- `/` (Root)
  - `README.md` — GitHub & SEO-friendly project overview, quick start, feature matrix, and documentation links.
  - `LICENSE` — Open-source MIT License.
  - `server.ts` — Single-origin Node.js HTTP + Express server (API `/api/*` + `vite.middlewares` in dev or `dist/` static files in production) on port `3000`.
  - `server.test.ts` — HTTP integration tests for `/api/health`, `/api/chats`, `/api/chats/:id/messages`, `/api/chats/:id/read`, `/api/chats/:id/mute`, `/api/workspace/tasks`, and JSON validation/404 handling.
  - `package.json` — Scripts (`dev`, `start`, `build`, `preview`, `clean`, `lint`) and runtime/dev packages.
  - `vite.config.ts` — Vite 8 React + `@tailwindcss/vite` config + production `src/assets` copy hook + `DISABLE_HMR` watch control.
  - `tsconfig.json` — TypeScript `ES2022` bundler config (`allowImportingTsExtensions: true`, `noEmit: true`).
  - `index.html` — Root HTML document (`Messenger Clone`, OpenGraph & Twitter meta tags) loading `/src/main.tsx`.
  - `metadata.json` — Applet metadata (`name: "Messenger Clone"`).
  - `.env.example` — Documents runtime env variables (`GEMINI_API_KEY`, `APP_URL`); no secrets committed.
  - `AGENTS.md` — Mandatory rules for `notes/`, `project/`, `docs/`, `README.md`, and `MANIFEST.md`.
  - `docs/` — End-user & operator documentation tree (`getting-started/`, `guides/`, `workflows/`, `settings/`, `help/`).
  - `project/` — Permanent engineering architecture, module inventory, and changelog reference.
  - `notes/` — Development-time baseline freeze, audits, roadmap, and phase logs.
- `src/`
  - `main.tsx` — Mounts `<ErrorBoundary><App /></ErrorBoundary>` into `#root`.
  - `App.tsx` — Root orchestrator connecting `workspaceReducer`, Express hydration via `apiClient.ts`, `Escape` keyboard handler, `EntryPageRenderer`, `WorkspacePage`, `SupportPage`, and `EntryPopup`.
  - `index.css` — `@import "tailwindcss";`, `@theme` tokens (`--color-fb-bg: #f0f2f5`, `--color-fb-active: #ebf5ff`, `--color-call-accent: #8b5cf6`), and custom scrollbar styles.
  - `components/shared/` — Cross-page resilience wrappers (`ErrorBoundary.tsx`, `index.ts`).
  - `components/entryPages/` — Page-isolated UI/layout/sections (`ChatsPage/{layout,sections,ui}/`, `InstagramEntryPage/{layout,sections,ui}/`, `WorkspacePage/{layout,sections,ui}/`, `index.ts`).
  - `components/trgpages/` — Page-isolated Support components (`SupportPage/{layout,sections,ui}/`, `index.ts`).
  - `core/` — Client config, state store, Escape logic, and API client (`config.ts`, `keyboard.ts`, `workspaceStore.ts`, `workspaceStore.test.ts`, `apiClient.ts`).
  - `data/` — Conversation & timeline datasets, selectors, and pure USA girls profile generator (`mockChats.ts`, `mockChats.test.ts`, `profileGenerator.ts`, `profileGenerator.test.ts`).
  - `entryPages/` — Provider entry surfaces + Workspace Control (`ChatsPage.tsx`, `InstagramEntryPage.tsx`, `WorkspacePage.tsx`, `index.ts`).
  - `trgpages/` — Target Support Center UI views (`SupportPage.tsx`, `index.ts`).
  - `globalAsset/` — Centralized page media directories (`entryPages/{ChatsPage,InstagramEntryPage,WorkspacePage}/{photos,videos,audio}`, `trgpages/SupportPage/{photos,videos,audio}`, plus `ChatsPage/photos/avatars/girl-{01..12}.jpg` offline portrait pool) + typed registry (`index.ts` exporting `CHATS_LOCAL_AVATAR_POOL` & `getChatsAvatarPool`, `globalAsset.test.ts`).
  - `trgCore/` — Target page routing controller (`trgRouting.ts`, `trgRouting.test.ts`).
  - `runner/` — Entry provider routing + entry popup controller (`entryRouting.tsx`, `entryPopup.tsx`, `entryRouting.test.ts`, `index.ts`).
- `public/assets/aistudio/` — Preserved original HTML import reference (`msg_9769a4b7.html`).

---

## 2. How Setup & Runtime Work

| Command | Underlying Action | Where Configured | Purpose |
| :--- | :--- | :--- | :--- |
| `npm run dev` | `tsx server.ts` | `/package.json` line 7 | Starts Express API + Vite dev middleware on `http://0.0.0.0:3000`. |
| `npm run build` | `vite build` | `/package.json` line 9 | Bundles frontend React app into `dist/`. |
| `npm start` | `NODE_ENV=production tsx server.ts` | `/package.json` line 8 | Serves `/api/*` + compiled static `dist/index.html` on port `3000`. |
| `npm run lint` | `tsc --noEmit` | `/package.json` line 12 | Runs strict TypeScript typechecking across the codebase. |
| `npx --yes tsx --test <files>` | Node test runner via `tsx` | Direct CLI | Executes `.test.ts` unit and Express HTTP integration suites. |
