/* Page Manager — Dev-Only & Standalone Browser Session Editor */
const EXCLUDED_EXPORT_PREFIXES = [
  'manage/',
  'node_modules/',
  'dist/',
  'admin/node_modules/',
  'admin/dist/',
  'admin/.wrangler/',
  'manage/.wrangler/',
  '.wrangler/',
  '.git/',
  'data/',
  '.aistudio/',
  'public/assets/aistudio/',
];

const session = {
  projectName: 'messenger-clone',
  files: new Map(), // relativePath -> Uint8Array | string
  manifests: [],    // parsed page.manifest.json objects
  added: [],
  removed: [],
  modifiedFiles: new Set(),
};

let detailPageId = null;
let detailFlatRows = [];
let detailMetaDraft = null;
let deleteTargetId = null;

function normalizeSafeRelativePath(rawPath) {
  if (typeof rawPath !== 'string' || rawPath.includes('\0')) return null;
  const normalized = rawPath.replace(/\\/g, '/').replace(/^\/+/, '');
  if (!normalized) return null;
  const segments = normalized.split('/');
  if (segments.some((seg) => seg === '' || seg === '.' || seg === '..')) return null;
  return normalized;
}

function shouldExcludePath(relPath) {
  const norm = relPath.replace(/\\/g, '/').replace(/^\/+/, '');
  if (EXCLUDED_EXPORT_PREFIXES.some((prefix) => norm.startsWith(prefix))) {
    return true;
  }
  if (/(^|\/)(node_modules|\.wrangler|\.aistudio)\//.test(norm)) {
    return true;
  }
  const baseName = norm.split('/').pop() || '';
  if (
    norm.startsWith('coverage/') ||
    norm.startsWith('build/') ||
    baseName === '.DS_Store' ||
    baseName === '.dev.vars' ||
    baseName === 'wrangler.toml' ||
    baseName.endsWith('.log') ||
    baseName.endsWith('.sqlite') ||
    baseName.endsWith('.db') ||
    baseName.endsWith('.db-wal') ||
    baseName.endsWith('.db-shm')
  ) {
    return true;
  }
  if (baseName.startsWith('.env') && baseName !== '.env.example') {
    return true;
  }
  return false;
}

function stripTopFolderIfUniform(paths) {
  if (paths.length === 0) return '';
  const firstSeg = paths[0].split('/')[0];
  if (!firstSeg) return '';
  const allMatch = paths.every((p) => p.startsWith(firstSeg + '/'));
  return allMatch ? firstSeg + '/' : '';
}

function openModal(id) {
  document.getElementById(id).classList.add('active');
}
function closeModal(id) {
  document.getElementById(id).classList.remove('active');
}
document.querySelectorAll('.modal-backdrop').forEach((b) => {
  b.addEventListener('click', (e) => {
    if (e.target === b) b.classList.remove('active');
  });
});

document.querySelectorAll('.nav-item').forEach((item) => {
  item.addEventListener('click', () => {
    document.querySelectorAll('.nav-item').forEach((i) => {
      i.classList.remove('active');
      if (typeof i.removeAttribute === 'function') i.removeAttribute('aria-current');
    });
    item.classList.add('active');
    if (typeof item.setAttribute === 'function') item.setAttribute('aria-current', 'page');
    document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
    document.getElementById('view-' + item.dataset.view).classList.add('active');
  });
});

function showToast(type, msg) {
  const c = document.getElementById('toastContainer');
  const t = document.createElement('div');
  t.className = 'toast ' + type;
  const icons = { success: '✓', error: '✕', info: 'ℹ' };
  t.innerHTML = `<span>${icons[type] || 'ℹ'}</span><span>${escapeHtml(msg)}</span>`;
  c.appendChild(t);
  setTimeout(() => t.remove(), 3200);
}

let logCount = 0;
function addLog(type, msg) {
  const panel = document.getElementById('logsPanel');
  const time = new Date().toLocaleTimeString('en-US', { hour12: false });
  const line = document.createElement('div');
  line.className = 'log-line ' + type;
  line.innerHTML = `<span class="log-time">${time}</span><span class="log-msg">${escapeHtml(msg)}</span>`;
  panel.appendChild(line);
  panel.scrollTop = panel.scrollHeight;
  document.getElementById('navLogCount').textContent = String(++logCount);
}
function clearLogs() {
  document.getElementById('logsPanel').innerHTML = '';
  logCount = 0;
  document.getElementById('navLogCount').textContent = '0';
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));
}

const FORBIDDEN_MANIFEST_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const VALID_SLUG_RE = /^[a-zA-Z0-9][a-zA-Z0-9-]*$/;
const VALID_FOLDER_NAME_RE = /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/;
const ALLOWED_MANIFEST_ROOT_KEYS = new Set([
  'schemaVersion',
  'pageId',
  'group',
  'folderName',
  'routeIds',
  'meta',
  'assets',
  'config',
]);
const ALLOWED_MANIFEST_META_KEYS = new Set([
  'title',
  'label',
  'description',
  'providerName',
  'category',
  'responseEta',
]);
const OPTIONAL_MANIFEST_META_STRINGS = ['providerName', 'category', 'responseEta'];
const ALLOWED_MANIFEST_ASSETS_KEYS = new Set(['photos', 'videos', 'audio']);

function findUnknownKey(obj, allowed) {
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) return key;
  }
  return null;
}

function hasForbiddenKeyDeep(value, depth = 0) {
  if (depth > 32 || value === null || typeof value !== 'object') return false;
  if (Array.isArray(value)) {
    return value.some((item) => hasForbiddenKeyDeep(item, depth + 1));
  }
  for (const [k, v] of Object.entries(value)) {
    if (FORBIDDEN_MANIFEST_KEYS.has(k)) return true;
    if (hasForbiddenKeyDeep(v, depth + 1)) return true;
  }
  return false;
}

