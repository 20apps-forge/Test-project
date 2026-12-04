# 001 — Forensic Audit Report (`ADMIN-V2-REACT-CLOUDFLARE-UPDATE`)

> **Baseline Anchor:** [`notes/BASELINE/32_PRE_ADMIN_V2_REACT_CLOUDFLARE_BASELINE_FREEZE.md`](../BASELINE/32_PRE_ADMIN_V2_REACT_CLOUDFLARE_BASELINE_FREEZE.md) (`92f3197`)
> **Detailed Audit Reference:** [`notes/023-ADMIN-V2-REACT-CLOUDFLARE-FORENSIC-AUDIT-REPORT.md`](../023-ADMIN-V2-REACT-CLOUDFLARE-FORENSIC-AUDIT-REPORT.md)

---

## 1. Audited Findings & Exact Scope Locks

| Finding ID | Severity | Exact Paths & Line Numbers | Root Cause | Exact Phase & Scope Lock |
| :--- | :--- | :--- | :--- | :--- |
| `ADM-V2-01` | **High** | `admin/index.html` (`L1-207`), `admin/styles.css` (`L1-805`), `admin/app.js` (`L1-1223`) | Single `41.6 KB` vanilla JS file manually mutating DOM without TypeScript types, React 19, Vite, or Tailwind CSS v4. | **Phase 01–02:** Only `admin/**`. Zero `src/**`, `server.ts`, `functions/**`, `manage/**`, or root `package.json` edits. |
| `ADM-V2-02` | **High** | `admin/` (no `package.json`, `wrangler.toml`, `public/_headers`, `CLOUDFLARE-DEPLOY.md`) | Missing standalone Vite build output (`admin/dist/`) and Cloudflare Pages deployment descriptors. | **Phase 01 & 03:** `admin/{package.json,tsconfig.json,vite.config.ts,wrangler.toml,public/_headers,CLOUDFLARE-DEPLOY.md}`. |
| `ADM-V2-03` | **Medium** | `vite.config.ts` (`L80-116`, `L173-176`), `scripts/adminApp.test.ts` (`L1-45`) | Root Vite `/admin` middleware serves raw `admin/` files directly (will fail once `admin/index.html` loads `/src/main.tsx`); tests assert old vanilla files. | **Phase 03:** Only `vite.config.ts` (dev `/admin` middleware -> serve `admin/dist` or proxy) + `scripts/adminApp.test.ts` + `admin/` CF files. |
| `ADM-V2-04` | **Medium** | `admin/app.js` (`L698-700`, `L925-927`, `L1136`, `L1197`) | Defaults `apiBaseUrl` to `window.location.origin` without remembering last URL across standalone Cloudflare deploys; uses blocking `window.confirm()`; must never embed `API_AUTH_TOKEN` in `VITE_*`. | **Phase 02:** `admin/src/App.tsx` + `admin/src/components/{AuthGate,HistorySection,ConfigSection}.tsx`. |
| `ADM-V2-05` | **Low** | `README.md`, `AGENTS.md`, `docs/`, `project/`, `notes/` | Docs reference legacy vanilla `admin/{index.html,styles.css,app.js}`. | **Phase 04:** Docs-only sync + Baseline 33 freeze. |
