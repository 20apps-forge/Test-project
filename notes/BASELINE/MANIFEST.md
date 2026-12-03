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
| File | `08_DATABASE_VERIFIED_BASELINE_FREEZE.md` | **Active Baseline (`2026-12-03T10:52`)** | **Active authoritative continuation baseline**: post-`DATABASE-UPDATE` (`Option-01 db0`, `4/4` complete), `277` pre-freeze files (`2,857,260 B`), `58/58` tests (`13` suites), `0`-error dual lint, `npm run cf:build` verified (`22` `dist/` files, `357,740 B` Worker, `0` `node:`/`react`), live Express (`memory` + `sqlite`) & Wrangler (`cloudflare-d1`) probes, `19/19` governed dirs with `0` broken links. |