function isStringRecordMap(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
  for (const [k, v] of Object.entries(obj)) {
    if (FORBIDDEN_MANIFEST_KEYS.has(k)) return false;
    if (typeof v !== 'string') return false;
  }
  return true;
}

function validateManifestObject(m) {
  if (!m || typeof m !== 'object' || Array.isArray(m)) return 'Manifest must be a JSON object.';
  const unknownRootKey = findUnknownKey(m, ALLOWED_MANIFEST_ROOT_KEYS);
  if (unknownRootKey) return `Unknown manifest property "${unknownRootKey}".`;
  if (m.schemaVersion !== 1) return 'schemaVersion must be 1.';
  if (typeof m.pageId !== 'string' || !VALID_SLUG_RE.test(m.pageId)) {
    return 'Invalid pageId (must be alphanumeric/hyphen slug without whitespace).';
  }
  if (m.group !== 'entry' && m.group !== 'trg') return 'group must be "entry" or "trg".';
  if (typeof m.folderName !== 'string' || !VALID_FOLDER_NAME_RE.test(m.folderName)) {
    return 'Invalid folderName (must be alphanumeric/hyphen/underscore directory name).';
  }
  if (
    !Array.isArray(m.routeIds) ||
    m.routeIds.length === 0 ||
    m.routeIds.some((r) => typeof r !== 'string' || !VALID_SLUG_RE.test(r))
  ) {
    return 'routeIds must be a non-empty array of valid route slugs.';
  }
  const seenRouteIds = new Set();
  for (const r of m.routeIds) {
    if (seenRouteIds.has(r)) return `Duplicate routeId "${r}" inside manifest.`;
    seenRouteIds.add(r);
  }
  if (!m.meta || typeof m.meta !== 'object' || Array.isArray(m.meta)) return 'meta object required.';
  const unknownMetaKey = findUnknownKey(m.meta, ALLOWED_MANIFEST_META_KEYS);
  if (unknownMetaKey) return `Unknown manifest meta property "${unknownMetaKey}".`;
  if (
    typeof m.meta.title !== 'string' || !m.meta.title.trim() ||
    typeof m.meta.label !== 'string' || !m.meta.label.trim() ||
    typeof m.meta.description !== 'string' || !m.meta.description.trim()
  ) {
    return 'meta.title, meta.label, and meta.description must be non-empty strings.';
  }
  for (const optKey of OPTIONAL_MANIFEST_META_STRINGS) {
    const optVal = m.meta[optKey];
    if (optVal !== undefined && (typeof optVal !== 'string' || !optVal.trim())) {
      return `meta.${optKey} must be a non-empty string when provided.`;
    }
  }
  if (!m.assets || typeof m.assets !== 'object' || Array.isArray(m.assets)) {
    return 'assets object required.';
  }
  const unknownAssetsKey = findUnknownKey(m.assets, ALLOWED_MANIFEST_ASSETS_KEYS);
  if (unknownAssetsKey) return `Unknown manifest assets property "${unknownAssetsKey}".`;
  if (
    !isStringRecordMap(m.assets.photos) ||
    !isStringRecordMap(m.assets.videos) ||
    !isStringRecordMap(m.assets.audio)
  ) {
    return 'assets.{photos,videos,audio} must be string-to-string maps.';
  }
  if (!m.config || typeof m.config !== 'object' || Array.isArray(m.config)) return 'config object required.';
  if (hasForbiddenKeyDeep(m.config)) return 'config contains forbidden prototype key.';
  if (m.config.pageId !== m.pageId) return 'config.pageId must match top-level pageId.';
  return null;
}

function parseManifestsFromSessionFiles() {
  const manifests = [];
  for (const [relPath, raw] of session.files.entries()) {
    const match = /^src\/pages\/(entry|trg)\/([^/]+)\/page\.manifest\.json$/.exec(relPath);
    if (!match) continue;
    const expectedPageTsx = `src/pages/${match[1]}/${match[2]}/Page.tsx`;
    if (!session.files.has(expectedPageTsx)) {
      addLog('error', `Missing Page.tsx in src/pages/${match[1]}/${match[2]}/ (required alongside page.manifest.json).`);
      continue;
    }
    try {
      const text = typeof raw === 'string' ? raw : window.PageManagerZip.decodeUtf8(raw);
      const parsed = JSON.parse(text);
      const err = validateManifestObject(parsed);
      if (err) {
        addLog('error', `Invalid manifest ${relPath}: ${err}`);
        continue;
      }
      if (parsed.group !== match[1] || parsed.folderName !== match[2]) {
        addLog('error', `Path parity mismatch in ${relPath}: expected group="${match[1]}", folderName="${match[2]}"`);
        continue;
      }
      manifests.push(parsed);
    } catch (err) {
      addLog('error', `Failed to parse ${relPath}: ${String(err)}`);
    }
  }
  manifests.sort((a, b) => a.folderName.localeCompare(b.folderName));
  session.manifests = manifests;
}

