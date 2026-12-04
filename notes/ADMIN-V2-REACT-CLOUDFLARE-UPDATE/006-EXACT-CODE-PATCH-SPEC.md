# 006 — Exact Code Patch Specification (`ADMIN-V2-REACT-CLOUDFLARE-UPDATE`)

> **Baseline Anchor:** [`32_PRE_ADMIN_V2_REACT_CLOUDFLARE_BASELINE_FREEZE.md`](../BASELINE/32_PRE_ADMIN_V2_REACT_CLOUDFLARE_BASELINE_FREEZE.md) (`92f3197`)

---

## 1. `Phase 01` — `admin/package.json` & `admin/vite.config.ts` (New Standalone Sub-App)

**BEFORE (`admin/`):** No `package.json`, `tsconfig.json`, or `vite.config.ts`.

**AFTER (`admin/package.json`):**
```json
{
  "name": "test-project-admin",
  "private": true,
  "version": "2.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "typecheck": "tsc --noEmit",
    "cf:deploy": "npm run build && wrangler pages deploy dist"
  },
  "dependencies": {
    "@tailwindcss/vite": "^4.3.3",
    "@vitejs/plugin-react": "^6.1.1",
    "lucide-react": "^0.546.0",
    "react": "^19.0.1",
    "react-dom": "^19.0.1",
    "tailwindcss": "^4.3.3",
    "vite": "^8.3.0"
  },
  "devDependencies": {
    "@types/react": "^19.3.0",
    "@types/react-dom": "^19.3.0",
    "typescript": "^7.0.2"
  }
}
```

**AFTER (`admin/vite.config.ts`):**
```ts
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  server: {
    port: 3001,
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
```
*(Note: `base: './'` ensures `admin/dist/` works both at `/` on a standalone Cloudflare Pages domain AND at `/admin/` when served by the root dev server.)*

---

## 2. `Phase 03` — `vite.config.ts` (`/admin` Dev Middleware) & `admin/wrangler.toml`

**BEFORE (`vite.config.ts:80-116`):**
```ts
const adminDir = path.resolve(ROOT_DIR, 'admin');
server.middlewares.use('/admin', (req, res, next) => {
  if (!fs.existsSync(adminDir)) {
    next();
    return;
  }
  ...
  res.end(fs.readFileSync(filePath));
});
```

**AFTER (`vite.config.ts`):**
```ts
const adminDistDir = path.resolve(ROOT_DIR, 'admin', 'dist');
server.middlewares.use('/admin', (req, res, next) => {
  if (!fs.existsSync(adminDistDir)) {
    res.statusCode = 503;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end('<h1>Admin V2 not built</h1><p>Run <code>cd admin &amp;&amp; npm install &amp;&amp; npm run build</code> (or <code>npm run dev</code> inside <code>admin/</code>).</p>');
    return;
  }
  const rawUrl = (req.url ?? '/').split('?')[0];
  const rel = rawUrl === '/' || rawUrl === '' ? 'index.html' : rawUrl.replace(/^\/+/, '');
  const target = path.resolve(adminDistDir, rel);
  if (target !== adminDistDir && !target.startsWith(adminDistDir + path.sep)) {
    res.statusCode = 403;
    res.end('Forbidden');
    return;
  }
  const filePath =
    fs.existsSync(target) && fs.statSync(target).isFile()
      ? target
      : path.join(adminDistDir, 'index.html');
  const ext = path.extname(filePath).toLowerCase();
  res.setHeader('Content-Type', mimeTypes[ext] ?? 'application/octet-stream');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(fs.readFileSync(filePath));
});
```

**AFTER (`admin/wrangler.toml`):**
```toml
name = "test-project-admin"
compatibility_date = "2026-11-29"
pages_build_output_dir = "dist"
```
