# `notes/CONFIG-SEPARATION-UX-UPDATE/`

## Why This Directory Exists
Pre-update forensic audit, Scope Lock definitions, A–Z phased roadmap, completion ledger, error-handling registry, implementation status tracker, and exact `BEFORE -> AFTER` code patch specification for separating page-specific and shared messaging/profile configuration cleanly out of **Global App Config** in Admin Control Center V2 and aligning Entry Page `entryPopup` ownership across the schema and runtime.

## Locked Baseline & Source Audit
- **Baseline Reference:** [`../BASELINE/57_POST_ADMIN_SIDEBAR_DROPDOWN_PRE_CONFIG_REORG_BASELINE_FREEZE.md`](../BASELINE/57_POST_ADMIN_SIDEBAR_DROPDOWN_PRE_CONFIG_REORG_BASELINE_FREEZE.md) (`Baseline 57`)
- **Primary Forensic Audit:** [`001-FORENSIC-AUDIT-REPORT.md`](./001-FORENSIC-AUDIT-REPORT.md) (`CFG-01`, `CFG-02`)
- **Phased Execution Roadmap:** [`002-PHASE-ROADMAP.md`](./002-PHASE-ROADMAP.md) (`Phase 01` – `Phase 04`)

## When To Use & Update Rules
1. Start implementation strictly from **`Phase 01`** and update [`003-PHASE-COMPLETION-LOG.md`](./003-PHASE-COMPLETION-LOG.md), [`004-ERROR-HANDLING.md`](./004-ERROR-HANDLING.md), and [`005-ACTUAL-IMPLEMENTATION-STATUS.md`](./005-ACTUAL-IMPLEMENTATION-STATUS.md) after finishing each phase.
2. Respect every phase's **Scope Lock** in `001-FORENSIC-AUDIT-REPORT.md` and `002-PHASE-ROADMAP.md` so unrelated pages, DB adapters, or UI layout primitives remain untouched.
3. Update root `/MEMORY.md` in real time alongside every completed code change (`AGENTS.md` / `.cursorrules`).
