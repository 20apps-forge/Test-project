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
- `08_DATABASE_VERIFIED_BASELINE_FREEZE.md`: Prior post-`DATABASE-UPDATE` (`Option-01 db0`, `4/4` phases complete) baseline (`2026-12-03T10:52:00-08:00`, preserved for audit history; superseded by `09_*`).
- `09_PRE_PRODUCTION_AUDIT_BASELINE_FREEZE.md`: Prior pre-`PRODUCTION-READY-UPDATE` baseline (`2026-12-03T12:48:00-08:00`, preserved for audit history; superseded by `10_*`).
- `10_PRODUCTION_READY_VERIFIED_BASELINE_FREEZE.md`: **Active Authoritative Continuation Baseline** (`2026-12-03T13:58:00-08:00`) locking the completed `PRODUCTION-READY-UPDATE` (`Phase 01–06`, `18/18` findings `F-01`–`F-18` resolved, `65/65` tests passing across `13` suites).

## When To Use This Folder
- Read `10_PRODUCTION_READY_VERIFIED_BASELINE_FREEZE.md` **first** before planning or starting any future update or bugfix.
- Reference `00_BASELINE_FREEZE.md` only when checking historical HTML-import visual parity (`1440x900` Messenger view).
- Do **not** overwrite existing freeze snapshots when adding new features; log new changes in `../003-PHASE-COMPLETION-LOG.md` and `../PRODUCTION-READY-UPDATE/003-PHASE-COMPLETION-LOG.md`.
