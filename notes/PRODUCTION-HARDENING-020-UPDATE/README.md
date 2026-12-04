# `notes/PRODUCTION-HARDENING-020-UPDATE/` — Scope-Locked Production Hardening Plan (`AUDIT20`)

## Purpose
This folder holds the complete, Scope-Locked engineering planning, tracking, error-handling, implementation-status, and exact `BEFORE -> AFTER` code patch documentation for resolving all **17 verified findings (`AUDIT20-01`–`AUDIT20-17`)** from `notes/020-POST-BASELINE-24-FULL-PRODUCTION-FORENSIC-AUDIT-REPORT.md`.

## Authoritative Anchors
- **Frozen Pre-Update Baseline:** `Baseline 25` (`notes/BASELINE/25_PRE_AUDIT_020_HARDENING_BASELINE_FREEZE.md`)
- **Verified Forensic Audit Source:** `notes/020-POST-BASELINE-24-FULL-PRODUCTION-FORENSIC-AUDIT-REPORT.md`
- **Total Phases:** `4` sequential Scope-Locked phases (`Phase 01` → `Phase 04`)

## Mandatory Execution Rules
1. **One Phase at a Time:** Implement strictly one approved phase per turn (`Phase 01` → `Phase 02` → `Phase 03` → `Phase 04`). Never implement future phases early.
2. **Strict Scope Lock:** Touch ONLY the exact files authorized for the active phase in `001-FORENSIC-AUDIT-AND-SCOPE-LOCK.md` and `006-EXACT-CODE-PATCH-SPEC.md`. All other features, layouts, UI components, and API contracts MUST remain 100% unchanged.
3. **Mandatory Verification Gate:** After every phase, run `npm run pages:sync`, `npm test`, `npm run lint`, `npm run build`, and `npm run cf:build` (plus browser verification on UI phases).
4. **Mandatory Ledger & Repo Sync:** Immediately after each phase completes, update `003-PHASE-COMPLETION-LOG.md`, `004-ERROR-HANDLING.md`, `005-ACTUAL-IMPLEMENTATION-STATUS.md`, root `notes/003-PHASE-COMPLETION-LOG.md`, `notes/004-ERROR-HANDLING.md`, `notes/005-ACTUAL-IMPLEMENTATION-STATUS.md`, and `project/changelog/phase-and-update-logs.md`.
