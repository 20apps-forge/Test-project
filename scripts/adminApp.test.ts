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
  const wranglerTemplate = fs.readFileSync(
    path.join(ADMIN_DIR, 'wrangler.template.toml'),
    'utf8'
  );
  assert.equal(
    fs.existsSync(path.join(ADMIN_DIR, 'wrangler.toml')),
    false,
    'admin/wrangler.toml must stay gitignored so Cloudflare Pages Pre-build does not wipe Dashboard VITE_API_BASE_URL'
  );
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
  assert.ok(wranglerTemplate.includes('pages_build_output_dir = "dist"'));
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
  assert.ok(
    jsonInspectorTsx.includes(
      "draftConfig ? JSON.stringify(stripDisplayOnlyKeys(draftConfig), null, 2) : '{}'"
    )
  );
});

test('PRODUCTION-HARDENING-026 Phase 03 (AUDIT26-05..09): site.appName sync, admin lockfile, cross-origin preview, structured page forms, and delete/refresh guards', () => {
  const publicAppTsx = fs.readFileSync(path.join(ROOT_DIR, 'src', 'App.tsx'), 'utf8');
  const lockPath = path.join(ADMIN_DIR, 'package-lock.json');
  const apiTs = fs.readFileSync(path.join(ADMIN_DIR, 'src', 'api.ts'), 'utf8');
  const appTsx = fs.readFileSync(path.join(ADMIN_DIR, 'src', 'App.tsx'), 'utf8');
  const configSectionTsx = fs.readFileSync(
    path.join(ADMIN_DIR, 'src', 'components', 'ConfigSection.tsx'),
    'utf8'
  );
  const liveDataTsx = fs.readFileSync(
    path.join(ADMIN_DIR, 'src', 'components', 'LiveDataSection.tsx'),
    'utf8'
  );
  const previewTsx = fs.readFileSync(
    path.join(ADMIN_DIR, 'src', 'components', 'LivePreviewPane.tsx'),
    'utf8'
  );

  // AUDIT26-05: site.appName synced to document.title
  assert.ok(publicAppTsx.includes('appConfig.site.appName'));
  assert.ok(publicAppTsx.includes('document.title = nextTitle'));

  // AUDIT26-06: deterministic admin/package-lock.json exists and is valid JSON
  assert.ok(fs.existsSync(lockPath), 'admin/package-lock.json must exist');
  const lockJson = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
  assert.ok(Number(lockJson.lockfileVersion) >= 2);

  // AUDIT26-07: LivePreviewPane cross-origin notice with ADMIN_FRAME_ANCESTORS / public/_headers guidance
  assert.ok(previewTsx.includes('isCrossOrigin'));
  assert.ok(previewTsx.includes('ADMIN_FRAME_ANCESTORS'));
  assert.ok(previewTsx.includes('public/_headers'));

  // AUDIT26-08: structured per-page form cards (basePath.length < 3) + invalid JSON blocks Save
  assert.ok(configSectionTsx.includes('basePath.length < 3'));
  assert.ok(configSectionTsx.includes('onJsonErrorChange'));
  assert.ok(appTsx.includes('invalidJsonPaths'));
  assert.ok(appTsx.includes('disabled={saving || invalidJsonPaths.length > 0}'));

  // AUDIT26-09: non-wiping fetchConfigHistory + Refresh ConfirmBar + LiveData delete ConfirmBar & busy locks + taskDrafts sync
  assert.ok(apiTs.includes('Promise<ConfigHistoryEntry[]>'));
  assert.ok(appTsx.includes('setConfigHistory(history)'));
  assert.ok(appTsx.includes('confirmRefreshOpen'));
  assert.ok(appTsx.includes('Discard & Refresh'));
  assert.ok(liveDataTsx.includes("import { ConfirmBar } from './ConfirmBar'"));
  assert.ok(liveDataTsx.includes('pendingDeleteMsg'));
  assert.ok(liveDataTsx.includes('deletingMsgId'));
  assert.ok(liveDataTsx.includes('pendingDeleteTask'));
  assert.ok(liveDataTsx.includes('deletingTaskId'));
  assert.ok(liveDataTsx.includes('tasksSyncKey'));
});

test('ADMIN-V2-UI-UX-UPDATE Phases 01-03 (UIUX-01..07): shared flat ui/ primitives, Segoe UI tokens, sticky/overflow-free shell, smart config controls, and table empty states', () => {
  const uiDir = path.join(ADMIN_DIR, 'src', 'components', 'ui');
  for (const file of [
    'index.ts',
    'Button.tsx',
    'Input.tsx',
    'Select.tsx',
    'Textarea.tsx',
    'Toggle.tsx',
    'Card.tsx',
    'Badge.tsx',
    'Table.tsx',
    'Toast.tsx',
  ]) {
    assert.ok(fs.existsSync(path.join(uiDir, file)), `shared ui/${file} must exist`);
  }

  const indexCss = fs.readFileSync(path.join(ADMIN_DIR, 'src', 'index.css'), 'utf8');
  assert.ok(indexCss.includes('"Segoe UI"'));
  assert.ok(indexCss.includes('--radius: 0rem'));
  assert.ok(indexCss.includes('color-scheme: dark'));
  assert.ok(indexCss.includes('color-scheme: light'));
  assert.ok(indexCss.includes('scrollbar-width: thin'));

  const sidebarTsx = fs.readFileSync(
    path.join(ADMIN_DIR, 'src', 'components', 'Sidebar.tsx'),
    'utf8'
  );
  assert.ok(sidebarTsx.includes('overflow-x-hidden'));
  assert.ok(sidebarTsx.includes('md:sticky'));
  assert.ok(sidebarTsx.includes('min-w-0 flex-1'));
  assert.ok(sidebarTsx.includes('min-w-0 truncate'));
  assert.ok(!sidebarTsx.includes('(auto-synced)'));

  const topBarTsx = fs.readFileSync(
    path.join(ADMIN_DIR, 'src', 'components', 'TopBar.tsx'),
    'utf8'
  );
  assert.ok(!topBarTsx.includes('rounded-full'));

  const appTsx = fs.readFileSync(path.join(ADMIN_DIR, 'src', 'App.tsx'), 'utf8');
  assert.ok(appTsx.includes("from './components/ui'"));
  assert.ok(appTsx.includes('sticky top-11'));
  assert.ok(appTsx.includes('readInitialSectionFromUrl'));
  assert.ok(appTsx.includes("url.searchParams.set('section'"));
  assert.ok(appTsx.includes('<Toast'));

  const configSectionTsx = fs.readFileSync(
    path.join(ADMIN_DIR, 'src', 'components', 'ConfigSection.tsx'),
    'utf8'
  );
  assert.ok(configSectionTsx.includes('export function formatConfigLabel'));
  assert.ok(configSectionTsx.includes('shouldUseTextarea'));
  assert.ok(configSectionTsx.includes("isPageScope && key === 'pageId'"));
  assert.ok(configSectionTsx.includes('<Toggle'));
  assert.ok(configSectionTsx.includes('Add Mapping'));

  const liveDataTsx = fs.readFileSync(
    path.join(ADMIN_DIR, 'src', 'components', 'LiveDataSection.tsx'),
    'utf8'
  );
  const historyTsx = fs.readFileSync(
    path.join(ADMIN_DIR, 'src', 'components', 'HistorySection.tsx'),
    'utf8'
  );
  const overviewTsx = fs.readFileSync(
    path.join(ADMIN_DIR, 'src', 'components', 'OverviewSection.tsx'),
    'utf8'
  );
  const jsonInspectorTsx = fs.readFileSync(
    path.join(ADMIN_DIR, 'src', 'components', 'JsonInspectorSection.tsx'),
    'utf8'
  );
  const previewTsx = fs.readFileSync(
    path.join(ADMIN_DIR, 'src', 'components', 'LivePreviewPane.tsx'),
    'utf8'
  );

  for (const [name, src] of [
    ['LiveDataSection.tsx', liveDataTsx],
    ['HistorySection.tsx', historyTsx],
    ['OverviewSection.tsx', overviewTsx],
    ['JsonInspectorSection.tsx', jsonInspectorTsx],
    ['LivePreviewPane.tsx', previewTsx],
  ]) {
    assert.ok(src.includes("from './ui'"), `${name} must use shared ui/ primitives`);
    assert.ok(!src.includes('shadow-sm'), `${name} must not use shadow-sm`);
  }

  assert.ok(liveDataTsx.includes('TableEmptyRow'));
  assert.ok(historyTsx.includes('TableEmptyRow'));
  assert.ok(overviewTsx.includes('@container'));
  assert.ok(liveDataTsx.includes('autoWidth'));

  const uiSelectTsx = fs.readFileSync(path.join(uiDir, 'Select.tsx'), 'utf8');
  const uiInputTsx = fs.readFileSync(path.join(uiDir, 'Input.tsx'), 'utf8');
  assert.ok(uiSelectTsx.includes('autoWidth'));
  assert.ok(uiInputTsx.includes('autoWidth'));
});

