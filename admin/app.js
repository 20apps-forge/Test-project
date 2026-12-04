// Standalone Admin Control Center V2 (Zero coupling to src/)

const state = {
  apiBaseUrl: '',
  authToken: '',
  connected: false,
  health: null,
  schema: null,
  config: null,
  draftConfig: null,
  configHistory: [],
  chats: [],
  threadsByChatId: {},
  tasks: [],
  selectedChatId: 1,
  liveDataTab: 'chats', // 'chats' | 'messages' | 'tasks'
  activeSection: 'overview', // 'overview' | 'global' | 'page:<pageId>' | 'live-data' | 'history' | 'json-inspector'
  pageSearchQuery: '',
  previewOpen: false,
  previewViewport: 'desktop', // 'desktop' (1440px) | 'mobile' (390px)
  dirty: false,
  saving: false,
  theme: 'light',
};

const el = {
  authGate: document.getElementById('auth-gate'),
  authForm: document.getElementById('auth-form'),
  authAlert: document.getElementById('auth-alert'),
  apiBaseInput: document.getElementById('api-base-url'),
  apiTokenInput: document.getElementById('api-auth-token'),
  connectBtn: document.getElementById('connect-btn'),
  appShell: document.getElementById('app-shell'),
  dbHealthPill: document.getElementById('db-health-pill'),
  dbHealthText: document.getElementById('db-health-text'),
  dirtyPill: document.getElementById('dirty-pill'),
  previewToggleBtn: document.getElementById('preview-toggle-btn'),
  themeToggleBtn: document.getElementById('theme-toggle-btn'),
  refreshBtn: document.getElementById('refresh-btn'),
  disconnectBtn: document.getElementById('disconnect-btn'),
  sidebar: document.getElementById('sidebar'),
  sidebarBackdrop: document.getElementById('sidebar-backdrop'),
  mobileNavBtn: document.getElementById('mobile-nav-btn'),
  pageSearchInput: document.getElementById('page-search-input'),
  pagesNavList: document.getElementById('pages-nav-list'),
  mainAlert: document.getElementById('main-alert'),
  mainAlertText: document.getElementById('main-alert-text'),
  mainAlertDismiss: document.getElementById('main-alert-dismiss'),
  sectionTitle: document.getElementById('section-title'),
  sectionSubtitle: document.getElementById('section-subtitle'),
  sectionActions: document.getElementById('section-actions'),
  saveConfigBtn: document.getElementById('save-config-btn'),
  resetConfigBtn: document.getElementById('reset-config-btn'),
  sectionBody: document.getElementById('section-body'),
  previewPane: document.getElementById('preview-pane'),
  previewViewportLabel: document.getElementById('preview-viewport-label'),
  previewDesktopBtn: document.getElementById('preview-desktop-btn'),
  previewMobileBtn: document.getElementById('preview-mobile-btn'),
  previewReloadBtn: document.getElementById('preview-reload-btn'),
  previewOpenLink: document.getElementById('preview-open-link'),
  previewFrameWrap: document.getElementById('preview-frame-wrap'),
  previewIframe: document.getElementById('preview-iframe'),
};

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function normalizeBaseUrl(raw) {
  return String(raw || '').trim().replace(/\/+$/, '');
}

function setAlert(type, message) {
  el.mainAlert.className = `alert ${type === 'ok' ? 'alert-ok' : 'alert-error'}`;
  el.mainAlertText.textContent = message;
}

function clearAlert() {
  el.mainAlert.className = 'alert hidden';
  el.mainAlertText.textContent = '';
}

function setDirty(isDirty) {
  state.dirty = isDirty;
  el.dirtyPill.classList.toggle('hidden', !isDirty);
}

function buildPublicPreviewUrl() {
  const base = state.apiBaseUrl || window.location.origin;
  return `${base}/?_preview_ts=${Date.now()}`;
}

function reloadLivePreview(forceLoad = false) {
  if (!el.previewIframe) return;
  const openBase = state.apiBaseUrl || window.location.origin;
  if (el.previewOpenLink) {
    el.previewOpenLink.href = `${openBase}/`;
  }
  if (!state.previewOpen && !forceLoad) return;
  el.previewIframe.src = buildPublicPreviewUrl();
}

function setPreviewViewport(viewport) {
  const next = viewport === 'mobile' ? 'mobile' : 'desktop';
  state.previewViewport = next;
  if (el.previewFrameWrap) {
    el.previewFrameWrap.classList.toggle('viewport-desktop', next === 'desktop');
    el.previewFrameWrap.classList.toggle('viewport-mobile', next === 'mobile');
  }
  if (el.previewViewportLabel) {
    el.previewViewportLabel.textContent = next === 'mobile' ? '390px' : '1440px';
  }
  if (el.previewDesktopBtn) {
    el.previewDesktopBtn.classList.toggle('active', next === 'desktop');
  }
  if (el.previewMobileBtn) {
    el.previewMobileBtn.classList.toggle('active', next === 'mobile');
  }
}

