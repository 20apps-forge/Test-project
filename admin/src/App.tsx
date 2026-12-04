import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  AdminApiError,
  applyAdminChatProfiles,
  connectAndSync,
  createAdminTask,
  deleteAdminChatMessage,
  deleteAdminTask,
  fetchConfigHistory,
  loadSavedApiBaseUrl,
  normalizeBaseUrl,
  patchAdminChat,
  patchAdminTask,
  resetConfigToDefaults,
  rollbackConfigSnapshot,
  saveApiBaseUrl,
  saveConfigPatch,
  sendAdminChatMessage,
} from './api';
import { AuthGate } from './components/AuthGate';
import { ConfigSection } from './components/ConfigSection';
import { ConfirmBar } from './components/ConfirmBar';
import { HistorySection } from './components/HistorySection';
import { JsonInspectorSection } from './components/JsonInspectorSection';
import { LiveDataSection } from './components/LiveDataSection';
import { LivePreviewPane } from './components/LivePreviewPane';
import { OverviewSection } from './components/OverviewSection';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import type {
  AdminChat,
  AdminHealth,
  AdminSchema,
  AdminSection,
  AdminTask,
  AdminTheme,
  AdminThreadItem,
  ConfigHistoryEntry,
  GlobalAppConfig,
  PreviewViewport,
  ProfileConfig,
} from './types';

const FORBIDDEN_PATH_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj)) as T;
}

function sanitizeConfigPatchForApi(rawPatch: Record<string, unknown>): Record<string, unknown> {
  const cloned = deepClone(rawPatch);
  delete cloned.schemaVersion;
  if (cloned.pages && typeof cloned.pages === 'object' && !Array.isArray(cloned.pages)) {
    const cleanPages: Record<string, unknown> = {};
    for (const [pageId, pageVal] of Object.entries(cloned.pages as Record<string, unknown>)) {
      if (FORBIDDEN_PATH_KEYS.has(pageId)) continue;
      if (pageVal && typeof pageVal === 'object' && !Array.isArray(pageVal)) {
        const { pageId: _ignoredPageId, ...sections } = pageVal as Record<string, unknown>;
        cleanPages[pageId] = sections;
      } else {
        cleanPages[pageId] = pageVal;
      }
    }
    cloned.pages = cleanPages;
  }
  return cloned;
}

