# `notes/PRODUCTION-READY-UPDATE/` — Full-Codebase Production Hardening & Feature Completion Track

## Why This Folder Exists
Documents the complete source-verified forensic audit (`18` findings `F-01`–`F-18`), 6-phase Scope-Locked roadmap, phase completion ledger, error-handling registry, actual implementation status tracker, and exact file/line code patch specifications anchored to [`../BASELINE/09_PRE_PRODUCTION_AUDIT_BASELINE_FREEZE.md`](../BASELINE/09_PRE_PRODUCTION_AUDIT_BASELINE_FREEZE.md) and [`../009-PRODUCTION-FORENSIC-AUDIT-REPORT.md`](../009-PRODUCTION-FORENSIC-AUDIT-REPORT.md) before modifying any application code.

## Strict Reading Order Before Starting Implementation
1. [`../BASELINE/09_PRE_PRODUCTION_AUDIT_BASELINE_FREEZE.md`](../BASELINE/09_PRE_PRODUCTION_AUDIT_BASELINE_FREEZE.md) *(Active Authoritative Continuation Baseline)*
2. [`../009-PRODUCTION-FORENSIC-AUDIT-REPORT.md`](../009-PRODUCTION-FORENSIC-AUDIT-REPORT.md) & [`001-FORENSIC-AUDIT-REPORT.md`](./001-FORENSIC-AUDIT-REPORT.md) *(All `18` verified production bugs `F-01`–`F-18` with code block proofs and per-phase Scope Locks)*
3. [`002-PHASE-ROADMAP.md`](./002-PHASE-ROADMAP.md) *(6 sequential Scope-Locked phases `Phase 01`..`Phase 06`)*
4. [`006-EXACT-CODE-PATCH-SPEC.md`](./006-EXACT-CODE-PATCH-SPEC.md) *(Exact target file paths, line numbers, TypeScript contracts, SQL/API patches, and reference implementations)*
5. [`003-PHASE-COMPLETION-LOG.md`](./003-PHASE-COMPLETION-LOG.md), [`004-ERROR-HANDLING.md`](./004-ERROR-HANDLING.md), and [`005-ACTUAL-IMPLEMENTATION-STATUS.md`](./005-ACTUAL-IMPLEMENTATION-STATUS.md)

## Guardrails (Mandatory In Every Phase)
- **Strict Scope Lock:** Only modify files listed in the active phase's Allowed Files table. Never modify files outside the phase's Scope Lock.
- **Cloudflare Edge Purity (`0` `node:` imports, `0` React/JSX leaks):** Shared files (`src/App.Config.ts`, `src/components/**/page.config.tsx`, `src/core/apiEngine.ts`, `src/core/db/{schema,sqlStateStore}.ts`, `functions/api/*`) must remain 100% Web Standard.
- **No Settings Modal (`/AGENTS.md` Rule 2.1):** All operational and `App.Config` controls stay inline inside `src/entryPages/WorkspacePage.tsx`.
- **Visual & Responsive Parity:** Preserve existing desktop 3-column layout, mobile `390x844` responsiveness (`overflowX: 0`), Tailwind v4 `@theme` tokens, and page-isolated component folders (`0` cross-page imports).