function togglePreviewPane(forceState) {
  const next = typeof forceState === 'boolean' ? forceState : !state.previewOpen;
  state.previewOpen = next;
  if (el.previewPane) {
    el.previewPane.classList.toggle('hidden', !next);
  }
  if (el.previewToggleBtn) {
    el.previewToggleBtn.setAttribute('aria-pressed', String(next));
    el.previewToggleBtn.textContent = next ? 'Hide Preview' : 'Live Preview';
  }
  if (next) {
    reloadLivePreview(true);
  }
}

async function apiFetch(path, options = {}) {
  const headers = new Headers(options.headers || {});
  if (state.authToken) {
    headers.set('Authorization', `Bearer ${state.authToken}`);
  }
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  const response = await fetch(`${state.apiBaseUrl}${path}`, {
    cache: 'no-store',
    ...options,
    headers,
  });
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  if (!response.ok) {
    const code = payload && payload.code ? payload.code : `HTTP_${response.status}`;
    const msg = payload && payload.error ? payload.error : response.statusText || 'Request failed';
    const err = new Error(`[${code}] ${msg}`);
    err.status = response.status;
    err.code = code;
    throw err;
  }
  return payload;
}

async function refreshConfigHistory() {
  try {
    const res = await apiFetch('/api/admin/config/history');
    state.configHistory = Array.isArray(res.history) ? res.history : [];
  } catch {
    state.configHistory = [];
  }
}

async function connectAndSync() {
  const [health, schema, configRes, historyRes, chatsRes, tasksRes] = await Promise.all([
    apiFetch('/api/admin/health'),
    apiFetch('/api/admin/schema'),
    apiFetch('/api/config'),
    apiFetch('/api/admin/config/history'),
    apiFetch('/api/chats'),
    apiFetch('/api/admin/tasks'),
  ]);
  state.health = health;
  state.schema = schema;
  state.config = configRes.config;
  state.draftConfig = deepClone(configRes.config);
  state.configHistory = Array.isArray(historyRes.history) ? historyRes.history : [];
  state.chats = Array.isArray(chatsRes.chats) ? chatsRes.chats : [];
  state.threadsByChatId = chatsRes.threadsByChatId || {};
  state.tasks = Array.isArray(tasksRes.tasks) ? tasksRes.tasks : [];
  if (
    state.chats.length > 0 &&
    !state.chats.some((c) => c.id === state.selectedChatId)
  ) {
    state.selectedChatId = state.chats[0].id;
  }
  state.connected = true;
  setDirty(false);
}

function renderHealthPill() {
  const h = state.health;
  if (!h) {
    el.dbHealthPill.className = 'status-pill';
    el.dbHealthText.textContent = 'Offline';
    return;
  }
  el.dbHealthPill.className = `status-pill ${h.storageHealthy ? 'ok' : 'err'}`;
  el.dbHealthText.textContent = `${h.storageMode} (${h.storageHealthy ? 'healthy' : 'error'})`;
}

function renderSidebar() {
  const navItems = document.querySelectorAll('.sidebar .nav-item[data-section]');
  navItems.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.section === state.activeSection);
  });

  el.pagesNavList.textContent = '';
  const manifests = (state.schema && state.schema.manifests) || {};
  const entryIds = (state.schema && state.schema.entryPageIds) || [];
  const trgIds = (state.schema && state.schema.trgPageIds) || [];
  const query = String(state.pageSearchQuery || '').trim().toLowerCase();

  let renderedCount = 0;

  const renderGroup = (ids, groupLabel) => {
    ids.forEach((pageId) => {
      const m = manifests[pageId];
      const title = (m && m.meta && m.meta.title) || pageId;
      const desc = (m && m.meta && m.meta.description) || '';
      if (
        query &&
        !pageId.toLowerCase().includes(query) &&
        !title.toLowerCase().includes(query) &&
        !desc.toLowerCase().includes(query) &&
        !groupLabel.toLowerCase().includes(query)
      ) {
        return;
      }

      renderedCount += 1;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'nav-item';
      const sectionKey = `page:${pageId}`;
      if (state.activeSection === sectionKey) btn.classList.add('active');
      btn.dataset.section = sectionKey;

      const labelSpan = document.createElement('span');
      labelSpan.textContent = title;

      const tagSpan = document.createElement('span');
      tagSpan.className = 'nav-tag';
      tagSpan.textContent = groupLabel;

      btn.appendChild(labelSpan);
      btn.appendChild(tagSpan);
      btn.addEventListener('click', () => switchSection(sectionKey));
      el.pagesNavList.appendChild(btn);
    });
  };

  renderGroup(entryIds, 'entry');
  renderGroup(trgIds, 'trg');

  if (renderedCount === 0) {
    const empty = document.createElement('div');
    empty.className = 'muted';
    empty.style.padding = '6px 10px';
    empty.style.fontSize = '12px';
    empty.textContent = 'No matching pages';
    el.pagesNavList.appendChild(empty);
  }
}

function setNestedValue(target, pathParts, value) {
  let cursor = target;
  for (let i = 0; i < pathParts.length - 1; i += 1) {
    const key = pathParts[i];
    if (!cursor[key] || typeof cursor[key] !== 'object') {
      cursor[key] = {};
    }
    cursor = cursor[key];
  }
  cursor[pathParts[pathParts.length - 1]] = value;
  setDirty(true);
}

