# `docs/development/` — Contributor & Release Workflows

## 1. Why This Directory Exists
`docs/development/` documents local development setup, the `tsx` + `node:test` testing harness, debugging checklists, repository contribution rules, and production / Cloudflare Pages build workflows.

## 2. When to Use This Directory
- Setting up a local workstation or running dev/production/Wrangler emulation servers.
- Running or adding tests across `src/**/*.test.ts`, `server.test.ts`, and `functions/**/*.test.ts`.
- Diagnosing dual-tsconfig lint failures, asset packaging issues, or Edge worker incompatibilities.
- Preparing builds with `npm run build` or `npm run cf:build`.

## 3. Update Instructions
1. Update `testing.md` whenever test files or scripts change in `package.json`.
2. Update `contributing.md` and `release-process.md` if `/AGENTS.md` architecture rules or Cloudflare build steps change.
3. Keep `MANIFEST.md` synchronized with all files inside `docs/development/`.