test('ADMIN-V2-SIDEBAR-UI-UPDATE Phases 01-02 (SBA-01..05): w-64 readability, flush filter clear UX, clean Database rows, and mobile drawer ARIA/focus isolation', () => {
  const sidebarTsx = fs.readFileSync(
    path.join(ADMIN_DIR, 'src', 'components', 'Sidebar.tsx'),
    'utf8'
  );
  const topBarTsx = fs.readFileSync(
    path.join(ADMIN_DIR, 'src', 'components', 'TopBar.tsx'),
    'utf8'
  );
  const appTsx = fs.readFileSync(path.join(ADMIN_DIR, 'src', 'App.tsx'), 'utf8');

  // Phase 01: SBA-01, SBA-04, SBA-05
  assert.ok(sidebarTsx.includes('w-64'));
  assert.ok(sidebarTsx.includes('Clear page filter'));
  assert.ok(sidebarTsx.includes('No pages loaded'));
  assert.ok(sidebarTsx.includes('No matching pages'));
  assert.ok(!sidebarTsx.includes('<Badge>DB</Badge>'));
  assert.ok(!sidebarTsx.includes('<Badge>REV</Badge>'));
  assert.ok(!sidebarTsx.includes('<Badge>JSON</Badge>'));

  // Phase 02: SBA-02, SBA-03
  assert.ok(sidebarTsx.includes('id="admin-sidebar"'));
  assert.ok(sidebarTsx.includes('invisible'));
  assert.ok(sidebarTsx.includes('md:visible'));
  assert.ok(sidebarTsx.includes('aria-current'));
  assert.ok(sidebarTsx.includes('focus-visible:outline-1'));
  assert.ok(sidebarTsx.includes('Close navigation'));
  assert.ok(sidebarTsx.includes('py-2'));
  assert.ok(topBarTsx.includes('aria-expanded={mobileOpen}'));
  assert.ok(topBarTsx.includes('aria-controls="admin-sidebar"'));
  assert.ok(appTsx.includes('mobileOpen={mobileNavOpen}'));
});

test('PRODUCTION-HARDENING-029 Phase 02 (BUG-02, BUG-07, BUG-08, BUG-10, BUG-13): ConfigSection focus/numeric guards, LiveData concurrency/validation, Admin ErrorBoundary/chunking/branding, and defaultChatId init', () => {
  const pkgJson = JSON.parse(fs.readFileSync(path.join(ADMIN_DIR, 'package.json'), 'utf8'));
  const lockJson = JSON.parse(fs.readFileSync(path.join(ADMIN_DIR, 'package-lock.json'), 'utf8'));
  const wranglerTemplate = fs.readFileSync(
    path.join(ADMIN_DIR, 'wrangler.template.toml'),
    'utf8'
  );
  const indexHtml = fs.readFileSync(path.join(ADMIN_DIR, 'index.html'), 'utf8');
  const adminVite = fs.readFileSync(path.join(ADMIN_DIR, 'vite.config.ts'), 'utf8');
  const mainTsx = fs.readFileSync(path.join(ADMIN_DIR, 'src', 'main.tsx'), 'utf8');
  const errorBoundaryPath = path.join(ADMIN_DIR, 'src', 'components', 'ErrorBoundary.tsx');
  const appTsx = fs.readFileSync(path.join(ADMIN_DIR, 'src', 'App.tsx'), 'utf8');
  const configSectionTsx = fs.readFileSync(
    path.join(ADMIN_DIR, 'src', 'components', 'ConfigSection.tsx'),
    'utf8'
  );
  const liveDataTsx = fs.readFileSync(
    path.join(ADMIN_DIR, 'src', 'components', 'LiveDataSection.tsx'),
    'utf8'
  );

  // BUG-02 & BUG-08: stable row IDs across edits, non-blocking draft row, numeric empty/invalid guard
  assert.ok(configSectionTsx.includes('lastCommittedSerializedRef'));
  assert.ok(configSectionTsx.includes('isDraft?: boolean'));
  assert.ok(configSectionTsx.includes('if (row.isDraft && !trimmedKey)'));
  assert.ok(configSectionTsx.includes('numErr'));
  assert.ok(configSectionTsx.includes("raw.trim() === '' || !Number.isFinite(Number(raw))"));

  // BUG-07: selective taskDrafts preservation, per-row busy locks, empty validation feedback
  assert.ok(liveDataTsx.includes('busyChatIds'));
  assert.ok(liveDataTsx.includes('busyTaskIds'));
  assert.ok(liveDataTsx.includes('runChatRowPatch'));
  assert.ok(liveDataTsx.includes('runTaskRowPatch'));
  assert.ok(liveDataTsx.includes('onValidationError'));
  assert.ok(!liveDataTsx.includes('${t.status}'));
  assert.ok(appTsx.includes('onValidationError={(msg) => setAlert'));

  // BUG-10 (Admin): ErrorBoundary, Vite manualChunks, clean branding
  assert.ok(fs.existsSync(errorBoundaryPath), 'admin/src/components/ErrorBoundary.tsx must exist');
  const ebTsx = fs.readFileSync(errorBoundaryPath, 'utf8');
  assert.ok(ebTsx.includes('Reload Control Center'));
  assert.ok(mainTsx.includes('<ErrorBoundary>'));
  assert.ok(adminVite.includes("return 'vendor-react'"));
  assert.ok(adminVite.includes("return 'vendor-icons'"));
  assert.equal(pkgJson.name, 'messenger-clone-admin');
  assert.equal(lockJson.name, 'messenger-clone-admin');
  assert.ok(wranglerTemplate.includes('name = "messenger-clone-admin"'));
  assert.ok(indexHtml.includes('Messenger Clone'));
  assert.ok(!indexHtml.includes('Test-project'));

  // BUG-13 (Admin): initial selectedChatId reads snap.config?.site?.defaultChatId
  assert.ok(appTsx.includes('snap.config?.site?.defaultChatId'));
});