function getEnumOptions(pathStr) {
  const s = state.schema || {};
  if (pathStr === 'routing.activeEntryPageId') {
    return (s.entryPageIds || []).filter((id) => id !== 'workspace-control');
  }
  if (pathStr === 'routing.activeTrgPageId') {
    return s.trgRouteIds || [];
  }
  if (pathStr === 'routing.defaultView') {
    return ['chats', 'support'];
  }
  if (pathStr === 'profiles.defaultMode') {
    return ['default', 'auto', 'builtin'];
  }
  if (pathStr === 'profiles.defaultScope') {
    return ['direct', 'all'];
  }
  return null;
}

function createControlForValue(pathParts, value, rootObj) {
  const pathStr = pathParts.join('.');
  const enumOpts = getEnumOptions(pathStr);

  if (enumOpts) {
    const select = document.createElement('select');
    enumOpts.forEach((optVal) => {
      const opt = document.createElement('option');
      opt.value = optVal;
      opt.textContent = optVal;
      if (optVal === value) opt.selected = true;
      select.appendChild(opt);
    });
    select.addEventListener('change', () => setNestedValue(rootObj, pathParts, select.value));
    return select;
  }

  if (typeof value === 'boolean') {
    const label = document.createElement('label');
    label.className = 'toggle';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = value;
    const text = document.createElement('span');
    text.className = 'mono muted';
    text.textContent = value ? 'true' : 'false';
    input.addEventListener('change', () => {
      text.textContent = input.checked ? 'true' : 'false';
      setNestedValue(rootObj, pathParts, input.checked);
    });
    label.appendChild(input);
    label.appendChild(text);
    return label;
  }

  if (typeof value === 'number') {
    const input = document.createElement('input');
    input.type = 'number';
    input.value = String(value);
    input.addEventListener('input', () => {
      const num = Number(input.value);
      if (Number.isFinite(num)) {
        setNestedValue(rootObj, pathParts, num);
      }
    });
    return input;
  }

  if (typeof value === 'string') {
    const input = document.createElement('input');
    input.type = 'text';
    input.value = value;
    if (pathParts[pathParts.length - 1] === 'pageId') {
      input.readOnly = true;
      input.className = 'mono muted';
    } else {
      input.addEventListener('input', () => setNestedValue(rootObj, pathParts, input.value));
    }
    return input;
  }

  const textarea = document.createElement('textarea');
  textarea.className = 'json-input';
  textarea.value = JSON.stringify(value, null, 2);
  textarea.addEventListener('change', () => {
    try {
      const parsed = JSON.parse(textarea.value);
      textarea.style.borderColor = '';
      setNestedValue(rootObj, pathParts, parsed);
    } catch (err) {
      textarea.style.borderColor = 'var(--danger)';
      setAlert('error', `Invalid JSON at ${pathStr}: ${err.message}`);
    }
  });
  return textarea;
}

function renderObjectCards(obj, rootObj, basePath = [], cardTitlePrefix = '') {
  const topScalars = [];
  const nestedSections = [];

  Object.entries(obj || {}).forEach(([key, val]) => {
    if (val && typeof val === 'object' && !Array.isArray(val) && basePath.length < 2) {
      nestedSections.push([key, val]);
    } else {
      topScalars.push([key, val]);
    }
  });

  if (topScalars.length > 0) {
    const card = document.createElement('div');
    card.className = 'card';
    const head = document.createElement('div');
    head.className = 'card-head';
    const h3 = document.createElement('h3');
    h3.textContent = cardTitlePrefix || 'General Settings';
    head.appendChild(h3);
    card.appendChild(head);

    const rows = document.createElement('div');
    rows.className = 'card-rows';
    topScalars.forEach(([key, val]) => {
      const row = document.createElement('div');
      row.className = 'setting-row';
      const meta = document.createElement('div');
      meta.className = 'setting-meta';
      const title = document.createElement('span');
      title.className = 'setting-title';
      title.textContent = key;
      const pathSpan = document.createElement('span');
      pathSpan.className = 'setting-path';
      pathSpan.textContent = [...basePath, key].join('.');
      meta.appendChild(title);
      meta.appendChild(pathSpan);

      const ctrl = createControlForValue([...basePath, key], val, rootObj);
      row.appendChild(meta);
      row.appendChild(ctrl);
      rows.appendChild(row);
    });
    card.appendChild(rows);
    el.sectionBody.appendChild(card);
  }

  nestedSections.forEach(([sectionKey, sectionVal]) => {
    const card = document.createElement('div');
    card.className = 'card';
    const head = document.createElement('div');
    head.className = 'card-head';
    const h3 = document.createElement('h3');
    h3.textContent = sectionKey;
    const sub = document.createElement('span');
    sub.className = 'mono muted';
    sub.textContent = [...basePath, sectionKey].join('.');
    head.appendChild(h3);
    head.appendChild(sub);
    card.appendChild(head);

    const rows = document.createElement('div');
    rows.className = 'card-rows';
    Object.entries(sectionVal).forEach(([k, v]) => {
      const row = document.createElement('div');
      row.className = 'setting-row';
      const meta = document.createElement('div');
      meta.className = 'setting-meta';
      const title = document.createElement('span');
      title.className = 'setting-title';
      title.textContent = k;
      const pathSpan = document.createElement('span');
      pathSpan.className = 'setting-path';
      pathSpan.textContent = [...basePath, sectionKey, k].join('.');
      meta.appendChild(title);
      meta.appendChild(pathSpan);

      const ctrl = createControlForValue([...basePath, sectionKey, k], v, rootObj);
      row.appendChild(meta);
      row.appendChild(ctrl);
      rows.appendChild(row);
    });
    card.appendChild(rows);
    el.sectionBody.appendChild(card);
  });
}

