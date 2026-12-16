# `notes/USER-PORTAL-AND-ADMIN-CONFIG-SYNC-UPDATE/` — Scope-Locked Update Track

## Purpose
This directory holds the complete pre-implementation forensic Scope Lock, 2-phase roadmap, completion ledger, error-handling spec, actual implementation status tracker, and verbatim `BEFORE -> AFTER` code patch reference for resolving all **9 verified User Portal ↔ Admin Portal config sync findings (`SYNC-01`–`SYNC-09`)** identified in `notes/036-USER-PORTAL-AND-ADMIN-CONFIG-SYNC-FINAL-FORENSIC-AUDIT-REPORT.md` and frozen at **Baseline 63** (`notes/BASELINE/63_USER_PORTAL_ADMIN_CONFIG_SYNC_BASELINE_FREEZE.md`).

## When to Use
- **Before implementing Phase 01 or Phase 02:** Read `001-FORENSIC-AUDIT-AND-SCOPE-LOCK.md`, `002-PHASE-ROADMAP.md`, and `006-EXACT-CODE-PATCH-SPEC.md`.
- **Immediately after completing each phase:** Update `003-PHASE-COMPLETION-LOG.md`, `004-ERROR-HANDLING.md`, `005-ACTUAL-IMPLEMENTATION-STATUS.md`, and root `MEMORY.md` with verified test/build outputs.

## Update Rules
- Never modify files outside the active phase's **Allowed Files** Scope Lock.
- Keep `MANIFEST.md` updated whenever any file inside this folder is added or renamed.