test('CLOUDFLARE-DEPLOY Phase 02 (CF-05): admin/package.json npx wrangler + cf:dev/clean, inline favicon, admin/.env.example, VITE_API_BASE_URL fallback, and cross-origin CORS_ALLOWED_ORIGIN hint', async () => {
  const pkgJson = JSON.parse(
    fs.readFileSync(path.join(ADMIN_DIR, 'package.json'), 'utf8')
  ) as { scripts: Record<string, string> };
  const indexHtml = fs.readFileSync(path.join(ADMIN_DIR, 'index.html'), 'utf8');
  const envExamplePath = path.join(ADMIN_DIR, '.env.example');
  const apiTs = fs.readFileSync(path.join(ADMIN_DIR, 'src', 'api.ts'), 'utf8');

  // 1) package.json CLI parity (npx wrangler + cf:dev + clean)
  assert.equal(pkgJson.scripts.clean, 'rm -rf dist');
  assert.equal(
    pkgJson.scripts['cf:dev'],
    'npm run build && npx wrangler pages dev dist --port 3001'
  );
  assert.equal(
    pkgJson.scripts['cf:deploy'],
    'npm run build && npx wrangler pages deploy dist --project-name messenger-clone-admin'
  );

  // 2) inline SVG favicon & non-secret admin/.env.example
  assert.match(indexHtml, /<link\s+rel="icon"\s+type="image\/svg\+xml"/);
  assert.equal(fs.existsSync(envExamplePath), true);
  const envExample = fs.readFileSync(envExamplePath, 'utf8');
  assert.match(envExample, /VITE_API_BASE_URL=/);
  assert.doesNotMatch(envExample, /VITE_.*TOKEN|VITE_.*SECRET/i);

  // 3) VITE_API_BASE_URL fallback & cross-origin CORS hint in admin/src/api.ts
  assert.ok(apiTs.includes('import.meta.env.VITE_API_BASE_URL'));
  assert.ok(apiTs.includes('CORS_ALLOWED_ORIGIN='));

  const { loadSavedApiBaseUrl, apiFetch, AdminApiError } = await import(
    '../admin/src/api'
  );
  const prevWindow = (globalThis as { window?: unknown }).window;
  const prevFetch = globalThis.fetch;
  try {
    const mockStorage = new Map<string, string>();
    (globalThis as { window?: unknown }).window = {
      location: { origin: 'https://messenger-clone-admin.pages.dev' },
      localStorage: {
        getItem: (k: string) => mockStorage.get(k) ?? null,
        setItem: (k: string, v: string) => mockStorage.set(k, v),
      },
      setTimeout: globalThis.setTimeout.bind(globalThis),
      clearTimeout: globalThis.clearTimeout.bind(globalThis),
    };

    // Empty localStorage falls back to VITE_API_BASE_URL override when valid, else window.location.origin
    assert.equal(
      loadSavedApiBaseUrl('https://messenger-clone.pages.dev/'),
      'https://messenger-clone.pages.dev'
    );
    assert.equal(
      loadSavedApiBaseUrl(''),
      'https://messenger-clone-admin.pages.dev'
    );

    // Cross-origin fetch network failure includes CORS_ALLOWED_ORIGIN hint
    globalThis.fetch = (async () => {
      throw new TypeError('Failed to fetch');
    }) as unknown as typeof fetch;

    await assert.rejects(
      () =>
        apiFetch(
          'https://messenger-clone.pages.dev',
          'secret-token',
          '/api/admin/health'
        ),
      (err: unknown) =>
        err instanceof AdminApiError &&
        err.code === 'NETWORK_ERROR' &&
        err.message.includes(
          'CORS_ALLOWED_ORIGIN="https://messenger-clone-admin.pages.dev"'
        )
    );
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
    globalThis.fetch = prevFetch;
  }
});

test('ADMIN-SIDEBAR-EXACT-PAGE-NAME-UPDATE Phases 01-02 (PageN-01..04): Sidebar and App header resolve exact page folderName (ChatsPage, InstagramEntryPage, SupportPage, windowsLight)', () => {
  const typesTs = fs.readFileSync(path.join(ADMIN_DIR, 'src', 'types.ts'), 'utf8');
  const sidebarTsx = fs.readFileSync(
    path.join(ADMIN_DIR, 'src', 'components', 'Sidebar.tsx'),
    'utf8'
  );
  const appTsx = fs.readFileSync(path.join(ADMIN_DIR, 'src', 'App.tsx'), 'utf8');

  assert.ok(typesTs.includes('folderName?: string;'));
  assert.ok(sidebarTsx.includes('title: manifest?.folderName || meta?.title || pageId'));
  assert.ok(sidebarTsx.includes('item.metaTitle.toLowerCase().includes(query)'));
  assert.ok(
    appTsx.includes('sectionTitle = manifest?.folderName || manifest?.meta?.title || activePageId')
  );
});

