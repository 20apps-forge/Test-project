# `PUBLIC-READONLY-ADMIN-V2-UPDATE`

> **Active Pre-Update Baseline:** [`notes/BASELINE/29_PRE_PUBLIC_READONLY_ADMIN_V2_BASELINE_FREEZE.md`](../BASELINE/29_PRE_PUBLIC_READONLY_ADMIN_V2_BASELINE_FREEZE.md)
> **Source Forensic Audit:** [`notes/022-PUBLIC-READONLY-AND-ADMIN-V2-FORENSIC-AUDIT-REPORT.md`](../022-PUBLIC-READONLY-AND-ADMIN-V2-FORENSIC-AUDIT-REPORT.md)

This track converts the public app (`src/`) into a **100% Read-Only Static-like Config-Driven Frontend** (zero admin/workspace UI, zero public DB writes) while upgrading `admin/` into an **Advanced Production Control Center** (`Live Split Preview`, `Config Rollback History`, `Sidebar Search`, and `/api/admin/*` write isolation).
