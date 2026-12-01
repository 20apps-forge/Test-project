# System Requirements

All constraints below are verified directly from `package.json`, `.nvmrc`, `.node-version`, `wrangler.toml`, and `node_modules/` metadata.

## Runtime & Build Engines

| Tool / Engine | Required Constraint | Verified Sandbox Version | Source Reference |
| :--- | :--- | :--- | :--- |
| **Node.js** | `>=22.12.0` (`^20.19.0 \|\| >=22.12.0` for Vite 8) | `v22.23.5` | `package.json` (`engines.node`), `.nvmrc`, `.node-version` |
| **npm** | Included with Node 22+ | `10.9.9` | Sandbox runtime |
| **Bun** (lockfile owner) | Optional CLI (`bun.lock` present) | `1.4.4` | `/bun.lock` |
| **TypeScript** | `^7.0.2` | `7.0.2` | `package.json` (`devDependencies`) |
| **Vite** | `^8.3.0` | `8.4.0` | `package.json` (`dependencies`) |
| **Wrangler** | `^4.170.0` (for Cloudflare builds/deploy) | `4.170.0` | `package.json` (`devDependencies`) |

## Operating System & Environment Support

- **Local Development / Node Server (`server.ts`):** Any Linux, macOS, or Windows environment running Node.js `>=22.12.0` (tested on Linux x64).
- **Cloudflare Pages & Functions:** Uses `compatibility_date = "2026-11-29"` in `/wrangler.toml` and Node.js `22` pinned in `/.nvmrc` and `/.node-version` for Cloudflare Pages Git builds.
- **Node-Free Edge API Core:** `src/core/apiEngine.ts` uses only Web Standard APIs (`Request`, `Response`, `Headers`, `URL`, `fetch`, `AbortController`, `TextEncoder`) and compiles into `.wrangler/functions-dist/index.js` with **zero `node:` imports**.
- **Target Web Browsers:** Modern ES2022 browsers supporting ES modules and Tailwind CSS v4 (verified in headless Chromium via Playwright at `1440x900`, `1024x768`, `768x900`, and `390x844`).

## Environment Variables

Defined in `/.env.example` (no secrets required):

| Variable | Default | Required By | Purpose |
| :--- | :--- | :--- | :--- |
| `PORT` | `3000` | `server.ts` (`startServer`) | TCP port bound by the Express server (`0.0.0.0:${PORT}`). Not used on Cloudflare Pages. |
| `NODE_ENV` | `"development"` (unset) | `server.ts` (`startServer`) | When `"production"`, serves prebuilt static files from `dist/` instead of `vite.middlewares`. |
| `DISABLE_HMR` | unset | `vite.config.ts` | When `"true"`, disables Vite HMR and file watching (`watch: null`). |
