# `notes/ADMIN-V2-SIDEBAR-UI-UPDATE/` — Admin V2 Sidebar UI/UX Track

## Why This Directory Exists
Tracks the scoped forensic audit, strict UI/UX Scope Lock, 2-phase implementation roadmap, live completion log, error/empty-state/keyboard-guard registry, actual implementation status, and exact `BEFORE -> AFTER` code patch specification for resolving **`SBA-01`–`SBA-05`** in the Admin Control Center Sidebar (`admin/src/components/Sidebar.tsx` + `TopBar.tsx` ARIA trigger).

## Locked Pre-Update Baseline
- **Baseline:** [`Baseline 40`](../BASELINE/40_POST_ADMIN_V2_UI_UX_UPDATE_BASELINE_FREEZE.md) (`2026-12-04`)
- **Origin Forensic Audit:** [`028-ADMIN-V2-SIDEBAR-UI-FORENSIC-AUDIT-REPORT.md`](../028-ADMIN-V2-SIDEBAR-UI-FORENSIC-AUDIT-REPORT.md)

## When & How To Update
- Verify explicit phase approval before applying any code change, and honor the phase's exact **Scope Lock** in `001-FORENSIC-AUDIT-AND-SCOPE-LOCK.md` and `006-EXACT-CODE-PATCH-SPEC.md`.
- After completing and verifying each phase (`npm run lint`, `npm test`, `build:admin`, `cf:build`, and Playwright Chromium Desktop + Mobile inspection), update `003-PHASE-COMPLETION-LOG.md`, `004-ERROR-HANDLING.md`, `005-ACTUAL-IMPLEMENTATION-STATUS.md`, and `project/changelog/phase-and-update-logs.md`.
- Update `MANIFEST.md` whenever any file in this directory is added or renamed.
