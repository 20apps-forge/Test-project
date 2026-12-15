# `notes/POPUP-SETTINGS-HYBRID-UPDATE/`

## Why This Folder Exists
Houses the **Baseline 58-locked** pre-implementation forensic audit, A–Z 4-phase Scope-Locked roadmap, phase completion ledger, error-handling registry, actual implementation status matrix, and exact `BEFORE -> AFTER` code patch specification for **`POPUP-SETTINGS-HYBRID-UPDATE`** — implementing safe, compact **Hybrid Popup Settings** (Global Shared Popup UX Defaults + Per-Page `windowsLight` Target Popup controls) with zero breaking changes to existing API/DB contracts or public read-only guarantees.

## When To Use This Folder
- Read [`001-FORENSIC-AUDIT-REPORT.md`](./001-FORENSIC-AUDIT-REPORT.md) and [`002-PHASE-ROADMAP.md`](./002-PHASE-ROADMAP.md) before starting `Phase 01`.
- Reference [`006-EXACT-CODE-PATCH-SPEC.md`](./006-EXACT-CODE-PATCH-SPEC.md) for verified file paths, line numbers, and exact `BEFORE -> AFTER` patches per phase.
- Update [`003-PHASE-COMPLETION-LOG.md`](./003-PHASE-COMPLETION-LOG.md), [`004-ERROR-HANDLING.md`](./004-ERROR-HANDLING.md), and [`005-ACTUAL-IMPLEMENTATION-STATUS.md`](./005-ACTUAL-IMPLEMENTATION-STATUS.md) immediately after completing each phase.

## How To Update
- Keep every entry strictly matched to live verified source code and CLI output (`npm run pages:sync && npm test && npm run lint && npm run cf:build:all`).
- Update [`MANIFEST.md`](./MANIFEST.md) whenever any file in this directory is added or renamed.
