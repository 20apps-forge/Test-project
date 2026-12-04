import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = process.cwd();
const ADMIN_DIR = path.join(ROOT_DIR, 'admin');

test('Phase 03 (ADMIN-03, ADMIN-04): standalone admin/ has zero src/ coupling and supports schema-driven UI + Live Data', () => {
  const indexHtml = fs.readFileSync(path.join(ADMIN_DIR, 'index.html'), 'utf8');
  const stylesCss = fs.readFileSync(path.join(ADMIN_DIR, 'styles.css'), 'utf8');
  const appJs = fs.readFileSync(path.join(ADMIN_DIR, 'app.js'), 'utf8');
  const viteConfig = fs.readFileSync(path.join(ROOT_DIR, 'vite.config.ts'), 'utf8');

  // Strict zero-coupling checks
  assert.doesNotMatch(appJs, /from\s+['"]\.\.?\/src\//);
  assert.doesNotMatch(appJs, /from\s+['"]node:/);
  assert.ok(indexHtml.includes('./styles.css'));
  assert.ok(indexHtml.includes('./app.js'));

  // Required API & UI capabilities
  assert.ok(appJs.includes('/api/admin/schema'));
  assert.ok(appJs.includes('/api/admin/config/reset'));
  assert.ok(appJs.includes('/api/admin/chats/'));
  assert.ok(appJs.includes('/api/workspace/tasks'));
  assert.ok(stylesCss.includes('[data-theme="dark"]'));
  assert.ok(appJs.includes('data-theme'));

  // Vite dev middleware + production dist exclusion
  assert.ok(viteConfig.includes("server.middlewares.use('/admin'"));
  assert.ok(viteConfig.includes("path.resolve(distDir, 'admin')"));
});
