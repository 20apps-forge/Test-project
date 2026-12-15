# Deploying `manage/` to Cloudflare Pages (Monorepo or Standalone Repo)

`manage/` is a **100% static, zero-build-dependency** web app (`index.html`, `styles.css`, `app.js`, `zip.js`, `docs/`, `schema/`). You can deploy it directly from this repository or copy it into a completely separate repository.

---

## Option A: Deploy Directly from This Repository
In Cloudflare Pages Dashboard → **Create a project**:
- **Framework preset:** `None`
- **Build command:** *(leave empty)*
- **Build output directory:** `manage`

---

## Option B: Copy `manage/` into a Separate Standalone Repository
1. Copy all files from `manage/` into the root of your new repository (so `index.html`, `wrangler.template.toml`, `_headers`, `package.json`, `docs/`, `schema/` sit at repo root — keep `wrangler.toml` gitignored so Cloudflare Pages stays in Dashboard-managed mode).
2. In Cloudflare Pages Dashboard → **Create a project**:
   - **Framework preset:** `None`
   - **Build command:** *(leave empty — or `npm run build`, which exits cleanly)*
   - **Build output directory:** `.`
3. Or preview/deploy via CLI from the repository root (`npm run cf:dev:manage` / `npm run cf:deploy:manage`) or from `manage/`:
   ```bash
   npx wrangler pages deploy . --project-name page-manager
   ```

---

## Standalone Behavior Notes
- **Standalone Runtime Badge:** When hosted outside `/manage` (such as root `/` on `page-manager.pages.dev`), `manage/app.js` automatically displays `standalone · cloudflare-pages` in the header without probing `/api/health`.
- **Offline/ZIP Session Mode & Secret Filtering:** Importing/editing project folders or `.zip` files, validating manifests, and exporting clean `.zip` archives (`manage/`, `node_modules/`, `dist/`, `admin/node_modules/`, `admin/dist/`, `.wrangler/`, `.git/`, `.dev.vars`, generated `wrangler.toml`, and `.env*` secrets excluded; `.env.example` & `wrangler.template.toml` preserved) work **100% in the browser** with zero backend required.
- **Live Preview Tab:** When hosted standalone at `/`, the Live Preview tab avoids recursive self-embedding and lets you enter any deployed app URL (e.g., `https://your-app.pages.dev/`, with `ADMIN_FRAME_ANCESTORS` configured on the Public App build) to preview.
