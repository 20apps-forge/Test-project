# `src/core/engine/` — Modular Logic Engines Workspace

## Why This Directory Exists
`src/core/engine/` is the central home for **self-contained, plug-and-play domain & logic engines** (backend, frontend, or shared Web-Standard logic) that extend the application without cluttering UI pages (`src/pages/`, `src/components/`), HTTP adapters (`server.ts`, `functions/api/`), or central routing (`src/App.tsx`).

Each engine lives in its own isolated subfolder:

```text
src/core/engine/
├── README.md                  # Architecture, isolation rules & engine creation guide
├── MANIFEST.md                # Authoritative inventory of all registered engines
├── index.ts                   # Shared TypeScript contracts & central engine registry
├── _template/                 # Copy-ready blueprint for creating a new engine
│   ├── README.md
│   └── MANIFEST.md
└── <engineName>/              # Self-contained engine package (e.g. analytics, rateLimiter, mediaSync)
    ├── README.md              # Engine purpose, public API, inputs/outputs & dependencies
    ├── MANIFEST.md            # Inventory of every file inside <engineName>/
    ├── types.ts               # Pure TypeScript interfaces, payloads & config types
    ├── logic.ts               # Pure shared / core computation (zero DOM, zero node:* imports)
    ├── backend.ts             # Optional Web-Standard server/Edge engine logic (Request/Response, SQL/KV/R2)
    ├── frontend.ts            # Optional browser/React state helpers (client-safe only)
    ├── index.ts               # Public barrel exports for consumers
    └── <engineName>.test.ts   # Unit tests picked up automatically by `npm test`
```

---

## Engine Classification (`EngineSurface`)

| Surface | Allowed Dependencies | Safe Consumers | Never Import Here |
| :--- | :--- | :--- | :--- |
| **`shared`** | Pure TypeScript + Web Standard APIs (`URL`, `crypto`, `TextEncoder`, `fetch`) | `src/`, `server.ts`, `functions/api/`, `admin/` | `react`, `window`/`document`, `node:*`, `express` |
| **`backend`** | Pure TS + Web Standard `Request`/`Response` + `db0` (`SqlStateStore`) | `src/core/apiEngine.ts`, `server.ts`, `functions/api/` | `react`, browser DOM APIs (`window`, `document`), `node:*` (keep Edge-safe for Cloudflare Workers) |
| **`frontend`** | Pure TS + browser APIs / React hooks (client-only helpers) | `src/pages/`, `src/components/`, `src/runner/` | `node:*`, `server.ts`, `API_AUTH_TOKEN`, DB drivers |

> **Critical Runtime Rule (Cloudflare Workers + Express):**
> Files under `src/core/engine/` intended for backend or shared execution **MUST NOT import `node:*` built-ins** (`node:fs`, `node:path`, `node:crypto`, `node:sqlite`), `express`, or React DOM packages—otherwise `npm run cf:build` (Wrangler Pages Functions bundler) or `vite build` will fail. Keep Node-only drivers in `src/core/db/nodeDbAdapter.ts` or `server.ts`.

---

## How to Add a New Engine (`/src/core/engine/<engineName>/`)

1. **Create the engine directory:** Copy `_template/` to `src/core/engine/<engineName>/` using camelCase or kebab-case naming consistently (e.g., `src/core/engine/sessionTracker/`).
2. **Split responsibilities cleanly:**
   - Put contracts in `types.ts` and pure deterministic logic in `logic.ts`.
   - Separate `backend.ts` (server/Edge handlers) from `frontend.ts` (browser/UI hooks) so client bundles never pull server logic and Edge Workers never pull DOM/React code.
   - Export the clean public surface via `index.ts`.
3. **Register & document:**
   - Fill out `<engineName>/README.md` and `<engineName>/MANIFEST.md`.
   - Add the new engine entry to `src/core/engine/MANIFEST.md` and (optionally) `CORE_ENGINE_REGISTRY` in `src/core/engine/index.ts`.
   - Document architectural additions in `project/architecture/folder-structure-and-setup.md`, `project/changelog/phase-and-update-logs.md`, and `/MEMORY.md` (per `AGENTS.md`).
4. **Add tests & verify:**
   - Add `<engineName>.test.ts` using `node:test` (`npm test` automatically matches `src/**/*.test.ts`).
   - Run `npm test && npm run lint && npm run cf:build:all` to confirm TypeScript, Express, Vite client, and Cloudflare Worker builds all pass cleanly.