function renderOverview() {
  el.sectionTitle.textContent = 'Overview & DB Health';
  el.sectionSubtitle.textContent =
    'Live storage telemetry from /api/admin/health and auto-discovered page registry.';
  el.sectionActions.classList.add('hidden');
  el.sectionBody.textContent = '';

  const h = state.health || {};
  const s = state.schema || {};
  const cfg = state.draftConfig || {};

  const grid = document.createElement('div');
  grid.className = 'metrics-grid';
  const metrics = [
    ['Storage Mode', h.storageMode || 'unknown'],
    ['Storage Health', h.storageHealthy ? 'Healthy (200)' : 'Degraded (503)'],
    ['Runtime', h.runtime || 'unknown'],
    ['Entry Pages', String((s.entryPageIds || []).length)],
    ['Target Pages', String((s.trgPageIds || []).length)],
    ['Config Snapshots', String(state.configHistory.length)],
    ['Active Entry', (cfg.routing && cfg.routing.activeEntryPageId) || '-'],
    ['Active Target', (cfg.routing && cfg.routing.activeTrgPageId) || '-'],
  ];

  metrics.forEach(([label, val]) => {
    const card = document.createElement('div');
    card.className = 'metric-card';
    const lbl = document.createElement('div');
    lbl.className = 'metric-label';
    lbl.textContent = label;
    const v = document.createElement('div');
    v.className = 'metric-value';
    v.textContent = val;
    card.appendChild(lbl);
    card.appendChild(v);
    grid.appendChild(card);
  });
  el.sectionBody.appendChild(grid);
}

