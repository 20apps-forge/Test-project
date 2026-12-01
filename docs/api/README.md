# `docs/api/` — API & Module Reference

## 1. Why This Directory Exists
`docs/api/` contains the verified developer API reference for all public TypeScript modules, runtime factories, client SDK functions, React renderers, TypeScript interfaces, and HTTP/Cloudflare Edge endpoints in `messenger-clone`.

## 2. When to Use This Directory
- Integrating with the REST/Edge `/api/*` contract from frontend code or external tools.
- Calling `createApiEngine()`, `createApiApp()`, `createPagesApiHandler()`, `apiClient.ts`, `workspaceReducer()`, or `profileGenerator.ts` functions.
- Inspecting exact TypeScript interface signatures, parameter types, return unions, and error codes.

## 3. Update Instructions
1. Whenever any exported symbol, function parameter, HTTP route, status code, or TypeScript type changes in `src/`, `server.ts`, or `functions/`, update the matching `api/*.md` document immediately.
2. Document **only** actual verified exports—clearly distinguish public interfaces from internal implementation helpers.
3. Keep `MANIFEST.md` synchronized whenever files are added, renamed, or removed inside `docs/api/`.