function regenerateCodegenFiles() {
  const seenPageIds = new Set();
  const seenRouteIds = new Set();
  const seenFolders = new Set();
  for (const m of session.manifests) {
    const folderKey = `${m.group}/${m.folderName}`;
    if (seenFolders.has(folderKey)) {
      showToast('error', `Duplicate page folder "src/pages/${folderKey}" detected.`);
      addLog('error', `Codegen aborted: duplicate page folder "src/pages/${folderKey}"`);
      return false;
    }
    seenFolders.add(folderKey);
    if (seenPageIds.has(m.pageId)) {
      showToast('error', `Duplicate pageId "${m.pageId}" detected.`);
      addLog('error', `Codegen aborted: duplicate pageId "${m.pageId}"`);
      return false;
    }
    seenPageIds.add(m.pageId);
    for (const r of m.routeIds) {
      if (seenRouteIds.has(r)) {
        showToast('error', `Duplicate routeId "${r}" detected.`);
        addLog('error', `Codegen aborted: duplicate routeId "${r}"`);
        return false;
      }
      seenRouteIds.add(r);
    }
  }
  const entryManifests = session.manifests.filter((m) => m.group === 'entry');
  const trgManifests = session.manifests.filter((m) => m.group === 'trg');
  const all = [...entryManifests, ...trgManifests];
  const manifestsById = Object.fromEntries(all.map((m) => [m.pageId, m]));
  const defaultPages = Object.fromEntries(all.map((m) => [m.pageId, m.config]));

  const manifestGen = `/* eslint-disable */\n// AUTO-GENERATED BY /manage/ Page Manager — DO NOT EDIT MANUALLY.\n// 100% Web Standard Pure JSON (zero node: imports, zero React/JSX/DOM).\n\nimport type { PageManifestJson } from '../core/pageManifest';\n\nexport const PAGE_MANIFESTS: Record<string, PageManifestJson> = ${JSON.stringify(manifestsById, null, 2)};\n\nexport const INSTALLED_ENTRY_MANIFESTS: readonly PageManifestJson[] = ${JSON.stringify(entryManifests, null, 2)};\n\nexport const INSTALLED_TRG_MANIFESTS: readonly PageManifestJson[] = ${JSON.stringify(trgManifests, null, 2)};\n\nexport const INSTALLED_ENTRY_PAGE_IDS: readonly string[] = ${JSON.stringify(entryManifests.map((m) => m.pageId))};\n\nexport const INSTALLED_TRG_PAGE_IDS: readonly string[] = ${JSON.stringify(trgManifests.map((m) => m.pageId))};\n\nexport const INSTALLED_TRG_ROUTE_IDS: readonly string[] = ${JSON.stringify(trgManifests.flatMap((m) => m.routeIds))};\n\nexport const DEFAULT_PAGES_CONFIG: Record<string, Record<string, unknown>> = ${JSON.stringify(defaultPages, null, 2)};\n`;

  const entryImports = entryManifests
    .map((m, i) => `import EntryPage_${i} from '../pages/entry/${m.folderName}/Page';`)
    .join('\n');
  const trgImports = trgManifests
    .map((m, i) => `import TrgPage_${i} from '../pages/trg/${m.folderName}/Page';`)
    .join('\n');
  const entryMap = entryManifests
    .map((m, i) => `  ${JSON.stringify(m.pageId)}: EntryPage_${i},`)
    .join('\n');
  const trgMap = trgManifests
    .map((m, i) => `  ${JSON.stringify(m.pageId)}: TrgPage_${i},`)
    .join('\n');

  const uiGen = `/* eslint-disable */\n// AUTO-GENERATED BY /manage/ Page Manager — DO NOT EDIT MANUALLY.\n\nimport type { ComponentType } from 'react';\n${entryImports}\n${trgImports}\n\nexport const ENTRY_PAGE_COMPONENTS: Record<string, ComponentType<any>> = {\n${entryMap}\n};\n\nexport const TRG_PAGE_COMPONENTS: Record<string, ComponentType<any>> = {\n${trgMap}\n};\n`;

  session.files.set('src/generated/pages.manifest.gen.ts', manifestGen);
  session.files.set('src/generated/pages.ui.gen.ts', uiGen);
  session.modifiedFiles.add('src/generated/pages.manifest.gen.ts');
  session.modifiedFiles.add('src/generated/pages.ui.gen.ts');
  addLog('success', `Regenerated codegen registries (${entryManifests.length} entry, ${trgManifests.length} trg)`);
  return true;
}

window.handleManualRegenerate = function () {
  const ok = regenerateCodegenFiles();
  renderAll();
  if (ok) {
    showToast('success', 'Registries regenerated');
  }
};

function countAssets(assets) {
  if (!assets) return { photos: 0, videos: 0, audio: 0 };
  return {
    photos: Object.keys(assets.photos || {}).length,
    videos: Object.keys(assets.videos || {}).length,
    audio: Object.keys(assets.audio || {}).length,
  };
}

function renderAll() {
  const entry = session.manifests.filter((m) => m.group === 'entry');
  const trg = session.manifests.filter((m) => m.group === 'trg');

  document.getElementById('statTotalPages').textContent = String(session.manifests.length);
  document.getElementById('statEntryCount').textContent = `${entry.length} entry`;
  document.getElementById('statTrgCount').textContent = `${trg.length} trg`;
  document.getElementById('statAdded').textContent = String(session.added.length);
  document.getElementById('statRemoved').textContent = String(session.removed.length);
  document.getElementById('statModified').textContent = String(session.modifiedFiles.size);
  document.getElementById('navPageCount').textContent = String(session.manifests.length);
  document.getElementById('entryGroupCount').textContent = `${entry.length} pages`;
  document.getElementById('trgGroupCount').textContent = `${trg.length} pages`;
  document.getElementById('treeEntryCount').textContent = `(${entry.length})`;
  document.getElementById('treeTrgCount').textContent = `(${trg.length})`;

  const totalChanges = session.added.length + session.removed.length + session.modifiedFiles.size;
  document.getElementById('navChangeCount').textContent = String(totalChanges);
  document.getElementById('exportBtn').classList.toggle('badge-pulse', totalChanges > 0);
  document.getElementById('sessionBanner').style.display = totalChanges > 0 ? 'flex' : 'none';

  document.getElementById('entryPagesBody').innerHTML = entry.length
    ? entry.map(renderPageRow).join('')
    : '<tr><td colspan="6" class="empty-state">No EntryPages loaded. Import project first.</td></tr>';

  document.getElementById('trgPagesBody').innerHTML = trg.length
    ? trg.map(renderPageRow).join('')
    : '<tr><td colspan="6" class="empty-state">No trgPages loaded. Import project first.</td></tr>';

  renderChangesList(totalChanges);
  renderConfigFilesTable();
}

