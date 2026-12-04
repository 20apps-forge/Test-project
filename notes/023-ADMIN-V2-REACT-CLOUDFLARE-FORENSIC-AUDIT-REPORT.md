# 023 — `admin/` React + Vite + Tailwind CSS v4 & Cloudflare Build-Readiness Forensic Audit

> **Baseline Anchor:** [`notes/BASELINE/32_PRE_ADMIN_V2_REACT_CLOUDFLARE_BASELINE_FREEZE.md`](./BASELINE/32_PRE_ADMIN_V2_REACT_CLOUDFLARE_BASELINE_FREEZE.md) (`92f3197`)
> **Audit Scope:** Standalone `admin/` Control Center V2, `vite.config.ts` dev/build isolation, `scripts/adminApp.test.ts`, and Cloudflare Pages deployment readiness.

---

## 1. Verified Findings (`ADM-V2-01` – `ADM-V2-05`)

| ID | Severity | Exact File & Line Reference | Verified Problem | Target Phase |
| :--- | :--- | :--- | :--- | :--- |
| `ADM-V2-01` | **High** | `admin/index.html` (`L1-L207`), `admin/styles.css` (`L1-L805`), `admin/app.js` (`L1-L1223`, `41,665 B`) | Monolithic vanilla JS + raw CSS (`document.createElement`, `innerHTML` string templates, untyped state). No TypeScript, React 19, Vite, or Tailwind CSS v4 component structure. | `Phase 01` & `Phase 02` |
| `ADM-V2-02` | **High** | `admin/` (missing `package.json`, `wrangler.toml`, `public/_headers`, `CLOUDFLARE-DEPLOY.md`) | `admin/` has no standalone build pipeline (`npm run build` -> `dist/`) or Cloudflare Pages config, unlike `manage/CLOUDFLARE-DEPLOY.md`. | `Phase 01` & `Phase 03` |
| `ADM-V2-03` | **Medium** | `vite.config.ts` (`L80-L116`, `L173-L176`), `scripts/adminApp.test.ts` (`L1-L45`) | Root Vite dev middleware reads raw `admin/index.html` + `admin/app.js` directly, and `scripts/adminApp.test.ts` asserts raw `admin/{index.html,styles.css,app.js}` strings. Must support built `admin/dist` (or dev proxy) while keeping `dist/admin` excluded from main app `dist/`. | `Phase 03` |
| `ADM-V2-04` | **Medium** | `admin/app.js` (`L1136`, `L1197`, `L699`, `L925`) | `apiBaseInput` defaults to `window.location.origin` without remembering the last connected API URL for standalone Cloudflare deploys; uses blocking `window.confirm()` for Reset/Rollback. Must persist `apiBaseUrl` safely while keeping `API_AUTH_TOKEN` strictly in-memory (never in `VITE_*`). | `Phase 02` |
| `ADM-V2-05` | **Low** | `README.md`, `AGENTS.md`, `docs/`, `project/`, `notes/` | Documentation describes `admin/` as vanilla `admin/{index.html,styles.css,app.js}` without standalone Cloudflare Pages build/deploy instructions. | `Phase 04` |

---

## 2. Exact Code Proof (Baseline `92f3197`)

- **Monolithic `admin/app.js` DOM & `window.confirm` proof (`admin/app.js:698-700, 925-927, 1136`):**
```js
if (!window.confirm(`Rollback configuration to snapshot ${entry.id}?`)) {
  return;
}
...
el.apiBaseInput.value = window.location.origin;
```
- **Missing Cloudflare Build Output & `vite.config.ts` Raw File Serving (`vite.config.ts:80-116`):**
```ts
const adminDir = path.resolve(ROOT_DIR, 'admin');
server.middlewares.use('/admin', (req, res, next) => {
  if (!fs.existsSync(adminDir)) { next(); return; }
  ...
  res.end(fs.readFileSync(filePath));
});
```
- **Main `dist/admin` Exclusion (`vite.config.ts:173-176`):**
```ts
const distAdminDir = path.resolve(distDir, 'admin');
if (fs.existsSync(distAdminDir)) {
  fs.rmSync(distAdminDir, { recursive: true, force: true });
}
```