test('ADMIN-V2-SIDEBAR-GROUP-DROPDOWN-UPDATE: groupwise page separation (Entry Pages / Target Pages), collapsible dropdown submenus, ARIA controls, and search auto-expand', () => {
  const sidebarTsx = fs.readFileSync(
    path.join(ADMIN_DIR, 'src', 'components', 'Sidebar.tsx'),
    'utf8'
  );

  // Strict domain-related group separation
  assert.ok(sidebarTsx.includes("if (groupKey === 'entry') return 'Entry Pages';"));
  assert.ok(sidebarTsx.includes("if (groupKey === 'trg') return 'Target Pages';"));
  assert.ok(sidebarTsx.includes("id: 'page-group:entry'"));
  assert.ok(sidebarTsx.includes("id: 'page-group:trg'"));

  // Collapsible dropdown controls & ARIA semantics for main group nav buttons
  assert.ok(sidebarTsx.includes('const toggleGroup = (groupId: string) =>'));
  assert.ok(sidebarTsx.includes('aria-expanded={systemOpen}'));
  assert.ok(sidebarTsx.includes('aria-controls="sidebar-group-system"'));
  assert.ok(sidebarTsx.includes('aria-expanded={isOpen}'));
  assert.ok(sidebarTsx.includes('aria-controls={submenuId}'));
  assert.ok(sidebarTsx.includes('aria-expanded={databaseOpen}'));
  assert.ok(sidebarTsx.includes('aria-controls="sidebar-group-database"'));
  assert.ok(sidebarTsx.includes('role="group"'));
  assert.ok(sidebarTsx.includes('ChevronDown'));
  assert.ok(sidebarTsx.includes('ChevronRight'));

  // Search auto-expand, active-section auto-expand, and zero redundant page badges
  assert.ok(sidebarTsx.includes('const isOpen = isSearching || Boolean(openGroups[bucket.id]);'));
  assert.ok(sidebarTsx.includes('lastAutoExpandedRef'));
  assert.ok(!sidebarTsx.includes('<Badge'));
});

test('CONFIG-SEPARATION-UX-UPDATE Phases 03-04 (CFG-01, CFG-02, ERR-CFG-04..05): clean Global App Config vs Chat & Profile Defaults separation and rebuilt admin/dist sync', () => {
  const typesTs = fs.readFileSync(path.join(ADMIN_DIR, 'src', 'types.ts'), 'utf8');
  const sidebarTsx = fs.readFileSync(
    path.join(ADMIN_DIR, 'src', 'components', 'Sidebar.tsx'),
    'utf8'
  );
  const configSectionTsx = fs.readFileSync(
    path.join(ADMIN_DIR, 'src', 'components', 'ConfigSection.tsx'),
    'utf8'
  );
  const appTsx = fs.readFileSync(path.join(ADMIN_DIR, 'src', 'App.tsx'), 'utf8');

  // AdminSection & Sidebar System group ('overview', 'global', 'messaging')
  assert.ok(typesTs.includes("| 'messaging'"));
  assert.ok(sidebarTsx.includes("onClick={() => onSelectSection('messaging')}"));
  assert.ok(sidebarTsx.includes('Chat &amp; Profile Defaults'));
  assert.ok(sidebarTsx.includes("activeSection === 'messaging'"));
  assert.ok(sidebarTsx.includes('<span className="font-mono text-[10px] font-normal">3</span>'));

  // ConfigSection optional sectionLabels preserves native pathParts
  assert.ok(configSectionTsx.includes('sectionLabels?: Record<string, string>;'));
  assert.ok(configSectionTsx.includes('sectionLabels?.[rawTitle] || formatConfigLabel(rawTitle)'));

  // Global App Config vs Chat & Profile Defaults separation & non-overwriting partial PATCH saves
  assert.ok(appTsx.includes("'messaging'"));
  assert.ok(appTsx.includes("sectionTitle = 'Chat & Profile Defaults';"));
  assert.ok(appTsx.includes('const globalTargetObj: Record<string, unknown>'));
  assert.ok(appTsx.includes('const messagingTargetObj: Record<string, unknown>'));
  assert.ok(appTsx.includes("popup: 'Shared Popup & Redirect Runner'"));
  assert.ok(appTsx.includes("site: 'Default Chat Selection'"));
  assert.ok(appTsx.includes("profiles: 'USA Girls Profile Generator'"));
  assert.ok(appTsx.includes("} else if (activeSection === 'messaging') {"));
  assert.ok(appTsx.includes('site: { defaultChatId: draftConfig?.site?.defaultChatId }'));
  assert.ok(appTsx.includes('site: { appName: draftConfig?.site?.appName }'));
  assert.equal(appTsx.includes('handleSaveConfigPatch(globalSections)'), false);

  // Built admin/dist/ assets reflect separated labels
  const adminAssetsDir = path.join(ADMIN_DIR, 'dist', 'assets');
  assert.ok(fs.existsSync(adminAssetsDir), 'admin/dist/assets must exist');
  const bundleText = fs
    .readdirSync(adminAssetsDir)
    .filter((f) => f.endsWith('.js'))
    .map((f) => fs.readFileSync(path.join(adminAssetsDir, f), 'utf8'))
    .join('\n');
  assert.ok(bundleText.includes('Chat & Profile Defaults'));
  assert.ok(bundleText.includes('Shared Popup & Redirect Runner'));
  assert.ok(bundleText.includes('USA Girls Profile Generator'));
});

test('POPUP-SETTINGS-HYBRID Phase 04 (POP-04, ERR-POP-06): Admin V2 exposes all 8 shared popup controls with scoped PATCH and synced admin/dist bundle', () => {
  const appTsx = fs.readFileSync(path.join(ADMIN_DIR, 'src', 'App.tsx'), 'utf8');

  // Shared popup UX controls exposed in globalTargetObj.popup and scoped PATCH save
  for (const field of [
    'cancelLabel',
    'lockPopup',
    'closeOnBackdropClick',
    'backdropBlur',
    'showCloseIcon',
    'showIgnoreButton',
    'allowEscapeClose',
    'showOncePerSession',
  ]) {
    assert.ok(
      appTsx.includes(`draftConfig.popup?.${field}`),
      `globalTargetObj.popup must expose ${field}`
    );
    assert.ok(
      appTsx.includes(`draftConfig?.popup?.${field}`),
      `Global Save Changes scoped PATCH must include ${field}`
    );
  }

  // Legacy per-entry autoShow fields remain excluded from Global App Config PATCH
  assert.equal(appTsx.includes('draftConfig?.popup?.autoShowOnEntry'), false);
  assert.equal(appTsx.includes('draftConfig?.popup?.autoShowDelayMs'), false);

  // Rebuilt admin/dist/ bundle contains all new shared popup settings
  const adminAssetsDir = path.join(ADMIN_DIR, 'dist', 'assets');
  const bundleText = fs
    .readdirSync(adminAssetsDir)
    .filter((f) => f.endsWith('.js'))
    .map((f) => fs.readFileSync(path.join(adminAssetsDir, f), 'utf8'))
    .join('\n');
  assert.ok(bundleText.includes('Shared Popup & Redirect Runner'));
  assert.ok(bundleText.includes('lockPopup'));
  assert.ok(bundleText.includes('closeOnBackdropClick'));
  assert.ok(bundleText.includes('showIgnoreButton'));
  assert.ok(bundleText.includes('allowEscapeClose'));
  assert.ok(bundleText.includes('showOncePerSession'));
  assert.ok(bundleText.includes('showCloseIcon'));
  assert.ok(bundleText.includes('backdropBlur'));
  assert.ok(bundleText.includes('cancelLabel'));
});

