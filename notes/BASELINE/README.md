# `notes/BASELINE/` — Baseline Freeze Records

## Why This Folder Exists
Stores immutable reference snapshots of verified project baselines:
- `00_BASELINE_FREEZE.md`: Historical snapshot from the initial HTML-to-React import (`2026-12-01T05:11:49-08:00`, preserved for Messenger desktop parity).
- `01_CURRENT_BASELINE_FREEZE.md`: Prior continuation baseline (`2026-12-01T06:57:08-08:00`, preserved for audit history; superseded by `02_*`).
- `02_VERIFIED_FORENSIC_BASELINE_FREEZE.md`: Prior pre-responsive forensic baseline (`2026-12-01T07:22:00-08:00`, preserved for audit history; superseded by `03_*`).
- `03_CURRENT_RESPONSIVE_BASELINE_FREEZE.md`: Prior responsive baseline (`2026-12-01T07:59:00-08:00`, preserved for audit history; superseded by `04_*`).
- `04_FULL_FORENSIC_BASELINE_FREEZE.md`: Prior continuation baseline (`2026-12-01T11:50:00-08:00`, preserved for audit history; superseded by `05_*`).
- `05_CLOUDFLARE_DEV_DOCS_BASELINE_FREEZE.md`: Prior Cloudflare base + Developer Docs baseline (`2026-12-03T06:31:00-08:00`, preserved for audit history; superseded by `06_*`).
- `06_CLOUDFLARE_VERIFIED_BASELINE_FREEZE.md`: Prior Cloudflare verified baseline (`2026-12-03T07:36:00-08:00`, preserved for audit history; superseded by `07_*`).
- `07_PAGE_CONFIG_VERIFIED_BASELINE_FREEZE.md`: Prior `PAGE-CONFIG-UPDATE` baseline (`2026-12-03T08:10:00-08:00`, preserved for audit history; superseded by `08_*`).
- `08_DATABASE_VERIFIED_BASELINE_FREEZE.md`: **Active Authoritative Continuation Baseline** (`2026-12-03T10:52:00-08:00`) frozen after `DATABASE-UPDATE` (`Option-01 db0`, `4/4` phases complete), incorporating normalized `db0` multi-DB SQLite (`node:sqlite`), PostgreSQL (`pg`), Neon, Cloudflare D1, Cloudflare KV & `memory` support, storage telemetry (`formatRuntimeDisplay()`), `58/58` passing tests (`13` suites), `0`-error dual lint, `npm run cf:build` verified (`22` `dist/` files, `357,740 B` Worker, `0` `node:`/`react`), `bun audit` `0` vulnerabilities, and live Express + Wrangler HTTP/Playwright E2E verification.

## When To Use This Folder
- Read `08_DATABASE_VERIFIED_BASELINE_FREEZE.md` **first** before planning or starting any new feature, fix, or refactor from this state.
- Reference `00_BASELINE_FREEZE.md` only when checking historical HTML-import visual parity (`1440x900` Messenger view).
- Do **not** overwrite existing freeze snapshots when adding new features; log new changes in `../003-PHASE-COMPLETION-LOG.md` (or create a sequential `09_*` freeze only when explicitly requested).
