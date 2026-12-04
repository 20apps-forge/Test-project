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
1. Copy all files from `manage/` into the root of your new repository (so `index.html`, `wrangler.toml`, `_headers`, `package.json`, `docs/`, `schema/` sit at repo root).
2. In Cloudflare Pages Dashboard → **Create a project**:
   - **Framework preset:** `None`
   - **Build command:** *(leave empty — or `npm run build`, which exits cleanly)*
   - **Build output directory:** `.` (or leave default if using `wrangler.toml` `pages_build_output_dir = "."`)
3. Or deploy via CLI from the standalone repo root:
   ```bash
   npx wrangler pages deploy . --project-name page-manager
   ```

---

## Standalone Behavior Notes
- **Offline/ZIP Session Mode:** Importing/editing project folders or `.zip` files, validating manifests, and exporting clean `.zip` archives (`manage/` excluded) work **100% in the browser** with zero backend required.
- **Live Preview Tab:** When hosted standalone at `/`, the Live Preview tab avoids recursive self-embedding and lets you enter any deployed app URL (e.g., `https://your-app.pages.dev/`) to preview.
