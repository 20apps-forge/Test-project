# Dependencies Reference

Verified against `/package.json`, `/package-lock.json`, and `/admin/package-lock.json` (`npm audit --omit=dev`: `0` vulnerabilities).

---

## Production Dependencies (`dependencies`)

| Package | Version Constraint | Role |
| :--- | :--- | :--- |
| `react` | `^19.0.1` | Core UI runtime (React 19). |
| `react-dom` | `^19.0.1` | Browser DOM renderer (`createRoot` in `src/main.tsx`). |
| `lucide-react` | `^0.546.0` | Icon set split into dedicated `vendor-icons` Rollup chunk. |
| `express` | `^4.21.2` | Local Node HTTP server & `/api/*` raw body adapter (`server.ts`). |
| `dotenv` | `^17.2.3` | Loads `.env` variables via `import 'dotenv/config'` in `server.ts`. |
| `db0` | `^0.4.2` | Lightweight multi-database SQL engine powering `sqlStateStore.ts` across SQLite, PostgreSQL, Neon, and Cloudflare D1. |
| `pg` | `^8.23.1` | Standard PostgreSQL TCP pool driver used on Node.js (`nodeDbAdapter.ts`). |
| `@neondatabase/serverless` | `^1.2.2` | Serverless HTTPS/WebSocket Postgres driver usable in both Cloudflare Workers and Node.js. |
| `vite` | `^8.3.0` | Frontend bundler (`vite build`) and dev middleware host (`createServer`). |
| `@vitejs/plugin-react` | `^6.1.1` | Fast React JSX transform & Vite integration. |
| `tailwindcss` | `^4.3.3` | Utility CSS v4 engine (`@import "tailwindcss";` + `@theme`). |
| `@tailwindcss/vite` | `^4.3.3` | Zero-config Tailwind CSS v4 Vite plugin. |
| `tsx` | `^4.21.0` | TypeScript runtime executing `server.ts` in production (`npm start`), build scripts (`sync-pages.ts`, `cf-auto-provision.ts`), and `node:test` test suites. |

> **Note:** `vite`, `@vitejs/plugin-react`, `tailwindcss`, `@tailwindcss/vite`, and `tsx` are listed under `dependencies` so cloud builders and production containers running `npm ci --omit=dev` still have the build and runtime tools installed.

---

## Development Dependencies (`devDependencies`) & Overrides

| Package | Version Constraint | Role |
| :--- | :--- | :--- |
| `typescript` | `^7.0.2` | Type checking (`tsc --noEmit` & `tsc -p functions/tsconfig.json --noEmit`). |
| `@cloudflare/workers-types` | `^5.20261129.1` | `PagesFunction<Env>`, `D1Database`, and `KVNamespace` types for `functions/tsconfig.json`. |
| `wrangler` | `^4.170.0` | Cloudflare Pages Function bundling (`cf:build`), local edge dev (`cf:dev`), and deploy (`cf:deploy`). |
| `@types/express` | `^4.17.21` | Express TypeScript declarations. |
| `@types/node` | `^22.14.0` | Node 22 standard library declarations (`node:test`, `node:assert`, `node:fs`, `node:path`, `node:sqlite`). |
| `@types/pg` | `^8.23.1` | PostgreSQL TypeScript declarations for `pg` / Node adapter. |
| `@types/react` / `@types/react-dom` | `^19.3.0` | React 19 TypeScript declarations. |
| **`overrides.ws`** | `>=8.23.0` | Security override ensuring nested `ws` transitive packages use patched versions. |
