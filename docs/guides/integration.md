# Integration Guide

How to run and integrate `apiEngine.ts`, local/Cloudflare adapters, and `src/globalAsset/` media hooks.

---

## 1. Dual Runtime Integration (`apiEngine.ts`)

`src/core/apiEngine.ts` uses zero Node.js built-ins so the exact same business logic runs in:

### A. Node.js + Express (`server.ts`)
`createApiApp(options)` mounts `express.raw({ type: '*/*', limit: '100kb' })` on `/api`, converts Express `Request` into a Web Standard `Request`, calls `engine.handleRequest(webRequest)`, and streams status, headers, and `ArrayBuffer` payload back to Express.
- Dev mode (`npm run dev`): attaches `vite.middlewares` (`appType: 'spa'`) after `/api`.
- Production mode (`npm start`): serves static files from `dist/` and falls back non-API paths (`*`) to `dist/index.html`.

### B. Cloudflare Pages Functions (`functions/api/[[path]].ts`)
```ts
export const onRequest: PagesFunction<CloudflarePagesEnv> = createPagesApiHandler();
```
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