export default function App() {
  const [apiBaseUrl, setApiBaseUrl] = useState(loadSavedApiBaseUrl);
  const [authToken, setAuthToken] = useState('');
  const [connected, setConnected] = useState(false);

  const [health, setHealth] = useState<AdminHealth | null>(null);
  const [schema, setSchema] = useState<AdminSchema | null>(null);
  const [draftConfig, setDraftConfig] = useState<GlobalAppConfig | null>(null);
  const [configHistory, setConfigHistory] = useState<ConfigHistoryEntry[]>([]);
  const [chats, setChats] = useState<AdminChat[]>([]);
  const [threadsByChatId, setThreadsByChatId] = useState<Record<string, AdminThreadItem[]>>({});
  const [profileConfig, setProfileConfig] = useState<ProfileConfig | null>(null);
  const [tasks, setTasks] = useState<AdminTask[]>([]);
  const [selectedChatId, setSelectedChatId] = useState(1);

  const [activeSection, setActiveSection] = useState<AdminSection>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewViewport, setPreviewViewport] = useState<PreviewViewport>('desktop');
  const [previewNonce, setPreviewNonce] = useState(() => Date.now());

  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [alert, setAlert] = useState<{ type: 'ok' | 'error'; message: string } | null>(null);

  const [theme, setTheme] = useState<AdminTheme>(() => {
    try {
      return window.localStorage.getItem('admin-theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem('admin-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileNavOpen) {
        setMobileNavOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mobileNavOpen]);

  const applySnapshot = async (base: string, token: string) => {
    const snap = await connectAndSync(base, token);
    setHealth(snap.health);
    setSchema(snap.schema);
    setDraftConfig(deepClone(snap.config));
    setConfigHistory(snap.configHistory);
    setChats(snap.chats);
    setThreadsByChatId(snap.threadsByChatId);
    setProfileConfig(snap.profileConfig);
    setTasks(snap.tasks);
    if (snap.chats.length > 0 && !snap.chats.some((c) => c.id === selectedChatId)) {
      setSelectedChatId(snap.chats[0].id);
    }
    setConnected(true);
    setDirty(false);
  };

  const handleConnect = async (rawBase: string, token: string) => {
    const normalized = normalizeBaseUrl(rawBase);
    await applySnapshot(normalized, token);
    saveApiBaseUrl(normalized);
    setApiBaseUrl(normalized);
    setAuthToken(token);
  };

  const handleRefresh = async () => {
    setAlert(null);
    try {
      await applySnapshot(apiBaseUrl, authToken);
      setPreviewNonce(Date.now());
      setAlert({ type: 'ok', message: 'Synced latest schema, config, and history from database.' });
    } catch (err) {
      setAlert({
        type: 'error',
        message: err instanceof Error ? err.message : 'Sync failed',
      });
    }
  };

  const handleDisconnect = () => {
    setConnected(false);
    setAuthToken('');
    setPreviewOpen(false);
    setAlert(null);
    setConfirmResetOpen(false);
  };

  const handleUpdatePath = (pathParts: string[], value: unknown) => {
    if (
      pathParts.length === 0 ||
      pathParts.some((key) => !key || FORBIDDEN_PATH_KEYS.has(key))
    ) {
      return;
    }
    setDraftConfig((prev) => {
      const next = deepClone(prev || {});
      let cursor: Record<string, unknown> = next;
      for (let i = 0; i < pathParts.length - 1; i += 1) {
        const key = pathParts[i];
        if (!cursor[key] || typeof cursor[key] !== 'object') {
          cursor[key] = {};
        }
        cursor = cursor[key] as Record<string, unknown>;
      }
      cursor[pathParts[pathParts.length - 1]] = value;
      return next;
    });
    setDirty(true);
  };

  const handleSaveConfigPatch = async (patch: Record<string, unknown>) => {
    if (saving) return;
    setSaving(true);
    setAlert(null);
    try {
      const cleanPatch = sanitizeConfigPatchForApi(patch);
      const res = await saveConfigPatch(apiBaseUrl, authToken, cleanPatch);
      setDraftConfig(deepClone(res.config));
      const history = await fetchConfigHistory(apiBaseUrl, authToken);
      setConfigHistory(history);
      setDirty(false);
      setPreviewNonce(Date.now());
      setAlert({ type: 'ok', message: 'Configuration saved to database.' });
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 401) {
        setAlert({
          type: 'error',
          message: `${err.message} — Reconnect with a valid API_AUTH_TOKEN.`,
        });
      } else {
        setAlert({
          type: 'error',
          message: err instanceof Error ? err.message : 'Save failed',
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleResetConfig = async () => {
    if (saving) return;
    setSaving(true);
    setAlert(null);
    try {
      const res = await resetConfigToDefaults(apiBaseUrl, authToken);
      setDraftConfig(deepClone(res.config));
      const history = await fetchConfigHistory(apiBaseUrl, authToken);
      setConfigHistory(history);
      setDirty(false);
      setConfirmResetOpen(false);
      setPreviewNonce(Date.now());
      setAlert({ type: 'ok', message: 'Configuration reset to defaults and persisted.' });
    } catch (err) {
      setAlert({
        type: 'error',
        message: err instanceof Error ? err.message : 'Reset failed',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRollback = async (id: string) => {
    if (saving) return;
    setSaving(true);
    setAlert(null);
    try {
      const res = await rollbackConfigSnapshot(apiBaseUrl, authToken, id);
      setDraftConfig(deepClone(res.config));
      if (Array.isArray(res.history)) setConfigHistory(res.history);
      setDirty(false);
      setPreviewNonce(Date.now());
      setAlert({ type: 'ok', message: `Configuration rolled back to snapshot ${id}.` });
    } catch (err) {
      setAlert({
        type: 'error',
        message: err instanceof Error ? err.message : 'Rollback failed',
      });
    } finally {
      setSaving(false);
    }
  };

  if (!connected) {
    return <AuthGate initialBaseUrl={apiBaseUrl} onConnect={handleConnect} />;
  }

  let sectionTitle = 'Overview & DB Health';
  let sectionSubtitle =
    'Live storage telemetry from /api/admin/health and auto-discovered page registry.';
  const showConfigActions = activeSection === 'global' || activeSection.startsWith('page:');

  if (activeSection === 'global') {
    sectionTitle = 'Global App Config';
    sectionSubtitle =
      'Controls site identity, routing defaults, popup behavior, and profile generation.';
  } else if (activeSection.startsWith('page:')) {
    const pageId = activeSection.slice(5);
    const meta = schema?.manifests?.[pageId]?.meta;
    sectionTitle = meta?.title || pageId;
    sectionSubtitle = meta?.description || `Dynamic configuration for ${pageId}`;
  } else if (activeSection === 'live-data') {
    sectionTitle = 'Live Data (Database)';
    sectionSubtitle =
      'Inspect and mutate live Chats, Messages, Profiles, and Admin Tasks directly via /api/admin/* endpoints.';
  } else if (activeSection === 'history') {
    sectionTitle = 'Config Rollback History';
    sectionSubtitle =
      'Restore any of the last 10 configuration snapshots in 1 click via /api/admin/config/rollback.';
  } else if (activeSection === 'json-inspector') {
    sectionTitle = 'JSON Inspector & Export';
    sectionSubtitle =
      'Inspect, export, or apply raw JSON config patches directly to /api/admin/config.';
  }

  const { pages: _ignoredPages, schemaVersion: _v, ...globalSections } = draftConfig || {};

  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 text-zinc-950 dark:bg-zinc-950 dark:text-zinc-50">
      <TopBar
        health={health}
        dirty={dirty}
        previewOpen={previewOpen}
        theme={theme}
        onToggleMobileNav={() => setMobileNavOpen((prev) => !prev)}
        onTogglePreview={() => {
          setPreviewOpen((prev) => {
            if (!prev) setPreviewNonce(Date.now());
            return !prev;
          });
        }}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onRefresh={() => void handleRefresh()}
        onDisconnect={handleDisconnect}
      />

      <div className="flex min-h-0 flex-1 flex-wrap xl:flex-nowrap">
        <Sidebar
          schema={schema}
          activeSection={activeSection}
          mobileOpen={mobileNavOpen}
          onSelectSection={(sec) => {
            setActiveSection(sec);
            setMobileNavOpen(false);
          }}
          onCloseMobile={() => setMobileNavOpen(false)}
        />

        <main className="min-w-0 flex-1 px-4 py-5 pb-12 sm:px-6 xl:max-w-[980px]">
          {alert && (
            <div
              role="alert"
              className={`mb-4 flex items-center justify-between gap-2 rounded-md border px-3.5 py-2.5 text-xs ${
                alert.type === 'ok'
                  ? 'border-green-200 bg-green-50 text-green-700 dark:border-green-900/60 dark:bg-green-950/50 dark:text-green-300'
                  : 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300'
              }`}
            >
              <span>{alert.message}</span>
              <button
                type="button"
                aria-label="Dismiss"
                onClick={() => setAlert(null)}
                className="rounded p-0.5 hover:bg-black/5 dark:hover:bg-white/10"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <div className="mb-4 flex flex-wrap items-start justify-between gap-3 border-b border-zinc-200 pb-3.5 dark:border-zinc-800">
            <div>
              <h2 className="text-lg font-semibold">{sectionTitle}</h2>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                {sectionSubtitle}
              </p>
            </div>

            {showConfigActions && (
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setConfirmResetOpen(true)}
                  className="rounded-md border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50 dark:border-red-900/60 dark:bg-zinc-900 dark:text-red-400 dark:hover:bg-red-950/40"
                >
                  Reset Defaults
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    if (activeSection.startsWith('page:')) {
                      const pageId = activeSection.slice(5);
                      const pageObj = draftConfig?.pages?.[pageId] || {};
                      void handleSaveConfigPatch({ pages: { [pageId]: pageObj } });
                    } else {
                      void handleSaveConfigPatch(globalSections);
                    }
                  }}
                  className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            )}
          </div>

          {confirmResetOpen && showConfigActions && (
            <div className="mb-4">
              <ConfirmBar
                message="Reset Global App Config & Page Configs to factory defaults?"
                confirmLabel="Confirm Reset"
                busy={saving}
                onCancel={() => setConfirmResetOpen(false)}
                onConfirm={() => void handleResetConfig()}
              />
            </div>
          )}

          {activeSection === 'overview' && (
            <OverviewSection
              health={health}
              schema={schema}
              draftConfig={draftConfig}
              historyCount={configHistory.length}
            />
          )}

          {activeSection === 'global' && (
            <ConfigSection
              targetObj={globalSections}
              basePath={[]}
              cardTitlePrefix="Core Settings"
              schema={schema}
              onUpdatePath={handleUpdatePath}
              onInvalidJson={(msg) => setAlert({ type: 'error', message: msg })}
            />
          )}

          {activeSection.startsWith('page:') && (
            <ConfigSection
              targetObj={draftConfig?.pages?.[activeSection.slice(5)] || {}}
              basePath={['pages', activeSection.slice(5)]}
              cardTitlePrefix={`${activeSection.slice(5)} Config`}
              schema={schema}
              onUpdatePath={handleUpdatePath}
              onInvalidJson={(msg) => setAlert({ type: 'error', message: msg })}
            />
          )}

          {activeSection === 'live-data' && (
            <LiveDataSection
              chats={chats}
              threadsByChatId={threadsByChatId}
              profileConfig={profileConfig}
              tasks={tasks}
              selectedChatId={selectedChatId}
              onSelectChatId={setSelectedChatId}
              onApplyProfiles={async (payload) => {
                try {
                  const res = await applyAdminChatProfiles(apiBaseUrl, authToken, payload);
                  setChats(res.chats);
                  setProfileConfig(res.profileConfig);
                  setPreviewNonce(Date.now());
                  setAlert({
                    type: 'ok',
                    message: `Applied ${res.profileConfig.mode}/${res.profileConfig.scope} profiles (${res.profileConfig.sourceUsed || 'ok'}).`,
                  });
                } catch (err) {
                  setAlert({
                    type: 'error',
                    message: err instanceof Error ? err.message : 'Profile update failed',
                  });
                }
              }}
              onPatchChat={async (chatId, patch) => {
                try {
                  const res = await patchAdminChat(apiBaseUrl, authToken, chatId, patch);
                  setChats((prev) =>
                    prev.map((c) => (c.id === chatId ? { ...c, ...res.chat } : c))
                  );
                  setPreviewNonce(Date.now());
                  setAlert({ type: 'ok', message: `Chat #${chatId} updated.` });
                  return true;
                } catch (err) {
                  setAlert({
                    type: 'error',
                    message: err instanceof Error ? err.message : 'Update failed',
                  });
                  return false;
                }
              }}
              onSendMessage={async (chatId, text) => {
                try {
                  const res = await sendAdminChatMessage(apiBaseUrl, authToken, chatId, text);
                  setThreadsByChatId((prev) => ({
                    ...prev,
                    [String(chatId)]: [...(prev[String(chatId)] || []), res.item],
                  }));
                  if (res.chat) {
                    setChats((prev) =>
                      prev.map((c) => (c.id === chatId ? { ...c, ...res.chat } : c))
                    );
                  }
                  setPreviewNonce(Date.now());
                  setAlert({
                    type: 'ok',
                    message: `Message #${res.item.id} added to Chat #${chatId}.`,
                  });
                  return true;
                } catch (err) {
                  setAlert({
                    type: 'error',
                    message: err instanceof Error ? err.message : 'Send failed',
                  });
                  return false;
                }
              }}
              onDeleteMessage={async (chatId, messageId) => {
                try {
                  const res = await deleteAdminChatMessage(
                    apiBaseUrl,
                    authToken,
                    chatId,
                    messageId
                  );
                  setThreadsByChatId((prev) => ({
                    ...prev,
                    [String(chatId)]: res.items,
                  }));
                  if (res.chat) {
                    setChats((prev) =>
                      prev.map((c) => (c.id === chatId ? { ...c, ...res.chat } : c))
                    );
                  }
                  setPreviewNonce(Date.now());
                  setAlert({ type: 'ok', message: `Message #${messageId} deleted.` });
                } catch (err) {
                  setAlert({
                    type: 'error',
                    message: err instanceof Error ? err.message : 'Delete failed',
                  });
                }
              }}
              onCreateTask={async (payload) => {
                try {
                  const res = await createAdminTask(apiBaseUrl, authToken, payload);
                  setTasks((prev) => [res.task, ...prev]);
                  setAlert({ type: 'ok', message: `Task #${res.task.id} created.` });
                  return true;
                } catch (err) {
                  setAlert({
                    type: 'error',
                    message: err instanceof Error ? err.message : 'Create task failed',
                  });
                  return false;
                }
              }}
              onPatchTask={async (taskId, patch) => {
                try {
                  const res = await patchAdminTask(apiBaseUrl, authToken, taskId, patch);
                  setTasks((prev) =>
                    prev.map((t) => (t.id === taskId ? { ...t, ...res.task } : t))
                  );
                  setAlert({ type: 'ok', message: `Task #${taskId} updated.` });
                  return true;
                } catch (err) {
                  setAlert({
                    type: 'error',
                    message: err instanceof Error ? err.message : 'Update task failed',
                  });
                  return false;
                }
              }}
              onDeleteTask={async (taskId) => {
                try {
                  const res = await deleteAdminTask(apiBaseUrl, authToken, taskId);
                  setTasks(res.tasks);
                  setAlert({ type: 'ok', message: `Task #${taskId} deleted.` });
                } catch (err) {
                  setAlert({
                    type: 'error',
                    message: err instanceof Error ? err.message : 'Delete task failed',
                  });
                }
              }}
            />
          )}

          {activeSection === 'history' && (
            <HistorySection
              history={configHistory}
              saving={saving}
              onRollback={handleRollback}
            />
          )}

          {activeSection === 'json-inspector' && (
            <JsonInspectorSection
              draftConfig={draftConfig}
              saving={saving}
              onApplyJson={handleSaveConfigPatch}
              onError={(msg) => setAlert({ type: 'error', message: msg })}
            />
          )}
        </main>

        {previewOpen && (
          <LivePreviewPane
            apiBaseUrl={apiBaseUrl}
            viewport={previewViewport}
            previewNonce={previewNonce}
            onChangeViewport={setPreviewViewport}
            onReload={() => setPreviewNonce(Date.now())}
          />
        )}
      </div>
    </div>
  );
}