test('ADMIN-V2-SESSION-PERSISTENCE-UPDATE: persists admin session in sessionStorage across refreshes, rejects corrupt/non-http entries, and clears on disconnect/401', async () => {
  const { loadSavedAdminSession, saveAdminSession, clearAdminSession } = await import(
    '../admin/src/api'
  );
  const prevWindow = (globalThis as { window?: unknown }).window;
  try {
    const sessionMap = new Map<string, string>();
    (globalThis as { window?: unknown }).window = {
      location: { origin: 'https://admin.example.com' },
      sessionStorage: {
        getItem: (k: string) => sessionMap.get(k) ?? null,
        setItem: (k: string, v: string) => sessionMap.set(k, v),
        removeItem: (k: string) => sessionMap.delete(k),
      },
    };

    // Empty storage returns null
    assert.equal(loadSavedAdminSession(), null);

    // Valid HTTP/HTTPS session saves and loads normalized URL + token
    saveAdminSession('https://app.example.com///', 'secret-token-123');
    assert.deepEqual(loadSavedAdminSession(), {
      apiBaseUrl: 'https://app.example.com',
      authToken: 'secret-token-123',
    });

    // Supports empty token (local unauthenticated dev mode)
    saveAdminSession('http://localhost:3000/', '');
    assert.deepEqual(loadSavedAdminSession(), {
      apiBaseUrl: 'http://localhost:3000',
      authToken: '',
    });

    // Rejects javascript: or invalid URLs when saving
    clearAdminSession();
    saveAdminSession('javascript:alert(1)', 'tok');
    assert.equal(loadSavedAdminSession(), null);

    // Safely returns null on corrupt JSON or invalid stored shape
    sessionMap.set('admin-v2-session', '{bad-json');
    assert.equal(loadSavedAdminSession(), null);
    sessionMap.set(
      'admin-v2-session',
      JSON.stringify({ apiBaseUrl: 'ftp://bad.example.com', authToken: 'tok' })
    );
    assert.equal(loadSavedAdminSession(), null);

    // clearAdminSession removes stored session cleanly
    saveAdminSession('https://app.example.com', 'tok-2');
    assert.ok(loadSavedAdminSession());
    clearAdminSession();
    assert.equal(loadSavedAdminSession(), null);

    // Throwing sessionStorage never crashes
    (globalThis as { window?: unknown }).window = {
      location: { origin: 'https://admin.example.com' },
      sessionStorage: {
        getItem: () => {
          throw new Error('SecurityError');
        },
        setItem: () => {
          throw new Error('QuotaExceededError');
        },
        removeItem: () => {
          throw new Error('SecurityError');
        },
      },
    };
    assert.doesNotThrow(() => saveAdminSession('https://app.example.com', 'tok'));
    assert.equal(loadSavedAdminSession(), null);
    assert.doesNotThrow(() => clearAdminSession());
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
  }

  // Verify App.tsx, AuthGate.tsx, and rebuilt admin/dist/ wire auto-restore + disconnect cleanup
  const appTsx = fs.readFileSync(path.join(ADMIN_DIR, 'src', 'App.tsx'), 'utf8');
  const authGateTsx = fs.readFileSync(
    path.join(ADMIN_DIR, 'src', 'components', 'AuthGate.tsx'),
    'utf8'
  );
  assert.ok(appTsx.includes('loadSavedAdminSession()'));
  assert.ok(appTsx.includes('saveAdminSession(normalized, token)'));
  assert.ok(appTsx.includes('clearAdminSession()'));
  assert.ok(appTsx.includes('err.status === 401 || err.status === 403'));
  assert.ok(authGateTsx.includes('Restoring active admin session...'));

  const adminAssetsDir = path.join(ADMIN_DIR, 'dist', 'assets');
  const bundleText = fs
    .readdirSync(adminAssetsDir)
    .filter((f) => f.endsWith('.js'))
    .map((f) => fs.readFileSync(path.join(adminAssetsDir, f), 'utf8'))
    .join('\n');
  assert.ok(bundleText.includes('admin-v2-session'));
  assert.ok(bundleText.includes('Restoring active admin session...'));

  const rawIndexHtml = fs.readFileSync(path.join(ADMIN_DIR, 'index.html'), 'utf8');
  const distIndexHtml = fs.readFileSync(
    path.join(ADMIN_DIR, 'dist', 'index.html'),
    'utf8'
  );
  assert.ok(rawIndexHtml.includes('<body class="antialiased">'));
  assert.ok(distIndexHtml.includes('<body class="antialiased">'));
  assert.equal(rawIndexHtml.includes('bg-zinc-50'), false);
  assert.equal(distIndexHtml.includes('bg-zinc-50'), false);
});

