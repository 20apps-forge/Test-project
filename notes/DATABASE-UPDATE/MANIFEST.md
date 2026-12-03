# `notes/DATABASE-UPDATE/` — Directory Manifest

| Type | Name | Phase / Origin | Description |
| :--- | :--- | :--- | :--- |
| File | `README.md` | Pre-Phase 01 Planning | Purpose, mandatory reading order, Cloudflare Edge vs Node connector isolation rules, and guardrails. |
| File | `MANIFEST.md` | Pre-Phase 01 Planning | Inventory table of all files inside `notes/DATABASE-UPDATE/`. |
| File | `001-FORENSIC-AUDIT-REPORT.md` | Pre-Phase 01 Audit | Source-verified forensic audit (`DB-01`–`DB-07`) anchored to `Baseline 07` with exact file/line code proofs and per-phase Scope Locks. |
| File | `002-PHASE-ROADMAP.md` | Pre-Phase 01 Roadmap | A–Z 4-phase Scope-Locked roadmap (`Phase 01`–`Phase 04`) for Option-01 (`db0`: SQLite + PostgreSQL + Cloudflare D1 + KV fallback). |
| File | `003-PHASE-COMPLETION-LOG.md` | Ongoing (`Phase 01–04`) | Phase completion tracker (`0 / 4` Completed pre-approval), completed vs remaining phase logs, and verification matrix. |
| File | `004-ERROR-HANDLING.md` | Ongoing (`Phase 01–04`) | Baseline `07` error guards (`16` verified) plus planned SQL/multi-DB validation, timeout, corruption, and fallback guards. |
| File | `005-ACTUAL-IMPLEMENTATION-STATUS.md` | Ongoing (`Phase 01–04`) | Ground-truth tracker separating verified `Baseline 07` runtime capabilities from queued `Phase 01–04` DB updates. |
| File | `006-EXACT-CODE-PATCH-SPEC.md` | Pre-Phase 01 Spec | Exact file paths, DDL schema (`app_config`, `page_configs`, `chats`, `chat_messages`, `workspace_tasks`, `profile_state`), TypeScript interfaces, and patch blueprint. |
