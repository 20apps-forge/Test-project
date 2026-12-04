import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();
const ADMIN_DIR = path.join(ROOT_DIR, 'admin');

test('ADMIN-V2-REACT-CLOUDFLARE-UPDATE: standalone admin/ React + Vite + Tailwind + Cloudflare ready', () => {
  const indexHtml = fs.readFileSync(path.join(ADMIN_DIR, 'index.html'), 'utf8');
  const pkgJson = JSON.parse(fs.readFileSync(path.join(ADMIN_DIR, 'package.json'), 'utf8'));
  const adminVite = fs.readFileSync(path.join(ADMIN_DIR, 'vite.config.ts'), 'utf8');
  const wranglerToml = fs.readFileSync(path.join(ADMIN_DIR, 'wrangler.toml'), 'utf8');
  const headersFile = fs.readFileSync(path.join(ADMIN_DIR, 'public', '_headers'), 'utf8');
  const indexCss = fs.readFileSync(path.join(ADMIN_DIR, 'src', 'index.css'), 'utf8');
  const apiTs = fs.readFileSync(path.join(ADMIN_DIR, 'src', 'api.ts'), 'utf8');
  const appTsx = fs.readFileSync(path.join(ADMIN_DIR, 'src', 'App.tsx'), 'utf8');
  const liveDataTsx = fs.readFileSync(
    path.join(ADMIN_DIR, 'src', 'components', 'LiveDataSection.tsx'),
    'utf8'
  );
  const configSectionTsx = fs.readFileSync(
    path.join(ADMIN_DIR, 'src', 'components', 'ConfigSection.tsx'),
    'utf8'
  );
  const previewTsx = fs.readFileSync(
    path.join(ADMIN_DIR, 'src', 'components', 'LivePreviewPane.tsx'),
    'utf8'
  );
  const sidebarTsx = fs.readFileSync(
    path.join(ADMIN_DIR, 'src', 'components', 'Sidebar.tsx'),
    'utf8'
  );
  const rootVite = fs.readFileSync(path.join(ROOT_DIR, 'vite.config.ts'), 'utf8');

  // Legacy vanilla files removed
  assert.ok(!fs.existsSync(path.join(ADMIN_DIR, 'app.js')));
  assert.ok(!fs.existsSync(path.join(ADMIN_DIR, 'styles.css')));

  // React 19 + Vite + Tailwind CSS v4 + Cloudflare Pages build-ready
  assert.ok(pkgJson.dependencies.react);
  assert.ok(pkgJson.dependencies['tailwindcss']);
  assert.ok(pkgJson.dependencies['@tailwindcss/vite']);
  assert.ok(indexHtml.includes('/src/main.tsx'));
  assert.ok(indexCss.includes('@import "tailwindcss"'));
  assert.ok(adminVite.includes("base: './'"));
  assert.ok(wranglerToml.includes('pages_build_output_dir = "dist"'));
  assert.ok(headersFile.includes('Cache-Control: no-store'));

  // Zero coupling to public src/ and zero VITE_* secret leaks
  assert.doesNotMatch(apiTs, /from\s+['"]\.\.\/\.\.?\/src\//);
  assert.doesNotMatch(appTsx, /from\s+['"]\.\.\/\.\.?\/src\//);
  assert.ok(!apiTs.includes('VITE_API_AUTH_TOKEN'));

  // All admin mutations & health routed through /api/admin/*
  assert.ok(apiTs.includes('/api/admin/health'));
  assert.ok(apiTs.includes('/api/admin/schema'));
  assert.ok(apiTs.includes('/api/admin/config'));
  assert.ok(apiTs.includes('/api/admin/config/history'));
  assert.ok(apiTs.includes('/api/admin/config/rollback'));
  assert.ok(apiTs.includes('/api/admin/config/reset'));
  assert.ok(apiTs.includes('/api/admin/chats/'));
  assert.ok(apiTs.includes('/api/admin/chats/profiles'));
  assert.ok(apiTs.includes('/api/admin/tasks'));
  assert.ok(!apiTs.includes('/api/workspace/tasks'));

  // Live Data parity (profiles, hasBlueDot, task details/priority/linkedChatId) & ConfigSection reset sync
  assert.ok(liveDataTsx.includes('Apply Profiles'));
  assert.ok(liveDataTsx.includes('hasBlueDot'));
  assert.ok(liveDataTsx.includes('linkedChatId'));
  assert.ok(configSectionTsx.includes('useEffect'));

  // Live Split Preview (1440px / 390px), Sidebar Search & Dark Theme
  assert.ok(previewTsx.includes('1440px'));
  assert.ok(previewTsx.includes('390px'));
  assert.ok(sidebarTsx.includes('id="page-search-input"'));
  assert.ok(appTsx.includes('data-theme'));

  // Root Vite dev middleware serves admin/dist, redirects bare /admin -> /admin/, and excludes dist/admin from main dist/
  assert.ok(rootVite.includes("server.middlewares.use('/admin'"));
  assert.ok(rootVite.includes("if (origPath === '/admin')"));
  assert.ok(rootVite.includes('`/admin/${query}`'));
  assert.ok(rootVite.includes("path.resolve(ROOT_DIR, 'admin', 'dist')"));
  assert.ok(rootVite.includes("path.resolve(distDir, 'admin')"));

  // Phase 03 (AUDIT25-06, 13, 14, 15, 16) hardening assertions
  const overviewTsx = fs.readFileSync(
    path.join(ADMIN_DIR, 'src', 'components', 'OverviewSection.tsx'),
    'utf8'
  );
  const jsonInspectorTsx = fs.readFileSync(
    path.join(ADMIN_DIR, 'src', 'components', 'JsonInspectorSection.tsx'),
    'utf8'
  );
  assert.ok(adminVite.includes('root: ADMIN_DIR'));
  assert.ok(adminVite.includes("path.resolve(ADMIN_DIR, 'dist')"));
  assert.ok(apiTs.includes('export function resolveSafeHttpBaseUrl'));
  assert.ok(previewTsx.includes('resolveSafeHttpBaseUrl'));
  assert.ok(configSectionTsx.includes('numDraft'));
  assert.ok(appTsx.includes('FORBIDDEN_PATH_KEYS'));
  assert.ok(appTsx.includes('sanitizeConfigPatchForApi'));
  assert.ok(liveDataTsx.includes('msgBusy'));
  assert.ok(liveDataTsx.includes('taskBusy'));
  assert.ok(liveDataTsx.includes('chatsSyncKey'));
  assert.ok(overviewTsx.includes('Offline / Unknown'));
  assert.ok(jsonInspectorTsx.includes("draftConfig ? JSON.stringify(draftConfig, null, 2) : '{}'"));
});
