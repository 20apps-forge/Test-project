# `notes/GLOBAL-APP-CONFIG-UPDATE/` — Global App Config & Unique Page ID Registry

## Purpose
This folder holds the pre-implementation **forensic audit**, **strict per-phase Scope Locks**, **Database-ready `src/App.Config.ts` design**, and **phase completion logs** for unifying all page IDs (`src/entryPages/` + `src/trgpages/`) and global website/routing configuration into a single compact source of truth.

## Usage Rules
1. Follow each phase in exact order (`Phase 01` -> `Phase 02` -> `Phase 03` -> `Phase 04`).
2. Never modify files outside the active phase's Scope Lock.
3. Update `003-PHASE-COMPLETION-LOG.md` immediately after completing and auditing each phase.
