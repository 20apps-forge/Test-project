# `notes/PRODUCTION-HARDENING-026-UPDATE/` — Scope-Locked Production Hardening Plan

## Purpose
This directory contains the complete, Baseline 38-locked forensic audit, Scope Locks, 4-phase A–Z implementation roadmap, phase completion ledger, error-handling registry, actual implementation status tracker, and exact `BEFORE -> AFTER` code patch specification for resolving all **16** verified production bugs/safeguard gaps (`AUDIT26-01`–`AUDIT26-16`) and **8** documentation/UI-copy mismatches (`DOC26-01`–`DOC26-08`) proven in [`notes/026-POST-HARDENING-025-FULL-PROJECT-FORENSIC-AUDIT-REPORT.md`](../026-POST-HARDENING-025-FULL-PROJECT-FORENSIC-AUDIT-REPORT.md).

## Mandatory Execution Rules
1. **Baseline Reference:** Always verify against [`notes/BASELINE/38_PRE_PRODUCTION_HARDENING_026_BASELINE_FREEZE.md`](../BASELINE/38_PRE_PRODUCTION_HARDENING_026_BASELINE_FREEZE.md).
2. **Strict Phase Order:** Execute sequentially `Phase 01` → `Phase 02` → `Phase 03` → `Phase 04` only after explicit user approval of each phase.
3. **Strict Scope Lock:** Touch **only** files listed under the active phase's `Allowed Files` table in `001-FORENSIC-AUDIT-AND-SCOPE-LOCK.md` and `006-EXACT-CODE-PATCH-SPEC.md`. Zero unrelated refactors or UI redesigns.
4. **Post-Phase Ledger Sync:** Immediately after verifying each phase (`npm run pages:sync && npm run lint && npm test && npm run build && npm run build:admin && npm run cf:build`), update:
   - `003-PHASE-COMPLETION-LOG.md`
   - `004-ERROR-HANDLING.md`
   - `005-ACTUAL-IMPLEMENTATION-STATUS.md`
   - `project/changelog/phase-and-update-logs.md` (and any touched `docs/`/`project/` files per `AGENTS.md`).