function renderPageRow(m) {
  const isNew = session.added.some((a) => a.pageId === m.pageId);
  const a = countAssets(m.assets);
  return `
    <tr class="${isNew ? 'row-new' : ''}">
      <td><span class="code">${escapeHtml(m.pageId)}</span></td>
      <td>${escapeHtml(m.meta.title)}</td>
      <td><span class="text-muted">${escapeHtml(m.routeIds.join(', '))}</span></td>
      <td>
        <div class="assets-summary">
          <span class="asset-chip">📷 <span class="asset-num">${a.photos}</span></span>
          <span class="asset-chip">🎬 <span class="asset-num">${a.videos}</span></span>
          <span class="asset-chip">🎵 <span class="asset-num">${a.audio}</span></span>
        </div>
      </td>
      <td>${isNew ? '<span class="badge badge-new">new</span>' : '<span class="text-muted">installed</span>'}</td>
      <td style="text-align:right;white-space:nowrap">
        <button class="btn btn-sm btn-accent" onclick="openPageDetail('${escapeHtml(m.pageId)}')">View / Config</button>
        <button class="btn btn-sm" style="color:var(--error)" onclick="confirmDeletePage('${escapeHtml(m.pageId)}')">Delete</button>
      </td>
    </tr>`;
}

function renderChangesList(totalChanges) {
  const el = document.getElementById('changesList');
  if (totalChanges === 0) {
    el.innerHTML = '<div class="empty-state">No changes yet in this session.</div>';
    return;
  }
  let html = '';
  session.added.forEach((m) => {
    html += `<div class="change-row"><span class="change-icon add">+</span><span class="code">${escapeHtml(m.pageId)}</span><span class="badge badge-${m.group}">${m.group}</span><span class="text-muted" style="margin-left:auto">page installed</span></div>`;
  });
  session.removed.forEach((m) => {
    html += `<div class="change-row"><span class="change-icon remove">−</span><span class="code">${escapeHtml(m.pageId)}</span><span class="badge badge-${m.group}">${m.group}</span><span class="text-muted" style="margin-left:auto">page removed</span></div>`;
  });
  session.modifiedFiles.forEach((f) => {
    html += `<div class="change-row"><span class="change-icon modify">~</span><span class="code">${escapeHtml(f)}</span><span class="text-muted" style="margin-left:auto">updated</span></div>`;
  });
  el.innerHTML = html;
}

function renderConfigFilesTable() {
  const tracked = [
    { file: 'src/generated/pages.manifest.gen.ts', type: 'Auto (Codegen)' },
    { file: 'src/generated/pages.ui.gen.ts', type: 'Auto (Codegen)' },
    { file: 'src/App.Config.ts', type: 'Core (Read-only ref)' },
    { file: 'src/core/db/schema.ts', type: 'Core (Read-only ref)' },
    { file: 'src/globalAsset/index.ts', type: 'Core (Read-only ref)' },
    { file: 'migrations/0001_initial.sql', type: 'Core (Read-only ref)' },
    { file: 'wrangler.template.toml', type: 'Core (Read-only ref)' },
  ];
  const hasSessionFiles = session.files.size > 0;
  document.getElementById('configTableBody').innerHTML = tracked.map((item) => {
    const mod = session.modifiedFiles.has(item.file);
    const isGenerated = item.file.includes('/generated/');
    const statusBadge = !hasSessionFiles
      ? '<span class="badge">not loaded</span>'
      : mod
        ? '<span class="badge" style="background:rgba(210,153,34,.15);color:var(--warning)">modified</span>'
        : isGenerated
          ? session.files.has(item.file)
            ? '<span class="badge badge-success">synced</span>'
            : '<span class="badge">not loaded</span>'
          : '<span class="badge">read-only</span>';
    return `<tr>
      <td><span class="code">${escapeHtml(item.file)}</span></td>
      <td>${escapeHtml(item.type)}</td>
      <td>${statusBadge}</td>
    </tr>`;
  }).join('');
}

function flattenConfig(obj, prefix = '', rows = []) {
  for (const [k, v] of Object.entries(obj)) {
    const keyPath = prefix ? `${prefix}.${k}` : k;
    if (Array.isArray(v)) {
      rows.push({
        key: keyPath,
        value: v,
        type: 'array',
        locked: k === 'pageId' || k === 'id',
      });
    } else if (v === null) {
      rows.push({
        key: keyPath,
        value: null,
        type: 'null',
        locked: true,
      });
    } else if (typeof v === 'object') {
      flattenConfig(v, keyPath, rows);
    } else {
      rows.push({
        key: keyPath,
        value: v,
        type: typeof v,
        locked: k === 'pageId' || k === 'id',
      });
    }
  }
  return rows;
}

function setNestedValue(obj, keyPath, newValue) {
  const parts = keyPath.split('.');
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    cur = cur[parts[i]];
  }
  cur[parts[parts.length - 1]] = newValue;
}

window.openPageDetail = function (pageId) {
  const m = session.manifests.find((x) => x.pageId === pageId);
  if (!m) return;
  detailPageId = pageId;
  detailFlatRows = flattenConfig(m.config);
  detailMetaDraft = { ...m.meta };
  document.getElementById('pageDetailTitle').innerHTML =
    `<span class="code">${escapeHtml(m.pageId)}</span> <span>${escapeHtml(m.meta.title)}</span> <span class="badge badge-${m.group}">${m.group}</span>`;
  renderDetailModalBody(m);
  openModal('pageDetailModal');
};

