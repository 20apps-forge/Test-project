# `notes/JSON-PAGE-MANAGER-UPDATE/` — JSON Page Manager & Self-Contained Page Architecture

## Purpose
This directory governs the **JSON Page Manager & Self-Contained Page Architecture** update track anchored to **`Baseline 10`** (`notes/BASELINE/10_PRODUCTION_READY_VERIFIED_BASELINE_FREEZE.md`, Commit `fd17d7338b6d804e8c0ff02bce260733ef8e81bd`).

Its goal is to refactor the current 5-page hardcoded wiring into a **zero-edit, JSON-manifest-driven page package system** (`src/pages/{entry,trg}/<PageName>/page.manifest.json`) paired with an isolated, dev-only browser-based **Page Manager** tool under `/manage/` that never leaks into production builds (`dist/` or `.wrangler/functions-dist/`) and is automatically excluded from exported `.zip` archives.

## Mandatory Reading Order Before Implementing Any Phase
1. `notes/BASELINE/10_PRODUCTION_READY_VERIFIED_BASELINE_FREEZE.md`
2. `AGENTS.md`
3. `001-FORENSIC-AUDIT-REPORT.md` (verified gaps & per-phase Scope Locks)
4. `002-PHASE-ROADMAP.md` (6-phase execution sequence)
5. `006-EXACT-CODE-PATCH-SPEC.md` (exact file targets, types, and code contracts)
6. `003-PHASE-COMPLETION-LOG.md` (update immediately after each phase)

## Hard Guardrails
- **Zero-Node Core:** `src/core/pageManifest.ts`, `src/App.Config.ts`, `src/generated/pages.manifest.gen.ts`, `src/core/apiEngine.ts`, and `src/core/db/{schema,sqlStateStore}.ts` MUST contain zero `node:` imports and zero JSX/DOM references.
- **Strict `/manage/` Isolation:** Zero files in `src/`, `server.ts`, or `functions/` may import from `manage/`. Deleting `manage/` must leave `npm run lint`, `npm test`, and `npm run cf:build` 100% passing.
- **No Settings Modal:** All runtime/app controls remain inside `WorkspacePage`; `/manage/` is strictly a dev-only & standalone session management tool.
