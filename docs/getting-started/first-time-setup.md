# First-Time Setup

## Environment Variables (`/.env.example`)
`/server.ts` loads environment variables via `import 'dotenv/config';`. Review `/.env.example`:

| Variable | Purpose in Environment | Required to Run? |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | Injected by AI Studio if calling Gemini APIs | **No** — Messaging Workspace uses local Express endpoints and does not require an AI key to run. |
| `APP_URL` | Hosted Cloud Run / preview URL injected by runtime | **No** — Client requests use relative `/api/...` paths. |
| `PORT` | Overrides the Express listening port (defaults to `3000`) | **Optional** — Defaults to `3000`. |
| `DISABLE_HMR` | When set to `"true"`, disables Vite HMR & file watching in `vite.config.ts` | **Optional** — Used in agent/preview environments to avoid rebuild flicker. |
| `NODE_ENV` | Set to `"production"` when serving pre-built `dist/` assets | **Production only** — Handled automatically by `npm start`. |

## Initial Seeded State (No Setup Wizard Needed)
No database migration or account registration is required on first launch:
- **9 seeded conversations** (`id` `1`–`9`) load from `src/data/mockChats.ts` into both client initial state and `server.ts` memory.
- **Default active conversation:** `id: 4` (`Ahmed Mahmoud HAmmad`), showing 6 `Missed audio call` timeline cards.
- **3 seeded workspace tasks** (`id` `1`–`3`) load from `src/core/config.ts` (`INITIAL_WORKSPACE_TASKS`).
- **Default Entry Page:** `facebook-messenger` (`ACTIVE_ENTRY_PAGE_ID` in `src/runner/entryRouting.tsx`).
- **Default Support Target Page:** `support-help` (`ACTIVE_TRG_PAGE_ID` in `src/trgCore/trgRouting.ts`).
