# `manage/` — Directory Manifest (AI & Developer Index)

| Type | Path | Purpose |
| :--- | :--- | :--- |
| File | `agent-index.json` | Machine-readable JSON index for AI agents (entry points, schemas, guides, constraints, CLI commands). |
| File | `AGENTS.md` | Mandatory AI agent playbook and 8 non-negotiable golden rules. |
| File | `README.md` | Overview of `/manage/` dev UI, `schema/`, and `docs/`. |
| File | `MANIFEST.md` | This directory inventory. |
| File | `index.html` | Dev-only `/manage/` UI shell. |
| File | `app.js` | Dev-only manifest inspector, flat config editor (`null`-locked, array/number/boolean/string safe), and ZIP import/export controller. |
| File | `zip.js` | Browser-side uncompressed ZIP archive reader/writer for page packages (with ZIP32 bounds & CRC-32 checks). |
| File | `styles.css` | Stylesheet for `/manage/` UI. |
| File | `wrangler.template.toml` | Cloudflare Pages config template (`pages_build_output_dir = "."`) for direct or standalone-repo deployment (`wrangler.toml` is gitignored). |
| File | `_headers` | Cloudflare Pages security & cache headers. |
| File | `package.json` | Standalone `npm run build` / `npm run deploy` scripts for separate-repo Cloudflare Pages builds. |
| File | `CLOUDFLARE-DEPLOY.md` | Step-by-step guide to deploy `manage/` on Cloudflare Pages (monorepo or standalone repo). |
| Dir | `schema/` | Frozen JSON Schemas and TypeScript Props contracts (`schema/MANIFEST.md`). |
| Dir | `docs/` | Complete A–Z developer & AI agent guidelines (`docs/MANIFEST.md`). |
