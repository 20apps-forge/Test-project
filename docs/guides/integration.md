# Integration Guide

How to run and integrate `apiEngine.ts`, local/Cloudflare adapters, and `src/globalAsset/` media hooks.

---

## 1. Dual Runtime Integration (`apiEngine.ts`)

`src/core/apiEngine.ts` uses zero Node.js built-ins so the exact same business logic runs in:

### A. Node.js + Express (`server.ts` + `src/core/db/nodeDbAdapter.ts`)
`createApiApp(options)` calls `resolveNodePersistence()` (or respects an explicit `options.persistence` override), mounts `express.raw({ type: '*/*', limit: '100kb' })` on `/api`, converts Express `Request` into a Web Standard `Request`, calls `engine.handleRequest(webRequest)`, and streams status, headers, and `ArrayBuffer` payload back to Express. `startServer` registers `app.locals.disposePersistence` on HTTP server close.
- **Database Auto-Selection (`.env`):** `DB_DRIVER=sqlite` (`SQLITE_PATH=./data/messenger.sqlite` via native `node:sqlite`), `DB_DRIVER=postgresql` (`DATABASE_URL` + `PG_SSL`), `DB_DRIVER=neon` (`DATABASE_URL`), or zero-config `memory` fallback.
- **Dev Mode (`npm run dev`):** attaches `vite.middlewares` (`appType: 'spa'`) after `/api`.
- **Production Mode (`npm start`):** serves static files from `dist/` and falls back non-API paths (`*`) to `dist/index.html`.

### B. Cloudflare Pages Functions (`functions/api/[[path]].ts` + `edgeDbAdapter.ts` + `r2StateStore.ts`)
```ts
export const onRequest: PagesFunction<CloudflarePagesEnv> = createPagesApiHandler();
```
- **Edge Storage Precedence:** `DB + APP_R2` (Cloudflare D1 primary + R2 mirror/failover -> `cloudflare-d1+r2`) -> `DB` (Cloudflare `D1Database` -> `cloudflare-d1`) -> `DATABASE_URL` (`@neondatabase/serverless` -> `postgresql`) -> `APP_R2` (`R2Bucket` -> `cloudflare-r2`) -> `APP_STATE_KV` (`KVNamespace` -> `cloudflare-kv`) -> `memory`.
- **Build-Time Auto-Provisioning (`scripts/cf-auto-provision.ts`):** When `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` are set in the build environment, `npm run build` / `npm run cf:build` automatically creates or reuses D1 (`messenger-db` + `migrations/0001_initial.sql`) and R2 (`messenger-clone-r2`) and injects their bindings into `wrangler.toml` and the Cloudflare Pages project.
- `public/_routes.json` sets `"include": ["/api/*"]`, keeping static assets off Worker compute.
- Compiled by `npm run cf:build` (`wrangler pages functions build --outdir=.wrangler/functions-dist`).

### C. Custom Test / In-Process Integration
Pass `fetchRandomUsers`, `initialAppConfig`, or `runtimeLabel` into `createApiEngine(options)` for deterministic isolated testing without binding TCP ports:

```ts
import { createApiEngine } from '../src/core/apiEngine';

const engine = createApiEngine({
  runtimeLabel: 'custom-harness',
  initialAppConfig: { profiles: { apiTimeoutMs: 1000 } },
  fetchRandomUsers: async () => ({ results: [] }),
});
```

---

## 2. Customizing `globalAsset/` Media & `windowsLight` Background

### Build-Time Static Copy (`vite.config.ts`)
The `copy-unbundled-src-assets` Vite build plugin recursively copies deployable media from `src/assets/` and `src/globalAsset/` into `dist/src/...` while automatically excluding `.ts`, `.tsx`, `.mts`, `.cts`, `.d.ts`, `.map`, `.md`, dotfiles (`.gitkeep`), empty directories, and `dist/assets/aistudio`.

### Automatic Local `bg.<ext>` Override for `windowsLight`
`src/trgpages/windowsLight.tsx` runs an eager Vite glob over:
```
/src/globalAsset/trgpages/windowsLight/{,photos/}bg.{webp,avif,png,jpg,jpeg,gif,svg}
```
- Drop any `bg.webp` (or `.avif`, `.png`, `.jpg`, `.jpeg`, `.gif`, `.svg`) inside `src/globalAsset/trgpages/windowsLight/` or `src/globalAsset/trgpages/windowsLight/photos/`.
- `resolveWindowsLightBackground()` selects local files by extension priority (`webp > avif > png > jpg > jpeg > gif > svg`, flagging `data-bg-source="globalAsset-builtin"`) and automatically falls back to `WINDOWS_LIGHT_FALLBACK_BG_URL` (`data-bg-source="remote-fallback"`) when none are present.

### Local Avatar Fallback Pool (`ChatsPage`)
12 verified JPEG portraits (`src/globalAsset/entryPages/ChatsPage/photos/avatars/girl-01.jpg`..`girl-12.jpg`) are exported via `CHATS_LOCAL_AVATAR_POOL` and consumed by both `profileGenerator.ts` (`fallbackAvatar`) and `<Avatar />`'s 3-stage `primary -> fallback -> initials` cascade.
