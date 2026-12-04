# Baseline 31 — Gitea + GitHub Full Parity Sync & Lockfile Hygiene Freeze

> **Status:** **ACTIVE AUTHORITATIVE CONTINUATION BASELINE (Supersedes Baseline 30)**
> **Freeze Timestamp:** `2026-12-04T17:04:00+06:00`
> **Predecessor:** [`30_PUBLIC_READONLY_ADMIN_V2_BASELINE_FREEZE.md`](./30_PUBLIC_READONLY_ADMIN_V2_BASELINE_FREEZE.md)
> **Synced Mirrors:**
> - Gitea (`ha4k/Test-project`, branch `main`)
> - GitHub (`20apps-forge/Test-project`, branch `main`)

---

## 1. Frozen Changes Over Baseline 30
- **Full Gitea -> GitHub Parity Sync:** Synced all `PUBLIC-READONLY-ADMIN-V2-UPDATE` (`Phase 01`–`Phase 04`) code, tests, `admin/` V2 Control Center, docs, `WorkspacePage` deletions, and `Baseline 30` onto GitHub `main`.
- **Unwanted Lockfile Cleanup & `.gitignore` Hygiene (Both Mirrors):**
  - Removed tracked `bun.lock` from both Gitea `main` and GitHub `main` (retaining canonical `package-lock.json`).
  - Updated `.gitignore` on both mirrors to ignore `bun.lock`, `bun.lockb`, `yarn.lock`, and `pnpm-lock.yaml`.
