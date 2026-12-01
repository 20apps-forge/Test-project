# `notes/BASELINE/` — Baseline Freeze Records

## Why This Folder Exists
Stores immutable reference snapshots of verified project baselines:
- `00_BASELINE_FREEZE.md`: Historical snapshot from the initial HTML-to-React import (`2026-12-01T05:11:49-08:00`, preserved for Messenger desktop parity).
- `01_CURRENT_BASELINE_FREEZE.md`: **Active Authoritative Continuation Baseline** (`2026-12-01T06:57:08-08:00`) capturing the completed Express API, `entryPages/`, `trgpages/`, `runner/`, `trgCore/`, `globalAsset/`, page-isolated `src/components/`, and 19/19 verified tests.

## When To Use This Folder
- Read `01_CURRENT_BASELINE_FREEZE.md` **first** before planning or starting any new feature, fix, or refactor from this state.
- Reference `00_BASELINE_FREEZE.md` only when checking historical HTML-import visual parity (`1440x900` Messenger view).
- Do **not** overwrite existing freeze snapshots when adding new features; log new changes in `../003-PHASE-COMPLETION-LOG.md` (or create a sequential `02_*` freeze only when explicitly requested).