function renderLiveData() {
  el.sectionTitle.textContent = 'Live Data (Database)';
  el.sectionSubtitle.textContent =
    'Inspect and mutate live Chats, Messages, and Admin Tasks directly via /api/admin/* endpoints.';
  el.sectionActions.classList.add('hidden');
  el.sectionBody.textContent = '';

  const tabBar = document.createElement('div');
  tabBar.className = 'tab-bar';
  const tabs = [
    ['chats', `Chats (${state.chats.length})`],
    ['messages', `Messages (Chat #${state.selectedChatId})`],
    ['tasks', `Admin Tasks (${state.tasks.length})`],
  ];
  tabs.forEach(([key, label]) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `tab-btn ${state.liveDataTab === key ? 'active' : ''}`;
    btn.textContent = label;
    btn.addEventListener('click', () => {
      state.liveDataTab = key;
      renderActiveSection();
    });
    tabBar.appendChild(btn);
  });
  el.sectionBody.appendChild(tabBar);

  if (state.liveDataTab === 'chats') {
    const wrap = document.createElement('div');
    wrap.className = 'data-table-wrap';
    const table = document.createElement('table');
    table.className = 'data-table';
    table.innerHTML =
      '<thead><tr><th>ID</th><th>Name</th><th>Last Message</th><th>Unread</th><th>Muted</th><th>Actions</th></tr></thead>';
    const tbody = document.createElement('tbody');

    state.chats.forEach((chat) => {
      const tr = document.createElement('tr');
      const tdId = document.createElement('td');
      tdId.className = 'mono';
      tdId.textContent = String(chat.id);

      const tdName = document.createElement('td');
      const nameInput = document.createElement('input');
      nameInput.type = 'text';
      nameInput.className = 'inline-input';
      nameInput.value = chat.name;
      tdName.appendChild(nameInput);

      const tdLast = document.createElement('td');
      tdLast.className = 'muted';
      tdLast.textContent = String(chat.lastMsg || '').slice(0, 48);

      const tdUnread = document.createElement('td');
      const unreadBtn = document.createElement('button');
      unreadBtn.type = 'button';
      unreadBtn.className = 'btn btn-sm';
      unreadBtn.textContent = chat.isUnread ? 'Unread' : 'Read';
      unreadBtn.addEventListener('click', async () => {
        try {
          const res = await apiFetch(`/api/admin/chats/${chat.id}`, {
            method: 'PATCH',
            body: JSON.stringify({ isUnread: !chat.isUnread }),
          });
          Object.assign(chat, res.chat);
          renderActiveSection();
          reloadLivePreview();
          setAlert('ok', `Chat #${chat.id} unread status updated.`);
        } catch (err) {
          setAlert('error', err.message);
        }
      });
      tdUnread.appendChild(unreadBtn);

      const tdMuted = document.createElement('td');
      const muteBtn = document.createElement('button');
      muteBtn.type = 'button';
      muteBtn.className = 'btn btn-sm';
      muteBtn.textContent = chat.isMuted ? 'Muted' : 'Active';
      muteBtn.addEventListener('click', async () => {
        try {
          const res = await apiFetch(`/api/admin/chats/${chat.id}`, {
            method: 'PATCH',
            body: JSON.stringify({ isMuted: !chat.isMuted }),
          });
          Object.assign(chat, res.chat);
          renderActiveSection();
          reloadLivePreview();
          setAlert('ok', `Chat #${chat.id} mute status updated.`);
        } catch (err) {
          setAlert('error', err.message);
        }
      });
      tdMuted.appendChild(muteBtn);

      const tdAct = document.createElement('td');
      tdAct.style.display = 'flex';
      tdAct.style.gap = '6px';
      const saveNameBtn = document.createElement('button');
      saveNameBtn.type = 'button';
      saveNameBtn.className = 'btn btn-sm btn-primary';
      saveNameBtn.textContent = 'Save';
      saveNameBtn.addEventListener('click', async () => {
        try {
          const res = await apiFetch(`/api/admin/chats/${chat.id}`, {
            method: 'PATCH',
            body: JSON.stringify({ name: nameInput.value }),
          });
          Object.assign(chat, res.chat);
          reloadLivePreview();
          setAlert('ok', `Chat #${chat.id} name saved.`);
        } catch (err) {
          setAlert('error', err.message);
        }
      });

      const viewMsgsBtn = document.createElement('button');
      viewMsgsBtn.type = 'button';
      viewMsgsBtn.className = 'btn btn-sm';
      viewMsgsBtn.textContent = 'Messages';
      viewMsgsBtn.addEventListener('click', () => {
        state.selectedChatId = chat.id;
        state.liveDataTab = 'messages';
        renderActiveSection();
      });

      tdAct.appendChild(saveNameBtn);
      tdAct.appendChild(viewMsgsBtn);
      tr.append(tdId, tdName, tdLast, tdUnread, tdMuted, tdAct);
      tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    wrap.appendChild(table);
    el.sectionBody.appendChild(wrap);
    return;
  }

  if (state.liveDataTab === 'messages') {
    const toolbar = document.createElement('form');
    toolbar.className = 'toolbar-form';
    const chatSelect = document.createElement('select');
    state.chats.forEach((c) => {
      const opt = document.createElement('option');
      opt.value = String(c.id);
      opt.textContent = `#${c.id} — ${c.name}`;
      if (c.id === state.selectedChatId) opt.selected = true;
      chatSelect.appendChild(opt);
    });
    chatSelect.addEventListener('change', () => {
      state.selectedChatId = Number(chatSelect.value);
      renderActiveSection();
    });

    const msgInput = document.createElement('input');
    msgInput.type = 'text';
    msgInput.placeholder = 'Send new message as admin...';
    const sendBtn = document.createElement('button');
    sendBtn.type = 'submit';
    sendBtn.className = 'btn btn-primary';
    sendBtn.textContent = 'Send Message';

    toolbar.append(chatSelect, msgInput, sendBtn);
    toolbar.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!msgInput.value.trim()) return;
      try {
        const res = await apiFetch(`/api/admin/chats/${state.selectedChatId}/messages`, {
          method: 'POST',
          body: JSON.stringify({ text: msgInput.value.trim() }),
        });
        const items = state.threadsByChatId[String(state.selectedChatId)] || [];
        items.push(res.item);
        state.threadsByChatId[String(state.selectedChatId)] = items;
        const targetChat = state.chats.find((c) => c.id === state.selectedChatId);
        if (targetChat && res.chat) Object.assign(targetChat, res.chat);
        renderActiveSection();
        reloadLivePreview();
        setAlert('ok', `Message #${res.item.id} added to Chat #${state.selectedChatId}.`);
      } catch (err) {
        setAlert('error', err.message);
      }
    });
    el.sectionBody.appendChild(toolbar);

    const items = state.threadsByChatId[String(state.selectedChatId)] || [];
    const wrap = document.createElement('div');
    wrap.className = 'data-table-wrap';
    const table = document.createElement('table');
    table.className = 'data-table';
    table.innerHTML =
      '<thead><tr><th>ID</th><th>Kind</th><th>Sender</th><th>Text / Call</th><th>Time</th><th>Action</th></tr></thead>';
    const tbody = document.createElement('tbody');
    items.forEach((m) => {
      const tr = document.createElement('tr');
      const tdId = document.createElement('td');
      tdId.className = 'mono';
      tdId.textContent = String(m.id);
      const tdKind = document.createElement('td');
      tdKind.className = 'mono';
      tdKind.textContent = m.kind;
      const tdSender = document.createElement('td');
      tdSender.textContent = m.sender || '-';
      const tdText = document.createElement('td');
      tdText.textContent = m.text || m.date || '-';
      const tdTime = document.createElement('td');
      tdTime.className = 'mono muted';
      tdTime.textContent = m.time || '-';
      const tdAct = document.createElement('td');
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-sm btn-danger-outline';
      delBtn.textContent = 'Delete';
      delBtn.addEventListener('click', async () => {
        try {
          const res = await apiFetch(
            `/api/admin/chats/${state.selectedChatId}/messages/${m.id}`,
            { method: 'DELETE' }
          );
          state.threadsByChatId[String(state.selectedChatId)] = res.items;
          const targetChat = state.chats.find((c) => c.id === state.selectedChatId);
          if (targetChat && res.chat) Object.assign(targetChat, res.chat);
          renderActiveSection();
          reloadLivePreview();
          setAlert('ok', `Message #${m.id} deleted.`);
        } catch (err) {
          setAlert('error', err.message);
        }
      });
      tdAct.appendChild(delBtn);
      tr.append(tdId, tdKind, tdSender, tdText, tdTime, tdAct);
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    wrap.appendChild(table);
    el.sectionBody.appendChild(wrap);
    return;
  }

  // Admin Tasks Tab
  const taskForm = document.createElement('form');
  taskForm.className = 'toolbar-form';
  const titleInput = document.createElement('input');
  titleInput.type = 'text';
  titleInput.placeholder = 'New admin task title...';
  const addBtn = document.createElement('button');
  addBtn.type = 'submit';
  addBtn.className = 'btn btn-primary';
  addBtn.textContent = 'Add Task';
  taskForm.append(titleInput, addBtn);
  taskForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!titleInput.value.trim()) return;
    try {
      const res = await apiFetch('/api/admin/tasks', {
        method: 'POST',
        body: JSON.stringify({ title: titleInput.value.trim() }),
      });
      state.tasks.unshift(res.task);
      renderActiveSection();
      setAlert('ok', `Task #${res.task.id} created.`);
    } catch (err) {
      setAlert('error', err.message);
    }
  });
  el.sectionBody.appendChild(taskForm);

  const wrap = document.createElement('div');
  wrap.className = 'data-table-wrap';
  const table = document.createElement('table');
  table.className = 'data-table';
  table.innerHTML =
    '<thead><tr><th>ID</th><th>Title</th><th>Status</th><th>Priority</th><th>Action</th></tr></thead>';
  const tbody = document.createElement('tbody');
  state.tasks.forEach((task) => {
    const tr = document.createElement('tr');
    const tdId = document.createElement('td');
    tdId.className = 'mono';
    tdId.textContent = String(task.id);
    const tdTitle = document.createElement('td');
    tdTitle.textContent = task.title;
    const tdStatus = document.createElement('td');
    const statusSel = document.createElement('select');
    ['pending', 'in_progress', 'done'].forEach((st) => {
      const opt = document.createElement('option');
      opt.value = st;
      opt.textContent = st;
      if (st === task.status) opt.selected = true;
      statusSel.appendChild(opt);
    });
    statusSel.addEventListener('change', async () => {
      try {
        const res = await apiFetch(`/api/admin/tasks/${task.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ status: statusSel.value }),
        });
        Object.assign(task, res.task);
        setAlert('ok', `Task #${task.id} status updated.`);
      } catch (err) {
        setAlert('error', err.message);
      }
    });
    tdStatus.appendChild(statusSel);

    const tdPri = document.createElement('td');
    tdPri.className = 'mono';
    tdPri.textContent = task.priority || 'normal';

    const tdAct = document.createElement('td');
    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn-sm btn-danger-outline';
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', async () => {
      try {
        const res = await apiFetch(`/api/admin/tasks/${task.id}`, {
          method: 'DELETE',
        });
        state.tasks = res.tasks;
        renderActiveSection();
        setAlert('ok', `Task #${task.id} deleted.`);
      } catch (err) {
        setAlert('error', err.message);
      }
    });
    tdAct.appendChild(delBtn);
    tr.append(tdId, tdTitle, tdStatus, tdPri, tdAct);
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  wrap.appendChild(table);
  el.sectionBody.appendChild(wrap);
}