test('ADMIN-PANEL-HARDENING Phase 02 (ADMIN-UI-06, ADMIN-UI-07): /api/admin/config sync, If-Match forwarding, fetchConfigHistory error propagation, 401 session clear, and Vite missing /admin/assets 404', async () => {
  const {
    connectAndSync,
    fetchConfigHistory,
    saveConfigPatch,
    resetConfigToDefaults,
    rollbackConfigSnapshot,
    AdminApiError,
  } = await import('../admin/src/api');

  const prevWindow = (globalThis as { window?: unknown }).window;
  const prevFetch = globalThis.fetch;
  const calls: Array<{ url: string; method: string; ifMatch: string | null }> = [];
  try {
    (globalThis as { window?: unknown }).window = {
      location: { origin: 'https://admin.example.com' },
      setTimeout: globalThis.setTimeout.bind(globalThis),
      clearTimeout: globalThis.clearTimeout.bind(globalThis),
    };

    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const headers = new Headers(init?.headers || {});
      calls.push({
        url,
        method: init?.method || 'GET',
        ifMatch: headers.get('if-match'),
      });

      if (url.endsWith('/api/admin/health')) {
        return new Response(
          JSON.stringify({ ok: true, service: 'messenger-clone-api', runtime: 'node', storageMode: 'sqlite', storageHealthy: true, timestamp: '' }),
          { status: 200 }
        );
      }
      if (url.endsWith('/api/admin/schema')) {
        return new Response(
          JSON.stringify({ manifests: {}, entryPageIds: [], trgPageIds: [], trgRouteIds: [], defaultGlobalConfig: {}, defaultPagesConfig: {} }),
          { status: 200 }
        );
      }
      if (url.endsWith('/api/admin/config')) {
        if ((init?.method || 'GET') === 'GET') {
          return new Response(
            JSON.stringify({
              config: { site: { appName: 'Admin Direct' } },
              chats: [{ id: 1, name: 'Test User' }],
              threadsByChatId: { '1': [] },
              profileConfig: { mode: 'default', scope: 'direct' },
              configRevision: 'deadbeef',
            }),
            { status: 200 }
          );
        }
        return new Response(
          JSON.stringify({
            config: { site: { appName: 'Updated' } },
            configRevision: 'cafebabe',
          }),
          { status: 200 }
        );
      }
      if (url.endsWith('/api/admin/config/history')) {
        return new Response(JSON.stringify({ history: [] }), { status: 200 });
      }
      if (url.endsWith('/api/admin/tasks')) {
        return new Response(JSON.stringify({ tasks: [] }), { status: 200 });
      }
      if (url.endsWith('/api/admin/config/reset') || url.endsWith('/api/admin/config/rollback')) {
        return new Response(
          JSON.stringify({ config: { site: { appName: 'Restored' } }, configRevision: '12345678' }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({ error: 'unexpected', code: 'UNEXPECTED' }), { status: 500 });
    }) as unknown as typeof fetch;

    const snap = await connectAndSync('https://api.example.com', 'tok-123');
    assert.equal(snap.configRevision, 'deadbeef');
    assert.equal(snap.chats.length, 1);
    assert.ok(calls.some((c) => c.url.endsWith('/api/admin/config')));
    assert.equal(calls.some((c) => c.url.endsWith('/api/config')), false);
    assert.equal(calls.some((c) => c.url.endsWith('/api/chats')), false);

    await saveConfigPatch('https://api.example.com', 'tok-123', { site: { appName: 'X' } }, 'deadbeef');
    await resetConfigToDefaults('https://api.example.com', 'tok-123', 'cafebabe');
    await rollbackConfigSnapshot('https://api.example.com', 'tok-123', 'snap-1', '12345678');

    const patchCall = calls.find((c) => c.method === 'PATCH' && c.url.endsWith('/api/admin/config'));
    const resetCall = calls.find((c) => c.url.endsWith('/api/admin/config/reset'));
    const rollbackCall = calls.find((c) => c.url.endsWith('/api/admin/config/rollback'));
    assert.equal(patchCall?.ifMatch, 'deadbeef');
    assert.equal(resetCall?.ifMatch, 'cafebabe');
    assert.equal(rollbackCall?.ifMatch, '12345678');

    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ error: 'Token expired', code: 'UNAUTHORIZED' }), {
        status: 401,
      })) as unknown as typeof fetch;
    await assert.rejects(
      () => fetchConfigHistory('https://api.example.com', 'bad-tok'),
      (err: unknown) => err instanceof AdminApiError && err.status === 401
    );
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
    globalThis.fetch = prevFetch;
  }

  // Static assertions for App.tsx centralized 401/403 session cleanup, Vite missing asset 404, and rebuilt bundle
  const appTsx = fs.readFileSync(path.join(ADMIN_DIR, 'src', 'App.tsx'), 'utf8');
  assert.ok(appTsx.includes('const handleActionError ='));
  assert.ok(appTsx.includes('configRevision'));

  const rootVite = fs.readFileSync(path.join(ROOT_DIR, 'vite.config.ts'), 'utf8');
  assert.ok(rootVite.includes("rel.startsWith('assets/') || path.extname(rel) !== ''"));
  assert.ok(rootVite.includes("res.end('Asset not found')"));

  const adminAssetsDir = path.join(ADMIN_DIR, 'dist', 'assets');
  const bundleText = fs
    .readdirSync(adminAssetsDir)
    .filter((f) => f.endsWith('.js'))
    .map((f) => fs.readFileSync(path.join(adminAssetsDir, f), 'utf8'))
    .join('\n');
  assert.ok(bundleText.includes('/api/admin/config'));
  assert.ok(bundleText.includes('If-Match'));
});