window.updateMetaDraftField = function (field, value) {
  if (!detailMetaDraft || !ALLOWED_MANIFEST_META_KEYS.has(field)) return;
  detailMetaDraft[field] = String(value ?? '');
};

function renderDetailModalBody(m) {
  const metaDraft = detailMetaDraft || m.meta;
  const metaFields = [
    { key: 'title', label: 'Meta Title *', val: metaDraft.title ?? '' },
    { key: 'label', label: 'Meta Label *', val: metaDraft.label ?? '' },
    { key: 'description', label: 'Meta Description *', val: metaDraft.description ?? '' },
    { key: 'providerName', label: 'Provider Name', val: metaDraft.providerName ?? '' },
    { key: 'category', label: 'Category', val: metaDraft.category ?? '' },
    { key: 'responseEta', label: 'Response ETA', val: metaDraft.responseEta ?? '' },
  ];
  const metaFieldsHtml = metaFields.map((f) => `
    <div class="detail-info-item">
      <label class="detail-info-label" for="meta-input-${f.key}">${escapeHtml(f.label)}</label>
      <input
        id="meta-input-${f.key}"
        class="form-input"
        style="padding:5px 8px;font-size:12px"
        value="${escapeHtml(f.val)}"
        oninput="updateMetaDraftField('${f.key}', this.value)"
      />
    </div>`).join('');

  const rowsHtml = detailFlatRows.map((r, idx) => `
    <tr>
      <td><span class="code">${escapeHtml(r.key)}</span></td>
      <td id="detail-val-${idx}">${escapeHtml(r.type === 'array' ? JSON.stringify(r.value) : String(r.value))}</td>
      <td><span class="badge badge-${r.type}">${r.type}</span></td>
      <td style="text-align:right">
        ${r.locked ? '<span class="text-muted" style="font-size:11px">schema-locked</span>'
          : `<button class="btn btn-sm" onclick="editFlatRow(${idx})">Edit</button>`}
      </td>
    </tr>`).join('');

  document.getElementById('pageDetailBody').innerHTML = `
    <div class="detail-info-grid">
      <div class="detail-info-item"><div class="detail-info-label">Page ID</div><div class="detail-info-value"><span class="code">${escapeHtml(m.pageId)}</span></div></div>
      <div class="detail-info-item"><div class="detail-info-label">Folder</div><div class="detail-info-value">src/pages/${m.group}/${escapeHtml(m.folderName)}/</div></div>
      <div class="detail-info-item"><div class="detail-info-label">Routes</div><div class="detail-info-value">${escapeHtml(m.routeIds.join(', '))}</div></div>
    </div>
    <div class="detail-info-grid" style="margin-bottom:14px">${metaFieldsHtml}</div>
    <table class="config-table">
      <thead><tr><th>Config Key</th><th>Value</th><th>Type</th><th style="text-align:right">Action</th></tr></thead>
      <tbody>${rowsHtml}</tbody>
    </table>`;
}

function formatFlatRowDisplay(r) {
  if (r.type === 'array') return JSON.stringify(r.value);
  if (r.type === 'null' || r.value === null) return 'null';
  return String(r.value);
}

function restoreFlatRowCell(idx) {
  const r = detailFlatRows[idx];
  const cell = document.getElementById('detail-val-' + idx);
  if (!r || !cell) return;
  cell.textContent = formatFlatRowDisplay(r);
}

window.editFlatRow = function (idx) {
  const r = detailFlatRows[idx];
  if (!r || r.locked) return;
  const cell = document.getElementById('detail-val-' + idx);
  if (!cell) return;
  const initialDisplay = formatFlatRowDisplay(r);
  cell.innerHTML = `<input id="flat-input-${idx}" value="${escapeHtml(initialDisplay)}" />`;
  const input = document.getElementById('flat-input-' + idx);
  if (!input) return;
  input.focus();
  let committed = false;
  const finish = (apply) => {
    if (committed) return;
    committed = true;
    if (apply) {
      applyFlatEdit(idx, input.value);
    } else {
      restoreFlatRowCell(idx);
    }
  };
  input.addEventListener('blur', () => finish(true));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      finish(true);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      finish(false);
    }
  });
};

function applyFlatEdit(idx, raw) {
  const r = detailFlatRows[idx];
  if (!r) return false;
  if (r.type === 'null') {
    r.value = null;
    restoreFlatRowCell(idx);
    return true;
  }
  if (r.type === 'number') {
    const n = Number(raw);
    if (!Number.isFinite(n)) {
      showToast('error', `${r.key} must be a finite number`);
      restoreFlatRowCell(idx);
      return false;
    }
    r.value = n;
  } else if (r.type === 'boolean') {
    if (raw !== 'true' && raw !== 'false') {
      showToast('error', `${r.key} must be "true" or "false"`);
      restoreFlatRowCell(idx);
      return false;
    }
    r.value = raw === 'true';
  } else if (r.type === 'array') {
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        showToast('error', `${r.key} must be a valid JSON array`);
        restoreFlatRowCell(idx);
        return false;
      }
      if (hasForbiddenKeyDeep(parsed)) {
        showToast('error', `${r.key} contains forbidden prototype key`);
        restoreFlatRowCell(idx);
        return false;
      }
      r.value = parsed;
    } catch {
      showToast('error', `${r.key} must be valid JSON array syntax`);
      restoreFlatRowCell(idx);
      return false;
    }
  } else {
    if (!raw.trim()) {
      showToast('error', `${r.key} must be a non-empty string`);
      restoreFlatRowCell(idx);
      return false;
    }
    r.value = raw.trim();
  }
  restoreFlatRowCell(idx);
  return true;
}

