# `notes/USA-GIRLS-PROFILE-UPDATE/` — Pre-Implementation Forensic Audit & Phased Plan

## Why This Folder Exists
This folder holds the complete, **zero-guesswork pre-implementation planning suite** for the **USA Girls Mockup Profile Engine** (Hybrid `randomuser.me` API + Built-in 10,000+ USA Girls Name Generator + Local `globalAsset` Avatars + `WorkspacePage` Control Panel), anchored strictly to active baseline [`../BASELINE/03_CURRENT_RESPONSIVE_BASELINE_FREEZE.md`](../BASELINE/03_CURRENT_RESPONSIVE_BASELINE_FREEZE.md).

## Reading Order (Before Starting Phase 01)
1. **`001-FORENSIC-AUDIT-REPORT.md`** — Real source-code audit findings with exact file paths, line numbers, and code block proofs matched against `Baseline 03`.
2. **`002-PHASE-ROADMAP.md`** — Step-by-step `Phase 01`–`Phase 05` execution roadmap with strict per-phase **Scope Locks**.
3. **`006-EXACT-CODE-PATCH-SPEC.md`** — Exact TypeScript types, API contracts, `globalAsset` structure, and line-level patch map.
4. **`004-ERROR-HANDLING.md`** — 3-layer fail-safe error handling & fallback matrix (Server API -> Built-in Generator -> Browser `<Avatar>` Fallback).
5. **`003-PHASE-COMPLETION-LOG.md`** & **`005-ACTUAL-IMPLEMENTATION-STATUS.md`** — Live tracking ledgers updated immediately after each phase finishes.

## Update Rules (`/AGENTS.md`)
- Never start implementing a phase without confirming its **Scope Lock** in `002-PHASE-ROADMAP.md`.
- Immediately after completing any phase, update `003-PHASE-COMPLETION-LOG.md`, `004-ERROR-HANDLING.md`, `005-ACTUAL-IMPLEMENTATION-STATUS.md`, root `../003-PHASE-COMPLETION-LOG.md`, and `/project/changelog/phase-and-update-logs.md`.
- Keep `MANIFEST.md` synchronized if any file is added or renamed here.
