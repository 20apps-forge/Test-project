# `notes/DATABASE-UPDATE/` — Option-01 (`db0`) Multi-Database Planning & Tracking

## Why This Folder Exists
Documents the complete forensic audit, database schema, `db0` multi-database adapter architecture (`SQLite`, `PostgreSQL`, `Cloudflare D1`, plus `Cloudflare KV` / `Memory` fallbacks), per-phase Scope Locks, error-handling registry, implementation tracker, and exact code patch specifications before modifying any application code.

## Strict Reading Order Before Starting Implementation
1. [`../BASELINE/07_PAGE_CONFIG_VERIFIED_BASELINE_FREEZE.md`](../BASELINE/07_PAGE_CONFIG_VERIFIED_BASELINE_FREEZE.md) *(Active Authoritative Continuation Baseline)*
2. [`001-FORENSIC-AUDIT-REPORT.md`](./001-FORENSIC-AUDIT-REPORT.md) *(Exact DB & runtime audit findings `DB-01`..`DB-07`)*
3. [`002-PHASE-ROADMAP.md`](./002-PHASE-ROADMAP.md) *(4 sequential Scope-Locked phases `Phase 01`..`Phase 04`)*
4. [`006-EXACT-CODE-PATCH-SPEC.md`](./006-EXACT-CODE-PATCH-SPEC.md) *(Exact target file paths, SQL schema, adapter contracts, and reference patches)*
5. [`003-PHASE-COMPLETION-LOG.md`](./003-PHASE-COMPLETION-LOG.md), [`004-ERROR-HANDLING.md`](./004-ERROR-HANDLING.md), and [`005-ACTUAL-IMPLEMENTATION-STATUS.md`](./005-ACTUAL-IMPLEMENTATION-STATUS.md)

## Guardrails (Must Follow In Every Phase)
- Keep **Cloudflare Worker purity (`0` `node:` imports, `0` React/JSX leaks)**: Node-only connectors (`node-sqlite`, `pg`) MUST stay in Node-only modules imported by `server.ts`, while Edge connectors (`cloudflare-d1`, `neon`) stay in `functions/api/`.
- Keep **`page_configs` row-based + JSON payload** so adding new `page.config.tsx` files in the future NEVER requires SQL `ALTER TABLE` migrations.
- Keep all visual UI, layout breakpoints, CSS tokens, popups, `App.Config.ts` validation rules, and existing `50/50` baseline behaviors **100% unchanged**.
