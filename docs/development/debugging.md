# Debugging & Diagnostics Guide

---

## 1. Triple TypeScript Checking (`tsconfig.json` vs `functions/tsconfig.json` vs `admin/tsconfig.json`)

- Frontend and Express files compile under root `tsconfig.json` (which includes DOM + Vite types and explicitly excludes `functions/`).
- Cloudflare Pages Functions compile under `functions/tsconfig.json` (`strict: true`, `@cloudflare/workers-types`, no DOM lib).
- Standalone Admin Control Center V2 compiles under `admin/tsconfig.json`.
- Always run `npm run lint` (not bare `tsc --noEmit`) when editing `src/App.Config.ts`, `src/core/apiEngine.ts`, or `src/data/*`, because both app and functions tsconfigs import those shared modules.

---

## 2. Debugging `apiEngine` & Cloudflare Worker Purity

`src/core/apiEngine.ts` must stay strictly free of `node:*` imports (`node:fs`, `node:path`, `node:http`). If a `node:*` import enters `apiEngine.ts` or its transitive imports, `npm run cf:build` (`wrangler pages functions build`) will fail or emit Node compatibility errors.

---

## 3. Verifying Profile & Background Asset Fallbacks

- **Profile source telemetry in `POST /api/admin/chats/profiles`:** Inspect `profileConfig.sourceUsed` in the JSON response (`'randomuser-api'`, `'builtin-local'`, `'builtin-fallback'`, or `'baseline-default'`). If `mode: 'auto'` falls back unexpectedly, test outbound HTTPS connectivity or raise `profiles.apiTimeoutMs` (`500..60000`).
- **Avatar 3-stage fallback:** Inspect rendered `<img src>` vs initials fallback in `ChatsPage/ui/Avatar.tsx`. Missing or failing primary URLs transition synchronously to `fallbackSrc` (`/src/globalAsset/.../girl-*.jpg`) before rendering 2-letter initials.
- **`windowsLight` background source:** Check `data-bg-source` on `<main data-trg-page-id="windows-light-page">`: `'globalAsset-builtin'` indicates a matched `bg.<ext>` local asset; `'remote-fallback'` indicates the fallback URL.

---

## 4. Inspecting `dist/` After Build

Run `npm run cf:build` and inspect `dist/`:
- Confirm `dist/src/globalAsset/entryPages/ChatsPage/photos/avatars/` contains `girl-01..12.jpg` and `logo.webp`.
- Confirm zero `.ts`, `.tsx`, `.gitkeep`, or `dist/assets/aistudio/` artifacts leaked into `dist/`.