test('ADMIN-PANEL-HARDENING Phase 03 (ADMIN-UI-01..05, ADMIN-BE-02 UI sync): cross-section diff save, beforeunload, JsonInspector validation, ConfigSection numeric/enum/mapping guards, scaled 1440px preview, LiveData UX, and rebuilt bundle', () => {
  const appTsx = fs.readFileSync(path.join(ADMIN_DIR, 'src', 'App.tsx'), 'utf8');
  const configSectionTsx = fs.readFileSync(
    path.join(ADMIN_DIR, 'src', 'components', 'ConfigSection.tsx'),
    'utf8'
  );
  const jsonInspectorTsx = fs.readFileSync(
    path.join(ADMIN_DIR, 'src', 'components', 'JsonInspectorSection.tsx'),
    'utf8'
  );
  const previewTsx = fs.readFileSync(
    path.join(ADMIN_DIR, 'src', 'components', 'LivePreviewPane.tsx'),
    'utf8'
  );
  const liveDataTsx = fs.readFileSync(
    path.join(ADMIN_DIR, 'src', 'components', 'LiveDataSection.tsx'),
    'utf8'
  );

  // ADMIN-UI-01 & ADMIN-BE-02 UI sync
  assert.ok(appTsx.includes('function computeConfigDiffPatch('));
  assert.ok(appTsx.includes('function mergeConfigPatches('));
  assert.ok(appTsx.includes('syncedConfig'));
  assert.ok(appTsx.includes('hasUnsavedChanges'));
  assert.ok(appTsx.includes("window.addEventListener('beforeunload'"));
  assert.ok(appTsx.includes('setChats(res.chats)'));
  assert.ok(appTsx.includes('setProfileConfig(res.profileConfig)'));
  assert.ok(appTsx.includes('controlledRawText={jsonInspectorDraft}'));
  assert.ok(appTsx.includes('onDirtyChange={setLiveDataDirty}'));

  // ADMIN-UI-02: JsonInspector live validation, dirty sync, Discard, and no-op Save guard
  assert.ok(jsonInspectorTsx.includes('aria-invalid={!parseResult.ok}'));
  assert.ok(jsonInspectorTsx.includes('role="alert"'));
  assert.ok(jsonInspectorTsx.includes('Discard Edits'));
  assert.ok(jsonInspectorTsx.includes('disabled={saving || !parseResult.ok || !hasConfigChanges}'));
  assert.ok(jsonInspectorTsx.includes('Invalid JSON'));

  // ADMIN-UI-03: ConfigSection numeric bounds, draft mapping warning, and enum fallback
  assert.ok(configSectionTsx.includes('function getNumericRule('));
  assert.ok(configSectionTsx.includes('function validateNumericDraft('));
  assert.ok(configSectionTsx.includes('Enter an integer between 500 and 60000 ms.'));
  assert.ok(configSectionTsx.includes('Enter an integer between 0 and 120000 ms.'));
  assert.ok(configSectionTsx.includes('Enter a positive integer (>= 1).'));
  assert.ok(configSectionTsx.includes('Enter a trigger key for the new mapping row or remove it.'));
  assert.ok(configSectionTsx.includes('!enumOpts.includes(currentVal)'));

  // ADMIN-UI-04: True scaled 1440px desktop preview via ResizeObserver
  assert.ok(previewTsx.includes('DESKTOP_VIRTUAL_WIDTH = 1440'));
  assert.ok(previewTsx.includes('ResizeObserver'));
  assert.ok(previewTsx.includes('transform: `scale(${desktopScale})`'));
  assert.ok(previewTsx.includes('origin-top-left'));

  // ADMIN-UI-05: LiveData seed validation, empty-chats guard, and modified row cues
  assert.ok(liveDataTsx.includes('seedInvalid'));
  assert.ok(liveDataTsx.includes('aria-invalid={seedInvalid}'));
  assert.ok(liveDataTsx.includes('No chats available'));
  assert.ok(liveDataTsx.includes('disabled={!hasChats || !selectedChatExists || msgBusy}'));
  assert.ok(liveDataTsx.includes('rowEdited'));
  assert.ok(liveDataTsx.includes('taskEdited'));
  assert.ok(liveDataTsx.includes("variant={rowEdited ? 'primary' : 'secondary'}"));
  assert.ok(liveDataTsx.includes("variant={taskEdited ? 'primary' : 'secondary'}"));

  // Rebuilt admin/dist/ assets reflect Phase 03 fixes
  const adminAssetsDir = path.join(ADMIN_DIR, 'dist', 'assets');
  const bundleText = fs
    .readdirSync(adminAssetsDir)
    .filter((f) => f.endsWith('.js'))
    .map((f) => fs.readFileSync(path.join(adminAssetsDir, f), 'utf8'))
    .join('\n');
  assert.ok(bundleText.includes('Enter an integer between 500 and 60000 ms.'));
  assert.ok(bundleText.includes('No chats available'));
  assert.ok(bundleText.includes('beforeunload'));
  assert.ok(bundleText.includes('Discard Edits'));
});

test('USER-PORTAL-ADMIN-SYNC Phase 02 (SYNC-04, SYNC-06, SYNC-07, SYNC-09): randomizeOnReload warning, page-aware LivePreviewPane, legacy-free JsonInspector, live chat Select, and rebuilt bundle', async () => {
  const { resolveSectionPreviewQuery, buildPreviewRouteOptions } = await import(
    '../admin/src/components/LivePreviewPane'
  );
  const { stripDisplayOnlyKeys, findDeprecatedLegacyPopupKeys } = await import(
    '../admin/src/components/JsonInspectorSection'
  );

  // SYNC-06 & ERR-SYNC-08: page-aware preview routing & safe fallback
  const sampleSchema = {
    manifests: {
      'facebook-messenger': {
        pageId: 'facebook-messenger',
        folderName: 'ChatsPage',
        group: 'entry',
        routeIds: ['facebook-messenger'],
      },
      'instagram-direct': {
        pageId: 'instagram-direct',
        folderName: 'InstagramEntryPage',
        group: 'entry',
        routeIds: ['instagram-direct'],
      },
      'support-center': {
        pageId: 'support-center',
        folderName: 'SupportPage',
        group: 'trg',
        routeIds: ['support-help', 'support-privacy', 'support-account'],
      },
      'windows-light-page': {
        pageId: 'windows-light-page',
        folderName: 'windowsLight',
        group: 'trg',
        routeIds: ['windows-light'],
      },
    },
    entryPageIds: ['facebook-messenger', 'instagram-direct'],
    trgPageIds: ['support-center', 'windows-light-page'],
    trgRouteIds: ['support-help', 'support-privacy', 'support-account', 'windows-light'],
    defaultGlobalConfig: {},
    defaultPagesConfig: {},
  };

  assert.deepEqual(resolveSectionPreviewQuery('global', sampleSchema), {
    query: '',
    label: 'Global Default (/)',
  });
  assert.deepEqual(resolveSectionPreviewQuery('page:instagram-direct', sampleSchema), {
    query: 'entry=instagram-direct',
    label: 'InstagramEntryPage',
  });
  assert.deepEqual(resolveSectionPreviewQuery('page:support-center', sampleSchema), {
    query: 'view=support&trg=support-help',
    label: 'SupportPage (support-help)',
  });
  assert.deepEqual(resolveSectionPreviewQuery('page:windows-light-page', sampleSchema), {
    query: 'view=support&trg=windows-light',
    label: 'windowsLight (windows-light)',
  });
  assert.deepEqual(resolveSectionPreviewQuery('page:deleted-page', sampleSchema), {
    query: '',
    label: 'Global Default (/)',
  });

  const routeOpts = buildPreviewRouteOptions(sampleSchema);
  assert.equal(routeOpts[0]?.value, 'root');
  assert.ok(routeOpts.some((o) => o.value === 'entry:instagram-direct'));
  assert.ok(routeOpts.some((o) => o.value === 'trg:windows-light'));
  assert.ok(routeOpts.some((o) => o.value === 'trg:support-help'));

  // SYNC-07 & ERR-SYNC-07: deprecated legacy popup keys stripped & detected
  const rawWithLegacy = {
    schemaVersion: 1,
    popup: {
      enabled: true,
      autoShowOnEntry: true,
      autoShowDelayMs: 2500,
      continueLabel: 'Continue',
    },
  };
  assert.deepEqual(findDeprecatedLegacyPopupKeys(rawWithLegacy), [
    'popup.autoShowOnEntry',
    'popup.autoShowDelayMs',
  ]);
  const cleaned = stripDisplayOnlyKeys(rawWithLegacy);
  assert.equal('schemaVersion' in cleaned, false);
  const cleanedPopup = cleaned.popup as Record<string, unknown>;
  assert.equal('autoShowOnEntry' in cleanedPopup, false);
  assert.equal('autoShowDelayMs' in cleanedPopup, false);
  assert.equal(cleanedPopup.enabled, true);
  assert.equal(cleanedPopup.continueLabel, 'Continue');
  assert.deepEqual(findDeprecatedLegacyPopupKeys(cleaned), []);

  // Source & rebuilt bundle assertions for SYNC-04, SYNC-06, SYNC-07, SYNC-09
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
  const jsonInspectorTsx = fs.readFileSync(
    path.join(ADMIN_DIR, 'src', 'components', 'JsonInspectorSection.tsx'),
    'utf8'
  );

  assert.ok(appTsx.includes('chats={chats}'));
  assert.ok(appTsx.includes('randomizeOnReload={Boolean(draftConfig?.profiles?.randomizeOnReload)}'));
  assert.ok(appTsx.includes("onOpenProfileDefaults={() => setActiveSection('messaging')}"));
  assert.ok(appTsx.includes('activeSection={activeSection}'));
  assert.ok(liveDataTsx.includes('data-randomize-warning="true"'));
  assert.ok(liveDataTsx.includes('Open Profile Defaults'));
  assert.ok(configSectionTsx.includes("pathStr === 'site.defaultChatId' && chats && chats.length > 0"));
  assert.ok(configSectionTsx.includes('(Not in live chats)'));
  assert.ok(previewTsx.includes('aria-label="Preview route"'));
  assert.ok(jsonInspectorTsx.includes('data-deprecated-keys-warning="true"'));

  const adminAssetsDir = path.join(ADMIN_DIR, 'dist', 'assets');
  const bundleText = fs
    .readdirSync(adminAssetsDir)
    .filter((f) => f.endsWith('.js'))
    .map((f) => fs.readFileSync(path.join(adminAssetsDir, f), 'utf8'))
    .join('\n');
  assert.ok(bundleText.includes('Open Profile Defaults'));
  assert.ok(bundleText.includes('Preview route'));
  assert.ok(bundleText.includes('Deprecated legacy key(s) detected:'));
  assert.ok(bundleText.includes('Not in live chats'));
});

