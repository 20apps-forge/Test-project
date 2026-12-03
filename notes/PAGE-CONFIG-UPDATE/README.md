# `notes/PAGE-CONFIG-UPDATE/` — Per-Page `page.config.tsx` Audit, Roadmap & Patch Spec

## Why This Folder Exists
Holds the complete **Scope-Locked** planning, forensic audit, exact code-patch specification, error-handling registry, and phase logs for introducing modular per-page `page.config.tsx` files across all 5 pages (`ChatsPage`, `InstagramEntryPage`, `WorkspacePage`, `SupportPage`, `windowsLight`), linked seamlessly into root `src/App.Config.ts` and database/KV persistence (`/api/config`) without breaking any existing UI, feature, or Cloudflare Worker build.

## Mandatory Reading Order Before Implementing Any Phase
1. `../BASELINE/06_CLOUDFLARE_VERIFIED_BASELINE_FREEZE.md` (active authoritative baseline snapshot)
2. `001-FORENSIC-AUDIT-REPORT.md` (verified exact gaps, line numbers, code proofs & worker/DB constraints)
3. `002-PHASE-ROADMAP.md` (4-phase sequential roadmap + per-phase Scope Lock rules)
4. `006-EXACT-CODE-PATCH-SPEC.md` (exact schemas, default parity values, `App.Config.ts` link & component prop specs)
5. `003-PHASE-COMPLETION-LOG.md`, `004-ERROR-HANDLING.md`, and `005-ACTUAL-IMPLEMENTATION-STATUS.md`

## Core Safety Rules for This Track
1. **Zero Feature/UI Breakage:** Default values in every `page.config.tsx` MUST match current rendered text 1:1. Every component accepts `config?: ...` optionally so unconfigured calls behave identically.
2. **Pure JSON-Serializable `page.config.tsx`:** Because `src/App.Config.ts` is imported by `src/core/apiEngine.ts` and `functions/api/[[path]].ts` (Cloudflare Worker), `page.config.tsx` MUST contain **0 JSX, 0 React imports, and 0 DOM/CSS imports** — strictly JSON-serializable TypeScript data & types.
3. **One Phase at a Time (Scope Locked):** Implement strictly inside the approved phase's allow-listed files, run `npm run lint`, `npm test`, and `npm run cf:build` after each phase, and record results before requesting the next phase approval.
