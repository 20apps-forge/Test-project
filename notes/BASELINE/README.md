# `notes/BASELINE/` — Baseline Freeze Records

## Why This Folder Exists
Stores immutable reference snapshots of verified project baselines:
- `00_BASELINE_FREEZE.md`: Historical snapshot from the initial HTML-to-React import (`2026-12-01T05:11:49-08:00`, preserved for Messenger desktop parity).
- `01_CURRENT_BASELINE_FREEZE.md`: Prior continuation baseline (`2026-12-01T06:57:08-08:00`, preserved for audit history; superseded by `02_*`).
- `02_VERIFIED_FORENSIC_BASELINE_FREEZE.md`: Prior pre-responsive forensic baseline (`2026-12-01T07:22:00-08:00`, preserved for audit history; superseded by `03_*`).
- `03_CURRENT_RESPONSIVE_BASELINE_FREEZE.md`: Prior responsive baseline (`2026-12-01T07:59:00-08:00`, preserved for audit history; superseded by `04_*`).
- `04_FULL_FORENSIC_BASELINE_FREEZE.md`: **Active Authoritative Continuation Baseline** (`2026-12-01T11:50:00-08:00`) incorporating the complete verified `207`-file forensic inventory, `src/App.Config.ts` schema (`autoTrgRouting`, `autoShowDelayMs`, unique Page IDs), USA Girls Profile Engine, per-page `entryPopup.tsx`/`trgPopup.tsx`, `windowsLight` compact responsive target page, `ChatsPage`-isolated `TopNav`, `28`-action store & `12`-route Express API contracts, verified code/build gaps, and live `38/38` test + `586ms` build + `8/8` production probe proof.

## When To Use This Folder
- Read `04_FULL_FORENSIC_BASELINE_FREEZE.md` **first** before planning or starting any new feature, fix, or refactor from this state.
- Reference `00_BASELINE_FREEZE.md` only when checking historical HTML-import visual parity (`1440x900` Messenger view).
- Do **not** overwrite existing freeze snapshots when adding new features; log new changes in `../003-PHASE-COMPLETION-LOG.md` (or create a sequential `05_*` freeze only when explicitly requested).
