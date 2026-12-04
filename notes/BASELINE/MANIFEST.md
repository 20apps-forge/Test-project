# `notes/BASELINE/` — Directory Manifest

| Type | Name | Phase / Origin | Description |
| :--- | :--- | :--- | :--- |
| File | `README.md` | Governance Setup | Explains why the baseline freeze directory exists and which freeze file to reference. |
| File | `MANIFEST.md` | Governance Setup | Inventory of all files inside `notes/BASELINE/`. |
| File | `00_BASELINE_FREEZE.md` | Initial Baseline (`2026-12-01T05:11`) | Historical HTML-import snapshot (15 files, pre-Phase 01 visual parity reference). |
| File | `01_CURRENT_BASELINE_FREEZE.md` | Prior Baseline (`2026-12-01T06:57`) | Previous continuation snapshot (superseded by `02_VERIFIED_FORENSIC_BASELINE_FREEZE.md`). |
| File | `02_VERIFIED_FORENSIC_BASELINE_FREEZE.md` | Prior Baseline (`2026-12-01T07:22`) | Previous pre-responsive forensic baseline (superseded by `03_CURRENT_RESPONSIVE_BASELINE_FREEZE.md`). |
| File | `03_CURRENT_RESPONSIVE_BASELINE_FREEZE.md` | Prior Baseline (`2026-12-01T07:59`) | Previous responsive baseline (`154` files, `19/19` tests; superseded by `04_FULL_FORENSIC_BASELINE_FREEZE.md`). |
| File | `04_FULL_FORENSIC_BASELINE_FREEZE.md` | Prior Baseline (`2026-12-01T11:50`) | Prior pre-Cloudflare continuation baseline (`207` files, `38/38` tests; superseded by `05_CLOUDFLARE_DEV_DOCS_BASELINE_FREEZE.md`). |
| File | `05_CLOUDFLARE_DEV_DOCS_BASELINE_FREEZE.md` | Prior Baseline (`2026-12-03T06:31`) | Prior pre-hardening baseline (`237` files, `41/41` tests; superseded by `06_CLOUDFLARE_VERIFIED_BASELINE_FREEZE.md`). |
| File | `06_CLOUDFLARE_VERIFIED_BASELINE_FREEZE.md` | Prior Baseline (`2026-12-03T07:36`) | Prior post-`CLOUDFLARE-PRODUCTION-UPDATE` baseline (`261` files, `44/44` tests; superseded by `07_PAGE_CONFIG_VERIFIED_BASELINE_FREEZE.md`). |
| File | `07_PAGE_CONFIG_VERIFIED_BASELINE_FREEZE.md` | Prior Baseline (`2026-12-03T08:10`) | Prior post-`PAGE-CONFIG-UPDATE` baseline (`263` files, `50/50` tests; superseded by `08_DATABASE_VERIFIED_BASELINE_FREEZE.md`). |
| File | `08_DATABASE_VERIFIED_BASELINE_FREEZE.md` | Prior Baseline (`2026-12-03T10:52`) | Prior post-`DATABASE-UPDATE` baseline (`277` files, `58/58` tests across `13` suites; superseded by `09_PRE_PRODUCTION_AUDIT_BASELINE_FREEZE.md`). |
| File | `09_PRE_PRODUCTION_AUDIT_BASELINE_FREEZE.md` | Prior Baseline (`2026-12-03T12:48`) | Prior pre-`PRODUCTION-READY-UPDATE` baseline (`58/58` tests; superseded by `10_PRODUCTION_READY_VERIFIED_BASELINE_FREEZE.md`). |
| File | `10_PRODUCTION_READY_VERIFIED_BASELINE_FREEZE.md` | Prior Baseline (`2026-12-03T13:58`) | Prior production-hardened codebase (`65/65` tests, `F-01`–`F-18` resolved; superseded by `11_JSON_PAGE_MANAGER_VERIFIED_BASELINE_FREEZE.md`). |
| File | `11_JSON_PAGE_MANAGER_VERIFIED_BASELINE_FREEZE.md` | Prior Baseline (`2026-12-04T05:35`) | Prior post-`JSON-PAGE-MANAGER-UPDATE` baseline (`6/6` phases; superseded by `12_PRODUCTION_BUGFIX_VERIFIED_BASELINE_FREEZE.md`). |
| File | `12_PRODUCTION_BUGFIX_VERIFIED_BASELINE_FREEZE.md` | Prior Baseline (`2026-12-04T06:00`) | Prior post-`PRODUCTION-BUGFIX-UPDATE` baseline (`Phase 01–04`, `BUG-01`–`BUG-10` resolved; superseded by `13_*`). |
| File | `13_POST_PHASE_04_VERIFIED_BASELINE_FREEZE.md` | Prior Baseline (`2026-12-04T06:14`) | Pre-fix baseline locking `011-POST-PHASE-04-FORENSIC-AUDIT-REPORT.md` (`F-01`–`F-09`; superseded by `14_*`). |
| File | `14_POST_FIXES_VERIFIED_BASELINE_FREEZE.md` | Prior Baseline (`2026-12-04T06:21`) | Prior post-`POST-PHASE-04-PRODUCTION-FIXES` baseline (`3/3` phases, commit `47218bd5`; superseded by `15_*`). |
| File | `15_MANAGE_CLOUDFLARE_VERIFIED_BASELINE_FREEZE.md` | Prior Baseline (`2026-12-04T06:34`) | Prior baseline locking `POST-PHASE-04-PRODUCTION-FIXES` + standalone `manage/` (`commit 6af0bc38`; superseded by `16_*`). |
| File | `16_FINAL_POLISH_AND_MANAGE_PARITY_BASELINE_FREEZE.md` | Prior Baseline (`2026-12-04T06:48`) | Prior post-`FINAL-PRODUCTION-POLISH-UPDATE` baseline (`2/2` phases, commit `f7655115`; superseded by `17_*` & `18_*`). |
| File | `17_MANAGE_DOCS_AUDIT_BASELINE_FREEZE.md` | Prior Baseline (`2026-12-04T07:08`) | Prior pre-`MANAGE-DOCS-PARITY-UPDATE` baseline locking `MD-01`–`MD-04` (`016` audit; superseded by `18_*`). |
| File | `18_PRODUCTION_READY_BASELINE_FREEZE.md` | Prior Baseline (`2026-12-04T07:11`) | Prior post-`MANAGE-DOCS-PARITY-UPDATE` baseline (`1/1` phase, `MD-01`–`MD-04` resolved; superseded by `19_*`). |
| File | `19_PRE_MANAGE_FULL_PARITY_BASELINE_FREEZE.md` | Prior Baseline (`2026-12-03T17:38`) | Prior pre-`MANAGE-FULL-PARITY-UPDATE` baseline locking `MP-01`–`MP-05` (`017` audit; superseded by `20_*`). |
| File | `20_MANAGE_FULL_PARITY_VERIFIED_BASELINE_FREEZE.md` | Prior Baseline (`2026-12-03T17:53`) | Prior post-`MANAGE-FULL-PARITY-UPDATE` baseline (`2/2` phases, `MP-01`–`MP-05` resolved; superseded by `21_*`). |
| File | `21_PRE_AUDIT_018_HARDENING_BASELINE_FREEZE.md` | Prior Baseline (`2026-12-03T18:07`) | Prior pre-`POST-AUDIT-018-HARDENING-UPDATE` baseline locking `AUDIT-01`–`AUDIT-06` (`018` audit; superseded by `22_*`). |
| File | `22_POST_AUDIT_018_HARDENING_VERIFIED_BASELINE_FREEZE.md` | Prior Baseline (`2026-12-03T18:29`) | Prior post-`POST-AUDIT-018-HARDENING-UPDATE` baseline (`3/3` phases, `AUDIT-01`–`AUDIT-06` resolved; superseded by `23_*`). |
| File | `23_PRE_PROD_HARDENING_BASELINE_FREEZE.md` | Prior Baseline (`2026-12-03T18:40`) | Prior pre-`PRODUCTION-HARDENING-019-UPDATE` freeze locking `PROD-01`–`PROD-14` + `DEMO-06` (`019` audit; superseded by `24_*`). |
| File | `24_PRODUCTION_HARDENING_019_VERIFIED_BASELINE_FREEZE.md` | Prior Baseline (`2026-12-03T19:16`) | Prior post-`PRODUCTION-HARDENING-019-UPDATE` baseline (`4/4` phases, `PROD-01`–`PROD-14` + `DEMO-06` resolved, `90/90` tests across `16` files; superseded by `25_*`). |
| File | `25_PRE_AUDIT_020_HARDENING_BASELINE_FREEZE.md` | Prior Baseline (`2026-12-03T19:33`) | Prior pre-`PRODUCTION-HARDENING-020-UPDATE` freeze locking `AUDIT20-01`–`AUDIT20-17` (`020` audit; superseded by `26_*`). |
| File | `26_PRODUCTION_HARDENING_020_VERIFIED_BASELINE_FREEZE.md` | Prior Verified Baseline (`2026-12-04T01:17`) | Prior `Baseline 26`: post-`PRODUCTION-HARDENING-020-UPDATE` (`4/4` phases, `98/98` tests, `0` bugs). |
| File | `27_PRE_ADMIN_CONTROL_PANEL_BASELINE_FREEZE.md` | Prior Pre-Update Baseline (`2026-12-04T16:05`) | Prior pre-`ADMIN-CONTROL-PANEL-UPDATE` freeze locking commit `95a7148e` (superseded by `28_*`). |
| File | `28_ADMIN_CONTROL_PANEL_VERIFIED_BASELINE_FREEZE.md` | Prior Baseline (`2026-12-04T16:23`) | Prior post-`ADMIN-CONTROL-PANEL-UPDATE` baseline (`4/4` phases, `ADMIN-01`–`ADMIN-06` resolved; superseded by `29_*`). |
| File | `29_PRE_PUBLIC_READONLY_ADMIN_V2_BASELINE_FREEZE.md` | Prior Pre-Update Baseline (`2026-12-04T16:32`) | Prior pre-`PUBLIC-READONLY-ADMIN-V2-UPDATE` freeze (superseded by `30_*`). |
| File | `30_PUBLIC_READONLY_ADMIN_V2_BASELINE_FREEZE.md` | Prior Verified Baseline (`2026-12-04T16:58`) | Prior post-`PUBLIC-READONLY-ADMIN-V2-UPDATE` freeze (superseded by `31_*`). |
| File | `31_GITEA_GITHUB_SYNC_AND_LOCKFILE_HYGIENE_BASELINE_FREEZE.md` | Prior Verified Baseline (`2026-12-04T17:04`) | Synced Gitea + GitHub freeze (`92f3197`, `bun.lock` removed & unwanted lockfiles gitignored; superseded by `32_*`). |
| File | `32_PRE_ADMIN_V2_REACT_CLOUDFLARE_BASELINE_FREEZE.md` | Prior Pre-Update Baseline (`2026-12-04T18:02`) | Prior pre-`ADMIN-V2-REACT-CLOUDFLARE-UPDATE` freeze (`92f3197`; superseded by `33_*`). |
| File | `33_ADMIN_V2_REACT_CLOUDFLARE_BASELINE_FREEZE.md` | Prior Verified Baseline (`2026-12-04T18:11`) | Prior post-`ADMIN-V2-REACT-CLOUDFLARE-UPDATE` freeze (superseded by `34_*`). |
| File | `34_FULL_FORENSIC_VERIFIED_BASELINE_FREEZE.md` | Prior Verified Baseline (`2026-12-04T18:20`) | Prior full-project forensic freeze (`5fecde7`; superseded by `35_*`). |
| File | `35_PRE_PRODUCTION_HARDENING_024_BASELINE_FREEZE.md` | Prior Pre-Update Baseline (`2026-12-04T18:30`) | Pre-`PRODUCTION-HARDENING-024-UPDATE` freeze (`7949e78`, matching `024-FULL-PRODUCTION-FORENSIC-AUDIT-REPORT.md`; superseded by `36_*`). |
| File | `36_POST_PRODUCTION_HARDENING_024_BASELINE_FREEZE.md` | Prior Verified Baseline (`2026-12-04T18:48`) | Prior post-`PRODUCTION-HARDENING-024-UPDATE` freeze (`4/4` phases completed; superseded by `37_*`). |
| File | `37_PRE_PRODUCTION_HARDENING_025_BASELINE_FREEZE.md` | **Active Pre-Update Baseline (`2026-12-04`)** | **Active pre-`PRODUCTION-HARDENING-025-UPDATE` freeze** matched 1:1 against `025-FULL-PROJECT-DEEP-FORENSIC-AUDIT-REPORT.md` (`AUDIT25-01`–`AUDIT25-20`). |
