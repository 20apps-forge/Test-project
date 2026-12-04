# `notes/PRODUCTION-HARDENING-025-UPDATE/`

## Purpose
Central planning, Scope Lock, phase execution ledger, error-handling registry, actual implementation status, and exact `BEFORE -> AFTER` code patch specification for resolving all **20 verified findings (`AUDIT25-01`–`AUDIT25-20`)** documented in [`notes/025-FULL-PROJECT-DEEP-FORENSIC-AUDIT-REPORT.md`](../025-FULL-PROJECT-DEEP-FORENSIC-AUDIT-REPORT.md) starting from **Baseline 37** (`notes/BASELINE/37_PRE_PRODUCTION_HARDENING_025_BASELINE_FREEZE.md`).

## Usage & Rules
1. **Strict Scope Lock:** Only execute one approved phase at a time (`Phase 01` -> `Phase 02` -> `Phase 03` -> `Phase 04`). Never modify out-of-scope files, UI layouts, or unrelated features.
2. **Post-Phase Update Rule:** After finishing and verifying each phase, update:
   - `003-PHASE-COMPLETION-LOG.md`
   - `004-ERROR-HANDLING.md`
   - `005-ACTUAL-IMPLEMENTATION-STATUS.md`
   - `project/changelog/phase-and-update-logs.md` (and any touched `docs/` / `MANIFEST.md` files).
3. **Verification Gate:** Run `npm run pages:sync`, `npm run lint`, `npm test`, `npm run build`, `npm run build:admin`, and `npm run cf:build` on every phase boundary.
