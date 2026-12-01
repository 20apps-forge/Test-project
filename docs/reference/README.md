# `docs/reference/` — Technical Specifications & Compatibility

## 1. Why This Directory Exists
`docs/reference/` provides exhaustive key-by-key tables for configuration files, environment variables, package dependencies, runtime compatibility constraints, known limitations, and project terminology.

## 2. When to Use This Directory
- Checking exact valid types, bounds, and defaults for `src/App.Config.ts`, `wrangler.toml`, `_routes.json`, `_headers`, and `.env.example`.
- Auditing `package.json` dependency constraints, overrides, and platform/browser support.
- Looking up project-specific domain terms (`entryPages`, `trgpages`, `NoticeModel`, etc.).

## 3. Update Instructions
1. Keep every config key, constraint, version, and dependency entry matched strictly to `package.json`, `src/App.Config.ts`, `tsconfig.json`, `functions/tsconfig.json`, and `wrangler.toml`.
2. Update `MANIFEST.md` whenever files are added, renamed, or deleted inside `docs/reference/`.
