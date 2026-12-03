# Local Development Setup

---

## 1. Environment & Dependency Setup

1. Ensure Node.js `>=22.12.0` (matching `.nvmrc` / `.node-version` `22`).
2. Install dependencies from the checked-in lockfile:
   ```bash
   bun install --frozen-lockfile   # or: npm install
   ```
3. Optional: create `.env` from `.env.example` to override `PORT` (defaults to `3000`) or enable persistent Node storage (`DB_DRIVER=sqlite|postgresql|neon|memory`, `SQLITE_PATH=./data/messenger.sqlite`, `DATABASE_URL=...`, `PG_SSL`). `.env*` files other than `.env.example` are ignored by `.gitignore`.

---

## 2. Running Locally

| Mode | Command | What It Runs |
| :--- | :--- | :--- |
| **Node + Vite Dev** | `npm run dev` | `tsx server.ts`: Express `/api/*` + Vite SPA middleware on `http://0.0.0.0:3000`. |
| **Node Production** | `npm run build && npm start` | Builds `dist/`, then runs `NODE_ENV=production tsx server.ts` serving `dist/` + `/api/*`. |
| **Cloudflare Pages Local Emulation** | `npm run cf:build && npm run cf:dev` | Builds `dist/` + `.wrangler/functions-dist`, then starts `wrangler pages dev dist`. |
| **Clean Build Artifacts** | `npm run clean` | Removes `dist/`, `.wrangler/`, and any stale `server.js`. |

> **AI Studio Note:** When `DISABLE_HMR=true` is set in the environment, `vite.config.ts` disables both Vite HMR and file watching (`watch: null`). Restart the dev server after edits instead of relying on live reload.