test('VID-OXO-01-ENTRY-PAGE-UPDATE Phase 02 (VID-03, VID-04, ERR-VID-06): field-aware non-DelayMs numeric rules, vid-oxo-01 preview resolution, and rebuilt admin/dist sync', async () => {
  const { getNumericRule } = await import('../admin/src/components/ConfigSection');
  const { resolveSectionPreviewQuery, buildPreviewRouteOptions } = await import(
    '../admin/src/components/LivePreviewPane'
  );

  // *DelayMs fields keep ms bounds
  assert.deepEqual(getNumericRule('pages.vid-oxo-01.entryPopup.autoShowDelayMs', 'autoShowDelayMs'), {
    min: 0,
    max: 120000,
    integer: true,
    hint: 'Enter an integer between 0 and 120000 ms.',
  });

  // Layout & count fields use clean domain bounds without ms suffix
  assert.deepEqual(getNumericRule('pages.vid-oxo-01.layout.desktopColumns', 'desktopColumns'), {
    min: 1,
    max: 6,
    integer: true,
    hint: 'Enter an integer between 1 and 6.',
  });
  assert.deepEqual(getNumericRule('pages.vid-oxo-01.layout.mobileColumns', 'mobileColumns'), {
    min: 1,
    max: 4,
    integer: true,
    hint: 'Enter an integer between 1 and 4.',
  });
  assert.deepEqual(getNumericRule('pages.vid-oxo-01.layout.portraitColumns', 'portraitColumns'), {
    min: 1,
    max: 4,
    integer: true,
    hint: 'Enter an integer between 1 and 4.',
  });
  assert.deepEqual(getNumericRule('pages.vid-oxo-01.layout.contentWidthPercent', 'contentWidthPercent'), {
    min: 50,
    max: 100,
    integer: true,
    hint: 'Enter an integer between 50 and 100 (%).',
  });
  assert.deepEqual(getNumericRule('pages.vid-oxo-01.layout.maxWidthPx', 'maxWidthPx'), {
    min: 600,
    max: 2400,
    integer: true,
    hint: 'Enter an integer between 600 and 2400 px.',
  });
  assert.deepEqual(getNumericRule('pages.vid-oxo-01.videoGrid.videosPerPage', 'videosPerPage'), {
    min: 1,
    max: 100,
    integer: true,
    hint: 'Enter an integer between 1 and 100.',
  });
  assert.deepEqual(getNumericRule('pages.vid-oxo-01.layout.cardRadiusPx', 'cardRadiusPx'), {
    min: 0,
    max: 24,
    integer: true,
    hint: 'Enter an integer between 0 and 24 px.',
  });
  assert.deepEqual(getNumericRule('pages.vid-oxo-01.customCounter', 'customCounter'), {
    min: 0,
    max: 120000,
    integer: true,
    hint: 'Enter an integer between 0 and 120000.',
  });

  // LivePreviewPane resolves vid-oxo-01 automatically
  const schemaWithVidOxo = {
    manifests: {
      'vid-oxo-01': {
        pageId: 'vid-oxo-01',
        folderName: 'VidOxo01EntryPage',
        group: 'entry' as const,
        routeIds: ['vid-oxo-01'],
      },
    },
    entryPageIds: ['vid-oxo-01'],
    trgPageIds: [],
    trgRouteIds: [],
    defaultGlobalConfig: {},
    defaultPagesConfig: {},
  };
  assert.deepEqual(resolveSectionPreviewQuery('page:vid-oxo-01', schemaWithVidOxo), {
    query: 'entry=vid-oxo-01',
    label: 'VidOxo01EntryPage',
  });
  const opts = buildPreviewRouteOptions(schemaWithVidOxo);
  assert.ok(opts.some((o) => o.value === 'entry:vid-oxo-01'));

  // Rebuilt admin/dist/ assets reflect updated numeric hints
  const adminAssetsDir = path.join(ADMIN_DIR, 'dist', 'assets');
  const bundleText = fs
    .readdirSync(adminAssetsDir)
    .filter((f) => f.endsWith('.js'))
    .map((f) => fs.readFileSync(path.join(adminAssetsDir, f), 'utf8'))
    .join('\n');
  assert.ok(bundleText.includes('Enter an integer between 50 and 100 (%).'));
  assert.ok(bundleText.includes('Enter an integer between 600 and 2400 px.'));
  assert.ok(bundleText.includes('Enter an integer between 0 and 24 px.'));
  assert.ok(bundleText.includes('Enter an integer between 1 and 100.'));
  assert.ok(bundleText.includes('Enter an integer between 0 and 120000.'));
});
