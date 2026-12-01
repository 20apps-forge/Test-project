# Application Settings

By architectural rule (`/AGENTS.md`), **Messaging Workspace does NOT render a Settings modal**. Configuration is split between **live runtime controls** in `WorkspacePage` and **source configuration constants** in `src/`.

---

## 1. Live Runtime Settings (Inside `WorkspacePage`)
Open **Task & Workspace Control** (`TopNav Grid icon` -> `Menu`):
- **Active Entry Page (`runner/entryRouting`):** Switches the active chat provider at runtime between `'facebook-messenger'` (`ChatsPage`) and `'instagram-direct'` (`InstagramEntryPage`).
- **Active Target Page (`trgCore/trgRouting`):** Sets the default destination Support page (`'support-help'`, `'support-privacy'`, or `'support-account'`).
- **Conversation Mute State (`ChatInfoPanel`):** Toggles `isMuted` per chat via `PATCH /api/chats/:id/mute`.

---

## 2. Source-Level Default Configuration

### A. Entry Provider Routing (`src/runner/entryRouting.tsx`)
- **`ACTIVE_ENTRY_PAGE_ID`:** Default `'facebook-messenger'` (`CHATS_ENTRY_PAGE_ID`). Change to `INSTAGRAM_ENTRY_PAGE_ID` (`'instagram-direct'`) to boot directly into Instagram Direct.
- **`ENTRY_PAGE_REGISTRY`:** Metadata (`id`, `providerName`, `label`, `description`) rendered in Workspace and `EntryPopup`.

### B. Target Support Routing (`src/trgCore/trgRouting.ts`)
- **`ACTIVE_TRG_PAGE_ID`:** Default `'support-help'`. Valid values: `'support-help'`, `'support-privacy'`, `'support-account'`.
- **`TRG_PAGE_REGISTRY`:** Defines `title`, `subtitle`, `category`, `responseEta`, and `topics` for each support view.
- **`resolveTargetByTrigger(sourceTrigger)`:** Maps entry triggers (`'privacy-support'` -> `'support-privacy'`, `'account-help'` -> `'support-account'`, `'instagram-support'` / `'manual'` -> `ACTIVE_TRG_PAGE_ID`).

### C. Entry Popup Behavior (`src/runner/entryPopup.tsx`)
- **`buildEntryPopupConfig({ entryPageId, sourceTrigger, requestedTrgPageId })`:** Compact builder controlling:
  - `title` & `description`
  - `continueLabel` (`'Continue'`)
  - `showTargetSelector` (`true` — shows/hides the destination dropdown)
  - `showWorkspaceShortcut` (`true` — shows/hides the `Workspace` button in popup footer)
  - `defaultTargetPageId`

### D. Application & Seed Defaults (`src/core/config.ts`)
- **`APP_CONFIG`:**
  - `appName`: `'Messenger Clone'`
  - `defaultChatId`: `4` (`Ahmed Mahmoud HAmmad`)
  - `defaultView`: `'chats'`
- **`INITIAL_WORKSPACE_TASKS`:** Initial 3 seeded tasks loaded by both client and `server.ts`.

### E. Visual Theme Tokens (`src/index.css`)
Defined via Tailwind CSS v4 `@theme`:
- `--color-fb-bg: #f0f2f5`
- `--color-fb-active: #ebf5ff`
- `--color-call-accent: #8b5cf6`

### F. Server Port & Mode (`server.ts`, `vite.config.ts`)
- **`PORT`:** HTTP listen port (default `3000`, bound on `0.0.0.0`).
- **`NODE_ENV`:** `'production'` serves static `dist/`; any other value attaches `vite.middlewares`.
- **`DISABLE_HMR`:** `'true'` disables Vite HMR and file watching.
