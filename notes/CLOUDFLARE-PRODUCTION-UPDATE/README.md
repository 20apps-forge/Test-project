# `notes/CLOUDFLARE-PRODUCTION-UPDATE/` — Production Cloudflare Pages & Functions Update Track

## Why This Folder Exists
Holds the **Pre-Implementation Forensic Audit, Exact Code Patch Spec, Step-by-Step Phase Roadmap, Live Progress Ledger, Error-Handling Registry, and Ground-Truth Implementation Tracker** for finalizing production Cloudflare Pages & Functions hardening **without breaking any existing feature or adding any Settings modal**.

## Mandatory Reading & Execution Order (Start -> Phase 04)
1. [`../BASELINE/05_CLOUDFLARE_DEV_DOCS_BASELINE_FREEZE.md`](../BASELINE/05_CLOUDFLARE_DEV_DOCS_BASELINE_FREEZE.md) — Current frozen baseline snapshot (`237` files, `41/41` tests, `cf:build` verified).
2. [`001-FORENSIC-AUDIT-REPORT.md`](./001-FORENSIC-AUDIT-REPORT.md) — Source-verified production bugs, missing pieces, and mismatches with exact file/line/code proofs & Scope Lock boundaries.
3. [`002-PHASE-ROADMAP.md`](./002-PHASE-ROADMAP.md) — Step-by-step `Phase 01` through `Phase 04` implementation plan + untouched-feature preservation contract.
4. [`006-EXACT-CODE-PATCH-SPEC.md`](./006-EXACT-CODE-PATCH-SPEC.md) — Exact TypeScript contracts, KV adapter signatures, `apiEngine` patches, `WorkspacePage` runtime/config card spec, and line-level patch map.
5. [`003-PHASE-COMPLETION-LOG.md`](./003-PHASE-COMPLETION-LOG.md) — Track completed vs remaining phases cleanly after every single phase.
6. [`004-ERROR-HANDLING.md`](./004-ERROR-HANDLING.md) & [`005-ACTUAL-IMPLEMENTATION-STATUS.md`](./005-ACTUAL-IMPLEMENTATION-STATUS.md) — Keep error guards and actually verified working behavior 100% honest at every step.

## Hard Architectural Rules
- **Zero Settings Modal:** All new runtime (`GET /api/health`) and `App.Config` (`PATCH /api/config`) controls live strictly inside `src/entryPages/WorkspacePage.tsx` (`AGENTS.md` Rule 2.1).
- **Zero Regression:** `ChatsPage`, `InstagramEntryPage`, `SupportPage`, `windowsLight`, `ChatsEntryPopup`, `profileGenerator.ts`, `globalAsset`, and `server.ts` (`port 3000`) remain 100% intact.
