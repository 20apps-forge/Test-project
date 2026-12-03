# `notes/` — Directory Manifest

| Type | Name | Phase / Origin | Description |
| :--- | :--- | :--- | :--- |
| File | `README.md` | Governance Setup | Purpose, usage timing, and update instructions for `notes/`. |
| File | `MANIFEST.md` | Governance Setup | Inventory of all files and subdirectories inside `notes/`. |
| Subfolder | `BASELINE/` | Baseline Freeze | Immutable baseline snapshots (`00_*` historical, `01_*`–`07_*` prior, and `08_DATABASE_VERIFIED_BASELINE_FREEZE.md` **active authoritative baseline**). |
| Subfolder | `DATABASE-UPDATE/` | Completed (`Phase 01–04`) | Complete forensic audit (`001`), 4-phase Scope-Locked roadmap (`002`), completion ledger (`003`), error registry (`004`), actual status (`005`), and exact code/SQL patch spec (`006`) for **Option-01 (`db0`: SQLite + PostgreSQL + Cloudflare D1 + KV fallback)** (`4/4` completed). |
| Subfolder | `PAGE-CONFIG-UPDATE/` | Completed (`Phase 01–04`) | Complete pre-implementation forensic audit (`001`), 4-phase Scope-Locked roadmap (`002`), completion ledger (`003`), error registry (`004`), actual status (`005`), and exact code patch spec (`006`) for per-page `page.config.tsx` modules (`4/4` completed). |
| Subfolder | `CLOUDFLARE-PRODUCTION-UPDATE/` | Completed (`Phase 01–04`) | Complete pre-implementation forensic audit (`001`), 4-phase Scope-Locked roadmap (`002`), completion ledger (`003`), error registry (`004`), actual status (`005`), and exact code patch spec (`006`) for Cloudflare production hardening (`4/4` completed). |
| Subfolder | `USA-GIRLS-PROFILE-UPDATE/` | Completed (`Phase 01–05`) | Complete pre-implementation forensic audit (`001`), 5-phase Scope-Locked roadmap (`002`), phase log (`003`), 3-layer error handling (`004`), actual status (`005`), and exact code patch spec (`006`) for Hybrid USA Girls Profile Engine. |
| Subfolder | `GLOBAL-APP-CONFIG-UPDATE/` | Completed (`Phase 01–04`) | Forensic audit (`001`), 4-phase Scope-Locked roadmap (`002`), and completion log (`003`) for Unique Page IDs, Database-ready `src/App.Config.ts`, `TrgPageRenderer`, and `/api/config`. |
| File | `001-FORENSIC-AUDIT-REPORT.md` | Pre-Phase 01 | Source-verified bug audit and security/resilience findings before refactoring. |
| File | `002-PHASE-ROADMAP.md` | Pre-Phase 01 | Phased migration & bugfix roadmap (`Phase 01` to `Phase 06`) with Scope Locks. |
| File | `003-PHASE-COMPLETION-LOG.md` | Ongoing (`Phase 01–06`+) | Chronological log of completed phases, files modified, and test/browser proof. |
| File | `004-ERROR-HANDLING.md` | Ongoing (`Phase 01–05`) | Registry of implemented error handling and pending resilience tasks. |
| File | `005-ACTUAL-IMPLEMENTATION-STATUS.md` | Ongoing (`Phase 01–06`+) | Ground-truth tracker of actually working features vs static/pending items. |
| File | `006-ARCHITECTURE-AND-UI-SPEC.md` | Pre-Phase 01 | Express + Vite full-stack architecture and `src/components/ui/` design contract. |
| File | `006-CLOUDFLARE-PAGES-SETUP.md` | Cloudflare Setup | Scope Lock, artifact inventory, and forensic audit proof for Cloudflare Pages & Functions readiness. |
| File | `007-DEVELOPER-DOCS-AUDIT.md` | Developer Docs Engine | Forensic developer documentation audit & `docs/` restructuring scope log. |
| File | `008-CLOUDFLARE-FORENSIC-AUDIT-AND-UPDATE-PLAN.md` | Cloudflare Hardening Plan | Source-verified full app + Cloudflare Pages & Functions forensic audit, exact proof of gaps/mismatches, Scope Lock, and bilingual (EN + BN) 4-phase update plan (awaiting approval). |
