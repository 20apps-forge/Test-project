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
| File | `05_CLOUDFLARE_DEV_DOCS_BASELINE_FREEZE.md` | **Active Baseline (`2026-12-03T06:31`)** | **Active authoritative continuation baseline**: `237` trackable files, Web Standard `apiEngine.ts` + Cloudflare Pages Functions base, `48`-file Developer Docs `docs/`, `41/41` passing tests, `0`-error dual lint, `npm run cf:build` verified (`22` dist files, `61,623 B` Worker), and baseline-matched gaps for `CLOUDFLARE-PRODUCTION-UPDATE/`. |
