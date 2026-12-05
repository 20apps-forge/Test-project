# `notes/ADMIN-V2-UI-UX-UPDATE/` — Admin Panel UI/UX Hardening & Redesign Track

## Why This Directory Exists
Tracks the complete pre-implementation forensic audit, strict UI/UX Scope Lock, 3-phase implementation roadmap, live completion log, error-handling registry, actual implementation status, and exact `BEFORE -> AFTER` code patch specification for fixing all **7 verified UI/UX findings (`UIUX-01`–`UIUX-07`)** in the standalone Admin Control Center (`admin/`).

## Locked Pre-Update Baseline
- **Baseline:** [`Baseline 39`](../BASELINE/39_POST_PRODUCTION_HARDENING_026_BASELINE_FREEZE.md) (`2026-12-04`)
- **Origin Forensic Audit:** [`027-ADMIN-V2-UI-UX-FORENSIC-AUDIT-REPORT.md`](../027-ADMIN-V2-UI-UX-FORENSIC-AUDIT-REPORT.md)

## When & How To Update
- Before executing any phase, verify the user's explicit phase approval and inspect the exact **Scope Lock** in `001-FORENSIC-AUDIT-AND-SCOPE-LOCK.md` and patch spec in `006-EXACT-CODE-PATCH-SPEC.md`.
- Immediately after completing and verifying each phase (`lint`, `test`, `build`, `build:admin`, `cf:build`, plus Playwright browser check on visual phases), update `003-PHASE-COMPLETION-LOG.md`, `004-ERROR-HANDLING.md`, `005-ACTUAL-IMPLEMENTATION-STATUS.md`, and `project/changelog/phase-and-update-logs.md`.
- Update `MANIFEST.md` whenever any file in this directory is added or renamed.
