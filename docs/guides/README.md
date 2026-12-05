# `docs/guides/` — Developer Usage & Integration Guides

## 1. Why This Directory Exists
`docs/guides/` provides practical engineering guides for calling the client SDK, dispatching reducer actions, extending `entryPages/` and `trgpages/`, configuring `src/App.Config.ts`, and embedding or deploying the dual Express / Cloudflare Pages runtime.

## 2. When to Use This Directory
- Learning standard usage patterns (`apiClient.ts`, `workspaceReducer`, chat filtering, profile switching).
- Extending the application with new Entry Pages, Target Pages, popups, or notice models while preserving page isolation.
- Updating runtime configuration via `src/App.Config.ts`, URL query parameters, or `PATCH /api/admin/config`.
- Embedding `createApiEngine()` into custom HTTP runtimes or customizing `globalAsset` media overrides.
- Deploying all 3 project surfaces (`messenger-clone`, `messenger-clone-admin`, `page-manager`) to Cloudflare Pages & Functions (`cloudflare-deployment.md`).

## 3. Update Instructions
1. Keep code examples strictly aligned with verified module exports and behavior in `src/`, `server.ts`, and `functions/`.
2. Do not describe planned database or auth integrations as implemented.
3. Update `MANIFEST.md` whenever guides are added, renamed, or removed.