function renderConfigHistory() {
  el.sectionTitle.textContent = 'Config Rollback History';
  el.sectionSubtitle.textContent =
    'Restore any of the last 10 configuration snapshots in 1 click via /api/admin/config/rollback.';
  el.sectionActions.classList.add('hidden');
  el.sectionBody.textContent = '';

  const wrap = document.createElement('div');
  wrap.className = 'data-table-wrap';
  const table = document.createElement('table');
  table.className = 'data-table';
  table.innerHTML =
    '<thead><tr><th>Snapshot ID</th><th>Saved At</th><th>Entry Page</th><th>Target Page</th><th>Action</th></tr></thead>';
  const tbody = document.createElement('tbody');

  if (!state.configHistory || state.configHistory.length === 0) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 5;
    td.className = 'muted';
    td.textContent = 'No config snapshots yet. Snapshots are recorded automatically on Save or Reset.';
    tr.appendChild(td);
    tbody.appendChild(tr);
  } else {
    state.configHistory.forEach((entry) => {
      const tr = document.createElement('tr');
      const tdId = document.createElement('td');
      tdId.className = 'mono';
      tdId.textContent = entry.id || '-';

      const tdTime = document.createElement('td');
      tdTime.className = 'mono muted';
      tdTime.textContent = entry.savedAt || '-';

      const routing = (entry.config && entry.config.routing) || {};
      const tdEntry = document.createElement('td');
      tdEntry.className = 'mono';
      tdEntry.textContent = routing.activeEntryPageId || '-';

      const tdTrg = document.createElement('td');
      tdTrg.className = 'mono';
      tdTrg.textContent = routing.activeTrgPageId || '-';

      const tdAct = document.createElement('td');
      const rollbackBtn = document.createElement('button');
      rollbackBtn.type = 'button';
      rollbackBtn.className = 'btn btn-sm btn-primary';
      rollbackBtn.textContent = 'Rollback';
      rollbackBtn.addEventListener('click', async () => {
        if (!window.confirm(`Rollback configuration to snapshot ${entry.id}?`)) {
          return;
        }
        clearAlert();
        rollbackBtn.disabled = true;
        try {
          const res = await apiFetch('/api/admin/config/rollback', {
            method: 'POST',
            body: JSON.stringify({ id: entry.id }),
          });
          state.config = res.config;
          state.draftConfig = deepClone(res.config);
          state.configHistory = Array.isArray(res.history) ? res.history : state.configHistory;
          setDirty(false);
          renderActiveSection();
          reloadLivePreview();
          setAlert('ok', `Configuration rolled back to snapshot ${entry.id}.`);
        } catch (err) {
          setAlert('error', err.message);
        } finally {
          rollbackBtn.disabled = false;
        }
      });
      tdAct.appendChild(rollbackBtn);

      tr.append(tdId, tdTime, tdEntry, tdTrg, tdAct);
      tbody.appendChild(tr);
    });
  }

  table.appendChild(tbody);
  wrap.appendChild(table);
  el.sectionBody.appendChild(wrap);
}

