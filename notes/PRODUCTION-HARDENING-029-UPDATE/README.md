# `notes/PRODUCTION-HARDENING-029-UPDATE/` — Scope-Locked Production Update & Bugfix Plan

## Purpose
This directory holds the complete, **Baseline 42**-locked pre-implementation documentation for resolving all **14** verified production bugs (`BUG-01`–`BUG-14`) and **8** documentation/metadata mismatches (`DOC-01`–`DOC-08`) proven in [`notes/029-FULL-PROJECT-BACKEND-PUBLIC-MANAGE-FORENSIC-AUDIT-REPORT.md`](../029-FULL-PROJECT-BACKEND-PUBLIC-MANAGE-FORENSIC-AUDIT-REPORT.md), while keeping all **6** intentional read-only/demo public surfaces (`DEMO-01`–`DEMO-06`) preserved cleanly.

## Contents (`001`–`006` + Governance)
- `README.md` — Track rules, Baseline 42 contract, and execution discipline.
- `MANIFEST.md` — Inventory table of all files in this directory.
- `001-FORENSIC-AUDIT-AND-SCOPE-LOCK.md` — Complete verified bug/doc/demo tables matched 1:1 with Report `029` + strict **Per-Phase Scope Locks**.
- `002-PHASE-ROADMAP.md` — A–Z 4-phase implementation roadmap (`Phase 01` → `Phase 04`), dependency order, and acceptance tests.
- `003-PHASE-COMPLETION-LOG.md` — Clear live completion ledger showing completed vs remaining phases and exact Scope Lock audit proof.
- `004-ERROR-HANDLING.md` — Current verified error-handling guards across the stack plus exact new validation/timeout/fail-closed guards to add in Phases 01–04.
- `005-ACTUAL-IMPLEMENTATION-STATUS.md` — Ground-truth inventory of what works today (`Baseline 42`), what each phase adds/fixes, and permanent read-only demo boundaries.
- `006-EXACT-CODE-PATCH-SPEC.md` — Exact `file:line` references and concrete `BEFORE -> AFTER` code patch blueprints for `Phase 01`–`Phase 04`.

## Mandatory Execution Contract
1. **Locked Baseline:** Always check against [`Baseline 42`](../BASELINE/42_PRE_PRODUCTION_HARDENING_029_BASELINE_FREEZE.md).
2. **Sequential Phase Gate:** Execute **strictly one phase at a time** (`Phase 01` → `Phase 02` → `Phase 03` → `Phase 04`) after explicit user approval.
3. **Zero Scope Creep:** Modify **only** the `Allowed Files` declared in `001-FORENSIC-AUDIT-AND-SCOPE-LOCK.md` for the active phase. Leave all unrelated UI/features/files 100% untouched.
4. **Post-Phase Verification & Sync:** After each phase passes `npm run pages:sync && npm test && npm run lint && npm run build && npm run build:admin && npm run cf:build`, immediately update `003-PHASE-COMPLETION-LOG.md`, `004-ERROR-HANDLING.md`, `005-ACTUAL-IMPLEMENTATION-STATUS.md`, and `project/` / `docs/` per `/AGENTS.md`.
