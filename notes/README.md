# `notes/` — Development Planning, Audits & Phase Logs

## Why This Folder Exists
`notes/` holds **development-time** engineering artifacts used to keep updates structured, scope-locked, and regression-free across phases.

## When To Use `notes/`
1. **Before Starting Any Code Change:** Check `BASELINE/03_CURRENT_RESPONSIVE_BASELINE_FREEZE.md` (active baseline), `GLOBAL-APP-CONFIG-UPDATE/` (active 4-phase Global App Config & Unique Page ID plan), `USA-GIRLS-PROFILE-UPDATE/` (completed 5-phase hybrid USA girls profile plan), `BASELINE/00_BASELINE_FREEZE.md` (initial parity reference), and `002-PHASE-ROADMAP.md` to confirm Scope Lock and target files.
2. **During Development:** Log newly discovered edge cases or runtime error gaps in `004-ERROR-HANDLING.md`.
3. **After Completing a Step/Phase:** Append the verified completion record (files touched, Scope Lock result, test/lint/build/browser proof) to `003-PHASE-COMPLETION-LOG.md` and update `005-ACTUAL-IMPLEMENTATION-STATUS.md`.

## Update Rules
- Never mark a feature as working in `005-ACTUAL-IMPLEMENTATION-STATUS.md` without verifying it in source code and tests/browser.
- Keep `notes/MANIFEST.md` synchronized whenever files or subfolders are added under `notes/`.
