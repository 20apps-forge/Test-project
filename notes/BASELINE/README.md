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
- `10_PRODUCTION_READY_VERIFIED_BASELINE_FREEZE.md`: Prior continuation baseline (`2026-12-03T13:58:00-08:00`, superseded by `11_*`–`19_*`).
- `18_PRODUCTION_READY_BASELINE_FREEZE.md`: Prior post-`MANAGE-DOCS-PARITY-UPDATE` baseline (`2026-12-04T07:11:41+06:00`, superseded by `19_*`).
- `19_PRE_MANAGE_FULL_PARITY_BASELINE_FREEZE.md`: Prior pre-`MANAGE-FULL-PARITY-UPDATE` baseline (`2026-12-03T17:38:00-08:00`, superseded by `20_*`).
- `20_MANAGE_FULL_PARITY_VERIFIED_BASELINE_FREEZE.md`: Prior post-`MANAGE-FULL-PARITY-UPDATE` baseline (`2026-12-03T17:53:00-08:00`, superseded by `21_*`).
- `21_PRE_AUDIT_018_HARDENING_BASELINE_FREEZE.md`: Prior pre-`POST-AUDIT-018-HARDENING-UPDATE` baseline (`2026-12-03T18:07:00-08:00`, superseded by `22_*`).
- `22_POST_AUDIT_018_HARDENING_VERIFIED_BASELINE_FREEZE.md`: Prior post-`POST-AUDIT-018-HARDENING-UPDATE` baseline (`2026-12-03T18:29:00-08:00`, superseded by `23_*`).
- `23_PRE_PROD_HARDENING_BASELINE_FREEZE.md`: Prior pre-`PRODUCTION-HARDENING-019-UPDATE` baseline (`2026-12-03T18:40:00-08:00`, superseded by `24_*`).
- `24_PRODUCTION_HARDENING_019_VERIFIED_BASELINE_FREEZE.md`: Prior post-`PRODUCTION-HARDENING-019-UPDATE` baseline (`2026-12-03T19:16:00-08:00`, superseded by `25_*`).
- `25_PRE_AUDIT_020_HARDENING_BASELINE_FREEZE.md`: Prior pre-`PRODUCTION-HARDENING-020-UPDATE` baseline (`2026-12-03T19:33:00-08:00`, superseded by `26_*`).
- `26_PRODUCTION_HARDENING_020_VERIFIED_BASELINE_FREEZE.md` – `38_PRE_PRODUCTION_HARDENING_026_BASELINE_FREEZE.md`: Prior verified & pre-update historical freezes (see `MANIFEST.md` for full chronological inventory; all superseded by `39_*`).
- `39_POST_PRODUCTION_HARDENING_026_BASELINE_FREEZE.md`: **Active Authoritative Verified Production Baseline** (`2026-12-04T08:51:46-08:00`) freezing the live-verified post-`PRODUCTION-HARDENING-026-UPDATE` (`4/4` phases, `AUDIT26-01`–`AUDIT26-16` & `DOC26-01`–`DOC26-08` resolved) repository (`112/112` tests PASS, `0` TS lint errors, `0` root & admin prod audit vulns, clean Vite + Admin V2 + Cloudflare Worker builds, Playwright verified).

## When To Use This Folder
- Read `39_POST_PRODUCTION_HARDENING_026_BASELINE_FREEZE.md` **first** before planning any future updates or audits.
- Reference `00_BASELINE_FREEZE.md` only when checking historical HTML-import visual parity (`1440x900` Messenger view).
- Do **not** overwrite existing freeze snapshots when adding new features; log new changes in the active track's `003-PHASE-COMPLETION-LOG.md` and create a new numbered baseline freeze when locking a new milestone.
