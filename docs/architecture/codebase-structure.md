# Codebase Structure & Isolation Boundaries

Verified layout of application source, edge functions, static config, and build artifacts.

---

## Directory Responsibilities

| Path | Role | Environment |
| :--- | :--- | :--- |
| `src/App.Config.ts` | Single source of truth for IDs, routing, popups, profiles, and patch validation | Shared (Browser + Node + Worker) |
| `src/main.tsx` | React 19 root mount wrapped in `<ErrorBoundary>` importing `src/index.css` | Browser |
| `src/App.tsx` | Root orchestrator: boot state, API hydration, `autoTrgRouting` timer, action dispatchers | Browser |
| `src/index.css` | Tailwind v4 (`@import "tailwindcss";`), `@theme` color tokens, `"Segoe UI"` font stack, custom scrollbars | Browser |
| `src/core/` | `apiEngine.ts` (Web Standard API), `pageManifest.ts` (manifest & array-hardened config validator), `db/{schema,sqlStateStore,nodeDbAdapter}.ts` (`db0` SQL persistence), `apiClient.ts` (fetch SDK), `workspaceStore.ts` (reducer), `config.ts`, `keyboard.ts` | Shared / Node (`nodeDbAdapter`) / Browser |
| `src/data/` | `mockChats.ts` (9 baseline chats & selectors), `profileGenerator.ts` (PRNG + `randomuser.me` parser/fallback) | Shared |
| `src/globalAsset/` | `index.ts` typed registry + page-scoped media folders (`entryPages/*`, `trgpages/*`) | Browser + Vite Build |
| `src/pages/{entry,trg}/<Folder>/` | Self-contained JSON-manifest page packages (`page.manifest.json`, `Page.tsx`, optional `assets/`) discovered by `npm run pages:sync` | Browser + Codegen |
| `src/generated/` | Auto-generated registries (`pages.manifest.gen.ts`, `pages.ui.gen.ts`) produced by `scripts/sync-pages.ts` — never edit manually | Shared / Browser |
| `src/runner/` | `entryRouting.tsx` (`EntryPageRenderer`) and `entryPopup.tsx` (`EntryPopup`, `buildEntryPopupConfig`) | Browser |
| `src/trgCore/` | `trgRouting.ts` (`buildTargetRegistry`, `TRG_PAGE_REGISTRY`, trigger resolver) and `TrgPageRenderer.tsx` | Browser |
| `src/entryPages/` | Thin compatibility re-export shims forwarding to `src/pages/entry/*/Page.tsx` (`ChatsPage.tsx`, `InstagramEntryPage.tsx`) | Browser |
| `src/trgpages/` | Thin compatibility re-export shims forwarding to `src/pages/trg/*/Page.tsx` (`SupportPage.tsx`, `windowsLight.tsx`) | Browser |
| `src/components/shared/` | Shared cross-page resilience and layout wrappers (`ErrorBoundary.tsx`, `MainLayout.tsx`) | Browser |
| `src/components/entryPages/<Page>/` | Page-isolated `{layout, sections, ui, entryPopup.tsx, page.config.tsx}` per entry page | Browser + Shared Pure Config |
| `src/components/trgpages/<Page>/` | Page-isolated `{sections, ui, trgPopup.tsx, backgroundResolver.ts, page.config.tsx}` per target page | Browser + Shared Pure Config |
| `scripts/` | Build/dev tooling scripts (`sync-pages.ts` manifest codegen, `cf-auto-provision.ts` idempotent Cloudflare D1/R2 build provisioner) and standalone `manageApp.test.ts` + `adminApp.test.ts` sandbox suites | Node.js Dev / Build / Test |
| `admin/` | Standalone zero-coupling **React 19 + Vite 8 + Tailwind CSS v4** Admin Control Center V2 (`package.json`, `vite.config.ts`, `wrangler.toml`, `CLOUDFLARE-DEPLOY.md`, `index.html`, `src/**`) served at `/admin/` in root Vite dev (from `admin/dist/`) and excluded from main `dist/` | Browser / Standalone |
| `manage/` | Dev-only (`NODE_ENV !== 'production'`) browser Page Manager (`index.html`, `app.js`, `zip.js`, `schema/`, `docs/`) — strictly isolated from `src/`, `server.ts`, `functions/`, `dist/`, `.wrangler/`, and exported ZIPs | Browser Dev Only |
| `functions/api/` | `[[path]].ts` catch-all `/api/*` route handler, `edgeDbAdapter.ts` (`D1` / `Neon`), `r2StateStore.ts` (`APP_R2`), and `kvStateStore.ts` (`APP_STATE_KV`) | Cloudflare Workers |
| `server.ts` | Express 4 HTTP adapter, `resolveNodePersistence()` multi-DB wiring, dev Vite middleware host, and production `dist/` static server | Node.js `>=22.12.0` |
| `public/` | Static pass-through files (`_routes.json`, `_headers`, internal `assets/aistudio/` ignored on build) | Vite Public Dir |

---

## Build Output Layout (`dist/`)

Running `npm run build` (`vite build`) produces clean static assets ready for Node static serving or Cloudflare Pages:
- `dist/index.html` — Bundled SPA entry point.
- `dist/assets/` — Compiled CSS (`@tailwindcss/vite`) and split JS chunks (`index-*.js`, `vendor-react-*.js`, `vendor-icons-*.js`).
- `dist/src/globalAsset/...` — Only deployable media (`ChatsPage/photos/logo.webp`, `ChatsPage/photos/avatars/girl-01..12.jpg`, `windowsLight/photos/{bg.png,logo.png,icon.svg,device.svg,shield.svg,lock.svg,close.svg,reopen.svg}`, plus any user-added media). `.ts`, `.tsx`, `.gitkeep`, `.md`, empty directories, and `dist/assets/aistudio/` are pruned by `copy-unbundled-src-assets` in `vite.config.ts`.
- `dist/_routes.json` & `dist/_headers` — Copied verbatim from `public/`.