window.commitPageDetail = function () {
  const m = session.manifests.find((x) => x.pageId === detailPageId);
  if (!m) return;
  const draftMetaSource = detailMetaDraft || m.meta;
  const nextMeta = {
    title: String(draftMetaSource.title ?? '').trim(),
    label: String(draftMetaSource.label ?? '').trim(),
    description: String(draftMetaSource.description ?? '').trim(),
  };
  for (const optKey of OPTIONAL_MANIFEST_META_STRINGS) {
    const rawOpt = draftMetaSource[optKey];
    if (typeof rawOpt === 'string' && rawOpt.trim()) {
      nextMeta[optKey] = rawOpt.trim();
    }
  }
  const nextConfig = JSON.parse(JSON.stringify(m.config));
  for (const r of detailFlatRows) {
    if (!r.locked) setNestedValue(nextConfig, r.key, r.value);
  }
  const candidateManifest = {
    ...m,
    meta: nextMeta,
    config: nextConfig,
  };
  const err = validateManifestObject(candidateManifest);
  if (err) {
    showToast('error', `Invalid manifest changes: ${err}`);
    addLog('error', `Rejected save for ${m.pageId}: ${err}`);
    return;
  }
  m.meta = nextMeta;
  m.config = nextConfig;
  const manifestPath = `src/pages/${m.group}/${m.folderName}/page.manifest.json`;
  session.files.set(manifestPath, JSON.stringify(m, null, 2) + '\n');
  session.modifiedFiles.add(manifestPath);
  if (!regenerateCodegenFiles()) {
    renderAll();
    return;
  }
  closeModal('pageDetailModal');
  renderAll();
  showToast('success', `Saved ${m.pageId} manifest & regenerated codegen`);
};

window.confirmDeletePage = function (pageId) {
  const m = session.manifests.find((x) => x.pageId === pageId);
  if (!m) return;
  const sameGroup = session.manifests.filter((x) => x.group === m.group);
  if (sameGroup.length <= 1) {
    showToast('error', `Cannot delete the last remaining ${m.group} page.`);
    return;
  }
  deleteTargetId = pageId;
  document.getElementById('deletePageName').textContent = `${m.meta.title} (${m.pageId})`;
  openModal('deletePageModal');
};

window.doDeletePage = function () {
  const m = session.manifests.find((x) => x.pageId === deleteTargetId);
  if (!m) return;
  const sameGroup = session.manifests.filter((x) => x.group === m.group);
  if (sameGroup.length <= 1) {
    showToast('error', `Cannot delete the last remaining ${m.group} page.`);
    closeModal('deletePageModal');
    return;
  }
  const prefix = `src/pages/${m.group}/${m.folderName}/`;
  for (const key of Array.from(session.files.keys())) {
    if (key.startsWith(prefix)) session.files.delete(key);
  }
  for (const modKey of Array.from(session.modifiedFiles)) {
    if (modKey.startsWith(prefix)) session.modifiedFiles.delete(modKey);
  }
  const compatBarrel =
    m.group === 'entry'
      ? `src/entryPages/${m.folderName}.tsx`
      : `src/trgpages/${m.folderName}.tsx`;
  if (session.files.has(compatBarrel)) {
    session.files.delete(compatBarrel);
    session.modifiedFiles.delete(compatBarrel);
    addLog('info', `Removed compatibility barrel ${compatBarrel} alongside ${m.pageId}.`);
  }
  const wasAddedInSession = session.added.some((a) => a.pageId === m.pageId);
  session.added = session.added.filter((a) => a.pageId !== m.pageId);
  if (!wasAddedInSession) {
    session.removed.push(m);
  }
  parseManifestsFromSessionFiles();
  const ok = regenerateCodegenFiles();
  closeModal('deletePageModal');
  renderAll();
  if (ok) {
    showToast('success', `Removed ${m.pageId} and updated registries`);
  }
};

async function handleProjectFileList(fileList) {
  const entries = Array.from(fileList);
  const safeEntries = [];
  for (const file of entries) {
    const rawPath = file.webkitRelativePath || file.name;
    if (typeof rawPath === 'string' && rawPath.replace(/\\/g, '/').endsWith('/')) continue;
    const safePath = normalizeSafeRelativePath(rawPath);
    if (!safePath) {
      addLog('error', `Skipped unsafe project path: ${String(rawPath)}`);
      continue;
    }
    safeEntries.push([safePath, file]);
  }
  const stripPrefix = stripTopFolderIfUniform(safeEntries.map(([p]) => p));
  session.files.clear();
  session.added = [];
  session.removed = [];
  session.modifiedFiles.clear();

  for (const [safePath, file] of safeEntries) {
    let rel = safePath;
    if (stripPrefix && rel.startsWith(stripPrefix)) rel = rel.slice(stripPrefix.length);
    if (!rel || shouldExcludePath(rel)) continue;
    session.files.set(rel, new Uint8Array(await file.arrayBuffer()));
  }

  parseManifestsFromSessionFiles();
  renderAll();
  closeModal('importProjectModal');
  addLog('success', `Imported project folder (${session.files.size} files, ${session.manifests.length} pages)`);
  showToast('success', `Loaded ${session.manifests.length} pages from folder`);
}

async function handleProjectZip(file) {
  const map = await window.PageManagerZip.readZip(await file.arrayBuffer());
  const safeEntries = [];
  for (const [rawPath, data] of map.entries()) {
    if (typeof rawPath === 'string' && rawPath.replace(/\\/g, '/').endsWith('/')) continue;
    const safePath = normalizeSafeRelativePath(rawPath);
    if (!safePath) {
      addLog('error', `Skipped unsafe ZIP path: ${String(rawPath)}`);
      continue;
    }
    safeEntries.push([safePath, data]);
  }
  const stripPrefix = stripTopFolderIfUniform(safeEntries.map(([p]) => p));
  session.files.clear();
  session.added = [];
  session.removed = [];
  session.modifiedFiles.clear();

  for (const [safePath, data] of safeEntries) {
    let rel = safePath;
    if (stripPrefix && rel.startsWith(stripPrefix)) rel = rel.slice(stripPrefix.length);
    if (!rel || shouldExcludePath(rel)) continue;
    session.files.set(rel, data);
  }

  parseManifestsFromSessionFiles();
  renderAll();
  closeModal('importProjectModal');
  addLog('success', `Imported ZIP (${session.files.size} files, ${session.manifests.length} pages)`);
  showToast('success', `Loaded ${session.manifests.length} pages from ZIP`);
}

