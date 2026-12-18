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
- `26_PRODUCTION_HARDENING_020_VERIFIED_BASELINE_FREEZE.md` – `47_POST_CLOUDFLARE_AUTO_D1_R2_PROVISION_BASELINE_FREEZE.md`: Prior verified & pre-update historical freezes (see `MANIFEST.md` for full chronological inventory; all superseded by `48_*`).
- `48_FULL_FORENSIC_CONTINUATION_BASELINE_FREEZE.md`: Prior full-repository continuation baseline (`2026-12-05T00:23:00-08:00`, `607` source/doc files, `127/127` tests PASS across `16` suites; superseded by `49_*`).
- `49_PRE_ADMIN_SIDEBAR_EXACT_PAGE_NAME_BASELINE_FREEZE.md`: Prior pre-`ADMIN-SIDEBAR-EXACT-PAGE-NAME-UPDATE` baseline (`2026-12-05T02:08:00-08:00`, superseded by `50_*`).
- `50_POST_ADMIN_SIDEBAR_EXACT_PAGE_NAME_BASELINE_FREEZE.md` – `54_POST_CLOUDFLARE_BUILD_READINESS_BASELINE_FREEZE.md`: Prior verified production & pre-update historical freezes (`ADMIN-SIDEBAR-EXACT-PAGE-NAME-UPDATE`, `CLOUDFLARE-AUTO-D1-R2-PROVISION-UPDATE` Phases 03–04, and `CLOUDFLARE-BUILD-READINESS-UPDATE` Phases 01–03; see `MANIFEST.md` for full chronological inventory; all superseded by `55_*`).
- `55_FULL_FORENSIC_CONTINUATION_BASELINE_FREEZE.md`: Prior continuation baseline (`2026-12-15T07:40:00-08:00`, `129/129` tests PASS; superseded by `56_*`).
- `56_POST_CLOUDFLARE_D1_HEALTH_AND_MEMORY_BASELINE_FREEZE.md`: Prior continuation baseline (`2026-12-15T11:37:00-08:00`, `130/130` tests PASS; superseded by `57_*`).
- `57_POST_ADMIN_SIDEBAR_DROPDOWN_PRE_CONFIG_REORG_BASELINE_FREEZE.md`: Prior continuation & pre-`CONFIG-SEPARATION-UX-UPDATE` baseline (`2026-12-15T12:25:00-08:00`, `131/131` tests PASS; superseded by `58_*`).
- `58_POST_CONFIG_SEPARATION_UX_BASELINE_FREEZE.md`: Prior continuation baseline (`2026-12-15T13:10:00-08:00`, `134/134` tests PASS; superseded by `59_*`).
- `59_POST_POPUP_SETTINGS_HYBRID_BASELINE_FREEZE.md` – `63_USER_PORTAL_ADMIN_CONFIG_SYNC_BASELINE_FREEZE.md`: Prior verified continuation & pre-update historical freezes (`POPUP-SETTINGS-HYBRID-UPDATE`, `MANAGE-AND-PLATFORM-HARDENING-UPDATE`, `ADMIN-PANEL-AND-BACKEND-HARDENING-UPDATE`, and `USER-PORTAL-AND-ADMIN-CONFIG-SYNC-UPDATE`; see `MANIFEST.md` for full chronological inventory; all superseded by `64_*`).
- `64_CURRENT_FORENSIC_CONTINUATION_BASELINE_FREEZE.md`: Prior live-verified full-project continuation baseline (`2026-12-16`, `718` files, `157/157` tests PASS; superseded by `65_*`).
- `65_PRE_VID_OXO_01_ENTRY_PAGE_BASELINE_FREEZE.md`: **Active Authoritative Pre-Update Baseline** (`2026-12-18`) — 100% live-verified freeze matching `VID-OXO-01-ENTRY-PAGE-UPDATE` (`721` clean workspace files, `20` track SHA-256 anchors, `157/157` tests PASS across `16` suites, `0` TS errors, `0/3` phases implemented).

## When To Use This Folder
- Read `65_PRE_VID_OXO_01_ENTRY_PAGE_BASELINE_FREEZE.md` **first** before starting any future updates, audits, or bugfixes.
- Reference `00_BASELINE_FREEZE.md` only when checking historical HTML-import visual parity (`1440x900` Messenger view).
- Do **not** overwrite existing freeze snapshots when adding new features; log new changes in the active track's `003-PHASE-COMPLETION-LOG.md` and create a new numbered baseline freeze when locking a new milestone.
