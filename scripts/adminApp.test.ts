import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();
const ADMIN_DIR = path.join(ROOT_DIR, 'admin');

test('Phase 03 (PUB-05): standalone admin/ V2 uses /api/admin/* routes, Live Split Preview, Sidebar Search & Rollback', () => {
  const indexHtml = fs.readFileSync(path.join(ADMIN_DIR, 'index.html'), 'utf8');
  const stylesCss = fs.readFileSync(path.join(ADMIN_DIR, 'styles.css'), 'utf8');
  const appJs = fs.readFileSync(path.join(ADMIN_DIR, 'app.js'), 'utf8');
  const viteConfig = fs.readFileSync(path.join(ROOT_DIR, 'vite.config.ts'), 'utf8');

  // Strict zero-coupling checks
  assert.doesNotMatch(appJs, /from\s+['"]\.\.?\/src\//);
  assert.doesNotMatch(appJs, /from\s+['"]node:/);
  assert.ok(indexHtml.includes('./styles.css'));
  assert.ok(indexHtml.includes('./app.js'));

  // All admin mutations & health routed through /api/admin/*
  assert.ok(appJs.includes('/api/admin/health'));
  assert.ok(appJs.includes('/api/admin/schema'));
  assert.ok(appJs.includes('/api/admin/config'));
  assert.ok(appJs.includes('/api/admin/config/history'));
  assert.ok(appJs.includes('/api/admin/config/rollback'));
  assert.ok(appJs.includes('/api/admin/config/reset'));
  assert.ok(appJs.includes('/api/admin/chats/'));
  assert.ok(appJs.includes('/api/admin/tasks'));
  assert.ok(!appJs.includes('/api/workspace/tasks'));

  // Live Split Preview (1440px / 390px), Sidebar Search & Dark Theme
  assert.ok(indexHtml.includes('id="preview-pane"'));
  assert.ok(indexHtml.includes('1440px'));
  assert.ok(indexHtml.includes('390px'));
  assert.ok(indexHtml.includes('id="page-search-input"'));
  assert.ok(indexHtml.includes('data-section="history"'));
  assert.ok(stylesCss.includes('[data-theme="dark"]'));
  assert.ok(stylesCss.includes('.preview-pane'));
  assert.ok(appJs.includes('data-theme'));

  // Vite dev middleware + production dist exclusion
  assert.ok(viteConfig.includes("server.middlewares.use('/admin'"));
  assert.ok(viteConfig.includes("path.resolve(distDir, 'admin')"));
});