function renderJsonInspector() {
  el.sectionTitle.textContent = 'JSON Inspector & Export';
  el.sectionSubtitle.textContent =
    'Inspect, export, or apply raw JSON config patches directly to /api/admin/config.';
  el.sectionActions.classList.add('hidden');
  el.sectionBody.textContent = '';

  const bar = document.createElement('div');
  bar.className = 'toolbar-form';
  const exportBtn = document.createElement('button');
  exportBtn.type = 'button';
  exportBtn.className = 'btn';
  exportBtn.textContent = 'Export Config JSON';

  const applyBtn = document.createElement('button');
  applyBtn.type = 'button';
  applyBtn.className = 'btn btn-primary';
  applyBtn.textContent = 'Apply & Save JSON';

  bar.append(exportBtn, applyBtn);

  const editor = document.createElement('textarea');
  editor.className = 'json-inspector-box';
  editor.value = JSON.stringify(state.draftConfig, null, 2);

  exportBtn.addEventListener('click', () => {
    const blob = new Blob([editor.value], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'app-config-snapshot.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  applyBtn.addEventListener('click', async () => {
    clearAlert();
    let parsed = null;
    try {
      parsed = JSON.parse(editor.value);
    } catch (err) {
      setAlert('error', `Invalid JSON syntax: ${err.message}`);
      return;
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      setAlert('error', 'Config JSON must be an object.');
      return;
    }
    const { schemaVersion: _v, ...patch } = parsed;
    try {
      const res = await apiFetch('/api/admin/config', {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      state.config = res.config;
      state.draftConfig = deepClone(res.config);
      await refreshConfigHistory();
      setDirty(false);
      renderActiveSection();
      reloadLivePreview();
      setAlert('ok', 'Raw JSON configuration validated and saved to database.');
    } catch (err) {
      setAlert('error', err.message);
    }
  });

  el.sectionBody.append(bar, editor);
}

function renderActiveSection() {
  renderHealthPill();
  renderSidebar();
  el.sectionBody.textContent = '';

  if (state.activeSection === 'overview') {
    renderOverview();
    return;
  }

  if (state.activeSection === 'live-data') {
    renderLiveData();
    return;
  }

  if (state.activeSection === 'history') {
    renderConfigHistory();
    return;
  }

  if (state.activeSection === 'json-inspector') {
    renderJsonInspector();
    return;
  }

  el.sectionActions.classList.remove('hidden');

  if (state.activeSection === 'global') {
    el.sectionTitle.textContent = 'Global App Config';
    el.sectionSubtitle.textContent =
      'Controls site identity, routing defaults, popup behavior, and profile generation.';
    const { pages: _ignoredPages, schemaVersion: _v, ...globalSections } =
      state.draftConfig || {};
    renderObjectCards(globalSections, state.draftConfig, [], 'Core Settings');
    return;
  }

  if (state.activeSection.startsWith('page:')) {
    const pageId = state.activeSection.slice(5);
    const manifest = (state.schema && state.schema.manifests && state.schema.manifests[pageId]) || {};
    const pageCfg =
      (state.draftConfig && state.draftConfig.pages && state.draftConfig.pages[pageId]) || {};
    el.sectionTitle.textContent = (manifest.meta && manifest.meta.title) || pageId;
    el.sectionSubtitle.textContent =
      (manifest.meta && manifest.meta.description) || `Dynamic configuration for ${pageId}`;
    renderObjectCards(
      pageCfg,
      state.draftConfig,
      ['pages', pageId],
      `${pageId} Config`
    );
  }
}

function switchSection(nextSection) {
  state.activeSection = nextSection;
  closeMobileSidebar();
  renderActiveSection();
}

function closeMobileSidebar() {
  el.sidebar.classList.remove('open');
  el.sidebarBackdrop.classList.add('hidden');
}

async function handleSaveConfig() {
  if (state.saving) return;
  state.saving = true;
  el.saveConfigBtn.disabled = true;
  clearAlert();
  try {
    const { schemaVersion: _v, ...patch } = state.draftConfig || {};
    const res = await apiFetch('/api/admin/config', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    state.config = res.config;
    state.draftConfig = deepClone(res.config);
    await refreshConfigHistory();
    setDirty(false);
    renderActiveSection();
    reloadLivePreview();
    setAlert('ok', 'Configuration saved to database.');
  } catch (err) {
    if (err.status === 401) {
      setAlert('error', `${err.message} — Reconnect with a valid API_AUTH_TOKEN.`);
    } else {
      setAlert('error', err.message);
    }
  } finally {
    state.saving = false;
    el.saveConfigBtn.disabled = false;
  }
}

async function handleResetConfig() {
  if (state.saving) return;
  if (!window.confirm('Reset Global App Config & Page Configs to factory defaults?')) {
    return;
  }
  state.saving = true;
  el.resetConfigBtn.disabled = true;
  clearAlert();
  try {
    const res = await apiFetch('/api/admin/config/reset', { method: 'POST' });
    state.config = res.config;
    state.draftConfig = deepClone(res.config);
    await refreshConfigHistory();
    setDirty(false);
    renderActiveSection();
    reloadLivePreview();
    setAlert('ok', 'Configuration reset to defaults and persisted.');
  } catch (err) {
    setAlert('error', err.message);
  } finally {
    state.saving = false;
    el.resetConfigBtn.disabled = false;
  }
}

el.apiBaseInput.value = window.location.origin;

function applyTheme(theme) {
  const next = theme === 'dark' ? 'dark' : 'light';
  state.theme = next;
  document.documentElement.setAttribute('data-theme', next);
  el.themeToggleBtn.textContent = next === 'dark' ? 'Light' : 'Dark';
  try {
    window.localStorage.setItem('admin-theme', next);
  } catch {
    // ignore storage errors
  }
}

try {
  applyTheme(window.localStorage.getItem('admin-theme') || 'light');
} catch {
  applyTheme('light');
}

el.themeToggleBtn.addEventListener('click', () => {
  applyTheme(state.theme === 'dark' ? 'light' : 'dark');
});

if (el.previewToggleBtn) {
  el.previewToggleBtn.addEventListener('click', () => togglePreviewPane());
}
if (el.previewDesktopBtn) {
  el.previewDesktopBtn.addEventListener('click', () => setPreviewViewport('desktop'));
}
if (el.previewMobileBtn) {
  el.previewMobileBtn.addEventListener('click', () => setPreviewViewport('mobile'));
}
if (el.previewReloadBtn) {
  el.previewReloadBtn.addEventListener('click', () => reloadLivePreview(true));
}

if (el.pageSearchInput) {
  el.pageSearchInput.addEventListener('input', () => {
    state.pageSearchQuery = el.pageSearchInput.value;
    renderSidebar();
  });
}

el.authForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  el.authAlert.classList.add('hidden');
  el.connectBtn.disabled = true;
  state.apiBaseUrl = normalizeBaseUrl(el.apiBaseInput.value);
  state.authToken = el.apiTokenInput.value.trim();
  try {
    await connectAndSync();
    el.authGate.classList.add('hidden');
    el.appShell.classList.remove('hidden');
    setPreviewViewport(state.previewViewport);
    renderActiveSection();
  } catch (err) {
    el.authAlert.textContent = err.message;
    el.authAlert.classList.remove('hidden');
  } finally {
    el.connectBtn.disabled = false;
  }
});

document.querySelectorAll('.sidebar .nav-item[data-section]').forEach((btn) => {
  btn.addEventListener('click', () => switchSection(btn.dataset.section));
});

el.refreshBtn.addEventListener('click', async () => {
  clearAlert();
  try {
    await connectAndSync();
    renderActiveSection();
    reloadLivePreview();
    setAlert('ok', 'Synced latest schema, config, and history from database.');
  } catch (err) {
    setAlert('error', err.message);
  }
});

el.disconnectBtn.addEventListener('click', () => {
  state.connected = false;
  state.authToken = '';
  el.apiTokenInput.value = '';
  togglePreviewPane(false);
  el.appShell.classList.add('hidden');
  el.authGate.classList.remove('hidden');
});

el.saveConfigBtn.addEventListener('click', handleSaveConfig);
el.resetConfigBtn.addEventListener('click', handleResetConfig);
el.mainAlertDismiss.addEventListener('click', clearAlert);

el.mobileNavBtn.addEventListener('click', () => {
  const isOpen = el.sidebar.classList.toggle('open');
  el.sidebarBackdrop.classList.toggle('hidden', !isOpen);
});
el.sidebarBackdrop.addEventListener('click', closeMobileSidebar);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && el.sidebar.classList.contains('open')) {
    closeMobileSidebar();
  }
});