async function installPageEntries(rawMap) {
  const safeEntries = [];
  for (const [rawPath, data] of rawMap.entries()) {
    if (typeof rawPath === 'string' && rawPath.replace(/\\/g, '/').endsWith('/')) continue;
    const safePath = normalizeSafeRelativePath(rawPath);
    if (!safePath) {
      showToast('error', `Unsafe path rejected in page package: ${String(rawPath)}`);
      addLog('error', `Import rejected: unsafe path "${String(rawPath)}" in page package.`);
      return;
    }
    safeEntries.push([safePath, data]);
  }
  const stripPrefix = stripTopFolderIfUniform(safeEntries.map(([p]) => p));
  const normalized = new Map();
  for (const [safePath, data] of safeEntries) {
    let rel = safePath;
    if (stripPrefix && rel.startsWith(stripPrefix)) rel = rel.slice(stripPrefix.length);
    if (!rel || shouldExcludePath(rel)) {
      if (rel) addLog('info', `Skipped excluded file inside page package: ${rel}`);
      continue;
    }
    normalized.set(rel, data);
  }

  const rawManifest = normalized.get('page.manifest.json');
  if (!rawManifest) {
    showToast('error', 'Page package must contain page.manifest.json at root.');
    addLog('error', 'Import rejected: page.manifest.json not found at root of page package.');
    return;
  }
  const rawPageTsx = normalized.get('Page.tsx');
  if (!rawPageTsx) {
    showToast('error', 'Page package must contain Page.tsx at root.');
    addLog('error', 'Import rejected: Page.tsx not found at root of page package.');
    return;
  }
  const pageTsxText =
    typeof rawPageTsx === 'string'
      ? rawPageTsx
      : window.PageManagerZip.decodeUtf8(rawPageTsx);
  if (!/\bexport\s+default\b|\bexport\s*\{[^}]*\bas\s+default\b[^}]*\}/.test(pageTsxText)) {
    showToast('error', 'Page.tsx must include a default export (export default ...).');
    addLog('error', 'Import rejected: Page.tsx missing default export.');
    return;
  }
  if (/(?:from|import)\s+['"]node:|require\(\s*['"]node:|import\s*\(\s*['"]node:/.test(pageTsxText)) {
    showToast('error', 'Page.tsx cannot import Node built-in modules ("node:*").');
    addLog('error', 'Import rejected: Page.tsx contains forbidden "node:*" import.');
    return;
  }
  let manifest;
  try {
    manifest = JSON.parse(
      typeof rawManifest === 'string' ? rawManifest : window.PageManagerZip.decodeUtf8(rawManifest)
    );
  } catch (parseErr) {
    showToast('error', `Invalid JSON in page.manifest.json: ${parseErr.message}`);
    addLog('error', `Import rejected: Invalid JSON in page.manifest.json (${parseErr.message}).`);
    return;
  }
  const err = validateManifestObject(manifest);
  if (err) {
    showToast('error', `Invalid manifest: ${err}`);
    addLog('error', `Import rejected: ${err}`);
    return;
  }
  if (session.manifests.some((m) => m.pageId === manifest.pageId)) {
    showToast('error', `Duplicate pageId "${manifest.pageId}" already installed.`);
    addLog('error', `Import rejected: Duplicate pageId "${manifest.pageId}" already installed.`);
    return;
  }
  const dupFolder = session.manifests.find(
    (m) => m.group === manifest.group && m.folderName === manifest.folderName
  );
  if (dupFolder) {
    showToast(
      'error',
      `Duplicate folder "src/pages/${manifest.group}/${manifest.folderName}" already used by "${dupFolder.pageId}".`
    );
    addLog(
      'error',
      `Import rejected: Duplicate folder "src/pages/${manifest.group}/${manifest.folderName}" already used by "${dupFolder.pageId}".`
    );
    return;
  }
  const existingRouteIds = new Set(session.manifests.flatMap((m) => m.routeIds));
  const dupRoute = manifest.routeIds.find((r) => existingRouteIds.has(r));
  if (dupRoute) {
    showToast('error', `Duplicate routeId "${dupRoute}" already installed.`);
    addLog('error', `Import rejected: Duplicate routeId "${dupRoute}" already installed.`);
    return;
  }

  const targetPrefix = `src/pages/${manifest.group}/${manifest.folderName}/`;
  const staleBackups = [];
  for (const existingKey of Array.from(session.files.keys())) {
    if (existingKey.startsWith(targetPrefix)) {
      staleBackups.push([existingKey, session.files.get(existingKey)]);
      session.files.delete(existingKey);
      session.modifiedFiles.delete(existingKey);
    }
  }
  const insertedKeys = [];
  for (const [rel, data] of normalized.entries()) {
    const fullKey = targetPrefix + rel;
    session.files.set(fullKey, data);
    insertedKeys.push(fullKey);
  }
  session.added.push(manifest);
  parseManifestsFromSessionFiles();
  if (!regenerateCodegenFiles()) {
    for (const fullKey of insertedKeys) {
      session.files.delete(fullKey);
    }
    for (const [staleKey, staleData] of staleBackups) {
      session.files.set(staleKey, staleData);
    }
    session.added.pop();
    parseManifestsFromSessionFiles();
    renderAll();
    return;
  }
  closeModal('importPageModal');
  renderAll();
  addLog('success', `Installed page ${manifest.pageId} -> ${targetPrefix}`);
  showToast('success', `Installed ${manifest.pageId}`);
}

window.exportCleanZip = function () {
  if (session.files.size === 0) {
    showToast('error', 'Import a project first before exporting.');
    return;
  }
  if (!regenerateCodegenFiles()) {
    renderAll();
    return;
  }
  const exportEntries = [];
  for (const [rel, data] of session.files.entries()) {
    if (shouldExcludePath(rel)) continue;
    exportEntries.push([rel, data]);
  }
  const blob = window.PageManagerZip.writeZip(exportEntries);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${session.projectName}-updated.zip`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  closeModal('exportModal');
  addLog('success', `Exported ${exportEntries.length} clean files (manage/ excluded)`);
  showToast('success', 'Clean project .zip downloaded (manage/ excluded)');
};

window.loadLiveDevRuntimeStatus = async function () {
  const isMountedUnderManage =
    typeof window !== 'undefined' &&
    Boolean(window.location?.pathname?.startsWith('/manage'));
  if (!isMountedUnderManage) {
    const metaEl = document.getElementById('liveRuntimeMeta');
    if (metaEl) {
      metaEl.textContent = 'standalone · cloudflare-pages';
    }
    addLog(
      'info',
      'Standalone Cloudflare Pages mode active (offline ZIP/manifest editor ready).'
    );
    return;
  }
  try {
    const [healthRes, cfgRes] = await Promise.all([
      fetch('/api/health'),
      fetch('/api/config'),
    ]);
    if (!healthRes.ok || !cfgRes.ok) return;
    const health = await healthRes.json();
    const { config } = await cfgRes.json();
    if (config && config.pages && session.manifests.length === 0) {
      const serviceLabel = health.service || 'local-api';
      const storageLabel =
        typeof health.storageMode === 'string' && health.storageMode.trim()
          ? health.storageMode.trim()
          : health.ok
            ? 'api-online'
            : 'api-degraded';
      const installedCount = Object.keys(config.pages).length;
      addLog(
        'info',
        `Connected to local dev runtime (${serviceLabel}, status=${storageLabel}, pages=${installedCount})`
      );
      document.getElementById('liveRuntimeMeta').textContent =
        `${serviceLabel} · ${storageLabel} · ${installedCount} pages`;
    }
  } catch {
    // Standalone offline mode — ignore
  }
};

document.getElementById('projectFolderInput').addEventListener('change', async (e) => {
  try {
    if (e.target.files?.length) await handleProjectFileList(e.target.files);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    showToast('error', `Project folder import failed: ${msg}`);
    addLog('error', `Project folder import failed: ${msg}`);
  } finally {
    e.target.value = '';
  }
});
document.getElementById('projectZipInput').addEventListener('change', async (e) => {
  try {
    if (e.target.files?.[0]) await handleProjectZip(e.target.files[0]);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    showToast('error', `Project ZIP import failed: ${msg}`);
    addLog('error', `Project ZIP import failed: ${msg}`);
  } finally {
    e.target.value = '';
  }
});
document.getElementById('pageZipInput').addEventListener('change', async (e) => {
  try {
    if (!e.target.files?.[0]) return;
    const map = await window.PageManagerZip.readZip(await e.target.files[0].arrayBuffer());
    await installPageEntries(map);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    showToast('error', `Page ZIP import failed: ${msg}`);
    addLog('error', `Page ZIP import failed: ${msg}`);
  } finally {
    e.target.value = '';
  }
});
document.getElementById('pageFolderInput').addEventListener('change', async (e) => {
  try {
    if (!e.target.files?.length) return;
    const map = new Map();
    for (const f of Array.from(e.target.files)) {
      map.set(f.webkitRelativePath || f.name, new Uint8Array(await f.arrayBuffer()));
    }
    await installPageEntries(map);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    showToast('error', `Page folder import failed: ${msg}`);
    addLog('error', `Page folder import failed: ${msg}`);
  } finally {
    e.target.value = '';
  }
});

window.loadPreviewFrame = function () {
  const input = document.getElementById('previewUrlInput');
  const frame = document.getElementById('previewFrame');
  if (!frame || !input) return;
  const raw = input.value.trim();
  if (!raw) {
    showToast('info', 'Enter an app URL (e.g. https://your-app.pages.dev/) to preview.');
    return;
  }
  if (raw.startsWith('/') && !raw.startsWith('//')) {
    frame.src = raw;
    return;
  }
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      showToast('error', 'Preview URL must use http://, https://, or a relative "/" path.');
      addLog('error', `Blocked unsafe preview URL protocol: ${parsed.protocol}`);
      return;
    }
    frame.src = parsed.toString();
  } catch {
    showToast('error', 'Invalid preview URL. Use http://, https://, or "/".');
    addLog('error', `Rejected invalid preview URL: ${raw}`);
  }
};

function initPreviewFrame() {
  const input = document.getElementById('previewUrlInput');
  const frame = document.getElementById('previewFrame');
  const desc = document.getElementById('previewDesc');
  if (!input || !frame) return;
  const isMountedUnderManage = window.location.pathname.startsWith('/manage');
  if (isMountedUnderManage) {
    input.value = '/';
    frame.src = '/';
  } else {
    input.value = '';
    frame.src = 'about:blank';
    if (desc) {
      desc.textContent = 'Standalone Cloudflare Pages mode — enter your deployed app URL to preview';
    }
  }
}

initPreviewFrame();
renderAll();
addLog('info', 'Page Manager initialized (offline-safe, zero-CDN, manage/ excluded on export).');
void window.loadLiveDevRuntimeStatus();
