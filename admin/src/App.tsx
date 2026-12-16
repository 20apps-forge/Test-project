import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AdminApiError,
  applyAdminChatProfiles,
  clearAdminSession,
  connectAndSync,
  createAdminTask,
  deleteAdminChatMessage,
  deleteAdminTask,
  fetchConfigHistory,
  loadSavedAdminSession,
  loadSavedApiBaseUrl,
  normalizeBaseUrl,
  patchAdminChat,
  patchAdminTask,
  resetConfigToDefaults,
  rollbackConfigSnapshot,
  saveAdminSession,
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
import { Badge, Button, Toast } from './components/ui';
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
const STATIC_SECTIONS = new Set<string>([
  'overview',
  'global',
  'messaging',
  'live-data',
  'history',
  'json-inspector',
]);

function readInitialSectionFromUrl(): AdminSection {
  try {
    const raw = new URLSearchParams(window.location.search).get('section')?.trim() || '';
    if (STATIC_SECTIONS.has(raw)) {
      return raw as AdminSection;
    }
    if (raw.startsWith('page:') && raw.length > 5) {
      return raw as AdminSection;
    }
  } catch {
    // ignore URL parse issues
  }
  return 'overview';
}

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

function isPlainRecord(val: unknown): val is Record<string, unknown> {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val);
}

function valuesEqualJson(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function computeConfigDiffPatch(
  baseConfig: GlobalAppConfig | null,
  draft: GlobalAppConfig | null
): Record<string, unknown> {
  if (!draft) return {};
  if (!baseConfig) return sanitizeConfigPatchForApi(draft as unknown as Record<string, unknown>);

  const diffObject = (
    baseObj: Record<string, unknown>,
    draftObj: Record<string, unknown>,
    depth: number
  ): Record<string, unknown> | undefined => {
    const out: Record<string, unknown> = {};
    let changed = false;

    for (const [key, draftVal] of Object.entries(draftObj)) {
      if (FORBIDDEN_PATH_KEYS.has(key) || key === 'schemaVersion') continue;
      const baseVal = baseObj[key];

      if (
        key === 'triggerTargetMap' ||
        depth >= 3 ||
        !isPlainRecord(draftVal) ||
        !isPlainRecord(baseVal)
      ) {
        if (!valuesEqualJson(baseVal, draftVal)) {
          out[key] = deepClone(draftVal);
          changed = true;
        }
        continue;
      }

      if (key === 'pages') {
        const pagesOut: Record<string, unknown> = {};
        let pagesChanged = false;
        for (const [pageId, pageDraftVal] of Object.entries(draftVal)) {
          if (FORBIDDEN_PATH_KEYS.has(pageId)) continue;
          const pageBaseVal = baseVal[pageId];
          if (isPlainRecord(pageDraftVal) && isPlainRecord(pageBaseVal)) {
            const pageDiff = diffObject(pageBaseVal, pageDraftVal, depth + 2);
            if (pageDiff) {
              pagesOut[pageId] = pageDiff;
              pagesChanged = true;
            }
          } else if (!valuesEqualJson(pageBaseVal, pageDraftVal)) {
            pagesOut[pageId] = deepClone(pageDraftVal);
            pagesChanged = true;
          }
        }
        if (pagesChanged) {
          out[key] = pagesOut;
          changed = true;
        }
        continue;
      }

      const nested = diffObject(baseVal, draftVal, depth + 1);
      if (nested) {
        out[key] = nested;
        changed = true;
      }
    }

    return changed ? out : undefined;
  };

  return (
    diffObject(
      baseConfig as unknown as Record<string, unknown>,
      draft as unknown as Record<string, unknown>,
      0
    ) || {}
  );
}

function mergeConfigPatches(
  primary: Record<string, unknown>,
  extra: Record<string, unknown>
): Record<string, unknown> {
  const out = deepClone(primary);
  for (const [key, val] of Object.entries(extra)) {
    if (FORBIDDEN_PATH_KEYS.has(key) || key === 'schemaVersion') continue;
    if (
      key === 'triggerTargetMap' ||
      !isPlainRecord(val) ||
      !isPlainRecord(out[key])
    ) {
      out[key] = deepClone(val);
    } else {
      out[key] = mergeConfigPatches(out[key] as Record<string, unknown>, val);
    }
  }
  return out;
}

export default function App() {
  const initialSavedSessionRef = useRef(loadSavedAdminSession());
  const restoreCancelledRef = useRef(false);
  const [apiBaseUrl, setApiBaseUrl] = useState(
    () => initialSavedSessionRef.current?.apiBaseUrl || loadSavedApiBaseUrl()
  );
  const [authToken, setAuthToken] = useState(
    () => initialSavedSessionRef.current?.authToken || ''
  );
  const [connected, setConnected] = useState(false);
  const [restoringSession, setRestoringSession] = useState(
    () => initialSavedSessionRef.current !== null
  );
  const [authGateError, setAuthGateError] = useState<string | null>(null);

  const [health, setHealth] = useState<AdminHealth | null>(null);
  const [schema, setSchema] = useState<AdminSchema | null>(null);
  const [syncedConfig, setSyncedConfig] = useState<GlobalAppConfig | null>(null);
  const [draftConfig, setDraftConfig] = useState<GlobalAppConfig | null>(null);
  const [configRevision, setConfigRevision] = useState<string | undefined>(undefined);
  const [configHistory, setConfigHistory] = useState<ConfigHistoryEntry[]>([]);
  const [chats, setChats] = useState<AdminChat[]>([]);
  const [threadsByChatId, setThreadsByChatId] = useState<Record<string, AdminThreadItem[]>>({});
  const [profileConfig, setProfileConfig] = useState<ProfileConfig | null>(null);
  const [tasks, setTasks] = useState<AdminTask[]>([]);
  const [selectedChatId, setSelectedChatId] = useState(1);

  const [activeSection, setActiveSection] = useState<AdminSection>(readInitialSectionFromUrl);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewViewport, setPreviewViewport] = useState<PreviewViewport>('desktop');
  const [previewNonce, setPreviewNonce] = useState(() => Date.now());

  const [jsonInspectorDraft, setJsonInspectorDraft] = useState<string | null>(null);
  const [jsonInspectorDirty, setJsonInspectorDirty] = useState(false);
  const [liveDataDirty, setLiveDataDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [syncNonce, setSyncNonce] = useState(0);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [confirmRefreshOpen, setConfirmRefreshOpen] = useState(false);
  const [invalidJsonPaths, setInvalidJsonPaths] = useState<string[]>([]);
  const [alert, setAlert] = useState<{ type: 'ok' | 'error'; message: string } | null>(null);

  const configDirty = useMemo(
    () => Boolean(draftConfig && syncedConfig && !valuesEqualJson(syncedConfig, draftConfig)),
    [draftConfig, syncedConfig]
  );
  const hasUnsavedChanges =
    configDirty || jsonInspectorDirty || jsonInspectorDraft !== null || liveDataDirty;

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
    try {
      const url = new URL(window.location.href);
      if (activeSection === 'overview') {
        url.searchParams.delete('section');
      } else {
        url.searchParams.set('section', activeSection);
      }
      window.history.replaceState(null, '', url.toString());
    } catch {
      // ignore history errors
    }
  }, [activeSection]);

  useEffect(() => {
    if (!alert || alert.type !== 'ok') return;
    const timer = window.setTimeout(() => {
      setAlert((prev) => (prev === alert ? null : prev));
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [alert]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileNavOpen) {
        setMobileNavOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [mobileNavOpen]);

  useEffect(() => {
    if (!connected || !hasUnsavedChanges) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [connected, hasUnsavedChanges]);

  const handleJsonErrorChange = useCallback((pathStr: string, hasError: boolean) => {
    setInvalidJsonPaths((prev) => {
      const exists = prev.includes(pathStr);
      if (hasError && !exists) return [...prev, pathStr];
      if (!hasError && exists) return prev.filter((p) => p !== pathStr);
      return prev;
    });
  }, []);

  const applySnapshot = async (
    base: string,
    token: string,
    shouldApply?: () => boolean
  ) => {
    const snap = await connectAndSync(base, token);
    if (shouldApply && !shouldApply()) return;
    setHealth(snap.health);
    setSchema(snap.schema);
    const clonedConfig = deepClone(snap.config);
    setSyncedConfig(clonedConfig);
    setDraftConfig(deepClone(clonedConfig));
    setConfigRevision(snap.configRevision);
    setConfigHistory(snap.configHistory);
    setChats(snap.chats);
    setThreadsByChatId(snap.threadsByChatId);
    setProfileConfig(snap.profileConfig);
    setTasks(snap.tasks);
    const preferredId = snap.config?.site?.defaultChatId;
    const hasPreferred =
      typeof preferredId === 'number' && snap.chats.some((c) => c.id === preferredId);
    const hasCurrent = snap.chats.some((c) => c.id === selectedChatId);
    if (!connected) {
      if (hasPreferred) {
        setSelectedChatId(preferredId);
      } else if (snap.chats.length > 0 && !hasCurrent) {
        setSelectedChatId(snap.chats[0].id);
      }
    } else if (snap.chats.length > 0 && !hasCurrent) {
      setSelectedChatId(hasPreferred ? preferredId : snap.chats[0].id);
    }
    setActiveSection((prev) => {
      if (!prev.startsWith('page:')) return prev;
      const pageId = prev.slice(5);
      const validIds = new Set([
        ...(snap.schema?.entryPageIds || []),
        ...(snap.schema?.trgPageIds || []),
      ]);
      return validIds.has(pageId) ? prev : 'overview';
    });
    setConnected(true);
    setJsonInspectorDraft(null);
    setJsonInspectorDirty(false);
    setLiveDataDirty(false);
    setInvalidJsonPaths([]);
    setConfirmRefreshOpen(false);
    setSyncNonce((prev) => prev + 1);
  };

  const handleConnect = async (rawBase: string, token: string) => {
    const normalized = normalizeBaseUrl(rawBase);
    await applySnapshot(normalized, token);
    saveApiBaseUrl(normalized);
    saveAdminSession(normalized, token);
    setApiBaseUrl(normalized);
    setAuthToken(token);
    setAuthGateError(null);
    setRestoringSession(false);
  };

  useEffect(() => {
    const saved = initialSavedSessionRef.current;
    if (!saved) return;
    let isCancelled = false;
    restoreCancelledRef.current = false;

    void (async () => {
      try {
        await applySnapshot(
          saved.apiBaseUrl,
          saved.authToken,
          () => !isCancelled && !restoreCancelledRef.current
        );
        if (isCancelled || restoreCancelledRef.current) return;
        saveApiBaseUrl(saved.apiBaseUrl);
        setApiBaseUrl(saved.apiBaseUrl);
        setAuthToken(saved.authToken);
        setAuthGateError(null);
      } catch (err) {
        if (isCancelled || restoreCancelledRef.current) return;
        if (err instanceof AdminApiError && (err.status === 401 || err.status === 403)) {
          clearAdminSession();
          setAuthToken('');
          setAuthGateError('Saved session expired or unauthorized. Please sign in again.');
        } else {
          setAuthGateError(
            err instanceof Error ? err.message : 'Unable to restore previous admin session.'
          );
        }
        setConnected(false);
      } finally {
        if (!isCancelled) {
          setRestoringSession(false);
        }
      }
    })();

    return () => {
      isCancelled = true;
    };
  }, []);

  const handleCancelRestore = () => {
    restoreCancelledRef.current = true;
    clearAdminSession();
    setRestoringSession(false);
    setConnected(false);
    setAuthToken('');
    setAuthGateError(null);
  };

  const handleDisconnect = () => {
    restoreCancelledRef.current = true;
    clearAdminSession();
    setConnected(false);
    setRestoringSession(false);
    setAuthToken('');
    setSyncedConfig(null);
    setConfigRevision(undefined);
    setJsonInspectorDraft(null);
    setJsonInspectorDirty(false);
    setLiveDataDirty(false);
    setAuthGateError(null);
    setPreviewOpen(false);
    setAlert(null);
    setConfirmResetOpen(false);
    setConfirmRefreshOpen(false);
    setInvalidJsonPaths([]);
  };

  const handleActionError = (err: unknown, fallbackMessage: string) => {
    if (err instanceof AdminApiError && (err.status === 401 || err.status === 403)) {
      restoreCancelledRef.current = true;
      clearAdminSession();
      setConnected(false);
      setRestoringSession(false);
      setAuthToken('');
      setSyncedConfig(null);
      setConfigRevision(undefined);
      setJsonInspectorDraft(null);
      setJsonInspectorDirty(false);
      setLiveDataDirty(false);
      setConfirmResetOpen(false);
      setConfirmRefreshOpen(false);
      setPreviewOpen(false);
      setAuthGateError('Admin session expired or token was rejected. Please sign in again.');
      return;
    }
    setAlert({
      type: 'error',
      message: err instanceof Error ? err.message : fallbackMessage,
    });
  };

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    setAlert(null);
    try {
      await applySnapshot(apiBaseUrl, authToken);
      setPreviewNonce(Date.now());
      setAlert({ type: 'ok', message: 'Synced latest schema, config, and history from database.' });
    } catch (err) {
      handleActionError(err, 'Sync failed');
    } finally {
      setRefreshing(false);
    }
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
  };

  const handleSaveConfigPatch = async (patch: Record<string, unknown>) => {
    if (saving) return;
    if (invalidJsonPaths.length > 0) {
      setAlert({
        type: 'error',
        message: `Fix invalid configuration value(s) in ${invalidJsonPaths.join(', ')} before saving.`,
      });
      return;
    }
    setSaving(true);
    setAlert(null);
    try {
      const cleanPatch = sanitizeConfigPatchForApi(patch);
      const res = await saveConfigPatch(apiBaseUrl, authToken, cleanPatch, configRevision);
      const savedConfig = deepClone(res.config);
      setSyncedConfig(savedConfig);
      setDraftConfig(deepClone(savedConfig));
      if (res.configRevision) {
        setConfigRevision(res.configRevision);
      }
      if (Array.isArray(res.chats)) {
        setChats(res.chats);
      }
      if (res.profileConfig) {
        setProfileConfig(res.profileConfig);
      }
      setJsonInspectorDraft(null);
      setJsonInspectorDirty(false);
      setConfirmRefreshOpen(false);
      setPreviewNonce(Date.now());

      if (!res.unchanged) {
        try {
          const history = await fetchConfigHistory(apiBaseUrl, authToken);
          setConfigHistory(history);
        } catch (histErr) {
          if (histErr instanceof AdminApiError && (histErr.status === 401 || histErr.status === 403)) {
            handleActionError(histErr, 'Session expired');
            return;
          }
          setAlert({
            type: 'error',
            message: `Configuration saved, but failed to refresh history: ${histErr instanceof Error ? histErr.message : 'Request failed'}`,
          });
          return;
        }
      }
      setAlert({
        type: 'ok',
        message: res.unchanged
          ? 'No configuration changes detected (already up to date).'
          : 'Configuration saved to database.',
      });
    } catch (err) {
      handleActionError(err, 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleResetConfig = async () => {
    if (saving) return;
    setSaving(true);
    setAlert(null);
    try {
      const res = await resetConfigToDefaults(apiBaseUrl, authToken, configRevision);
      const resetConfig = deepClone(res.config);
      setSyncedConfig(resetConfig);
      setDraftConfig(deepClone(resetConfig));
      if (res.configRevision) {
        setConfigRevision(res.configRevision);
      }
      if (Array.isArray(res.chats)) {
        setChats(res.chats);
      }
      if (res.profileConfig) {
        setProfileConfig(res.profileConfig);
      }
      setJsonInspectorDraft(null);
      setJsonInspectorDirty(false);
      setInvalidJsonPaths([]);
      setConfirmResetOpen(false);
      setConfirmRefreshOpen(false);
      setPreviewNonce(Date.now());
      try {
        const history = await fetchConfigHistory(apiBaseUrl, authToken);
        setConfigHistory(history);
      } catch (histErr) {
        if (histErr instanceof AdminApiError && (histErr.status === 401 || histErr.status === 403)) {
          handleActionError(histErr, 'Session expired');
          return;
        }
        setAlert({
          type: 'error',
          message: `Configuration reset, but failed to refresh history: ${histErr instanceof Error ? histErr.message : 'Request failed'}`,
        });
        return;
      }
      setAlert({ type: 'ok', message: 'Configuration reset to defaults and persisted.' });
    } catch (err) {
      handleActionError(err, 'Reset failed');
    } finally {
      setSaving(false);
    }
  };

  const handleRollback = async (id: string) => {
    if (saving) return;
    setSaving(true);
    setAlert(null);
    try {
      const res = await rollbackConfigSnapshot(apiBaseUrl, authToken, id, configRevision);
      const rolledConfig = deepClone(res.config);
      setSyncedConfig(rolledConfig);
      setDraftConfig(deepClone(rolledConfig));
      if (res.configRevision) {
        setConfigRevision(res.configRevision);
      }
      if (Array.isArray(res.chats)) {
        setChats(res.chats);
      }
      if (res.profileConfig) {
        setProfileConfig(res.profileConfig);
      }
      if (Array.isArray(res.history)) setConfigHistory(res.history);
      setJsonInspectorDraft(null);
      setJsonInspectorDirty(false);
      setInvalidJsonPaths([]);
      setConfirmRefreshOpen(false);
      setPreviewNonce(Date.now());
      setAlert({ type: 'ok', message: `Configuration rolled back to snapshot ${id}.` });
    } catch (err) {
      handleActionError(err, 'Rollback failed');
    } finally {
      setSaving(false);
    }
  };

  if (!connected) {
    return (
      <AuthGate
        initialBaseUrl={apiBaseUrl}
        initialError={authGateError}
        restoring={restoringSession}
        onCancelRestore={handleCancelRestore}
        onConnect={handleConnect}
      />
    );
  }

  let sectionTitle = 'Overview & DB Health';
  const showConfigActions =
    activeSection === 'global' ||
    activeSection === 'messaging' ||
    activeSection.startsWith('page:');
  const activePageId = activeSection.startsWith('page:') ? activeSection.slice(5) : null;

  if (activeSection === 'global') {
    sectionTitle = 'Global App Config';
  } else if (activeSection === 'messaging') {
    sectionTitle = 'Chat & Profile Defaults';
  } else if (activePageId) {
    const manifest = schema?.manifests?.[activePageId];
    sectionTitle = manifest?.folderName || manifest?.meta?.title || activePageId;
  } else if (activeSection === 'live-data') {
    sectionTitle = 'Live Data';
  } else if (activeSection === 'history') {
    sectionTitle = 'Config History';
  } else if (activeSection === 'json-inspector') {
    sectionTitle = 'JSON Inspector';
  }

  const globalTargetObj: Record<string, unknown> = draftConfig
    ? {
        site: {
          appName:
            typeof draftConfig.site?.appName === 'string'
              ? draftConfig.site.appName
              : '',
        },
        routing: draftConfig.routing || {},
        popup: {
          enabled:
            typeof draftConfig.popup?.enabled === 'boolean'
              ? draftConfig.popup.enabled
              : true,
          continueLabel:
            typeof draftConfig.popup?.continueLabel === 'string'
              ? draftConfig.popup.continueLabel
              : 'Continue',
          cancelLabel:
            typeof draftConfig.popup?.cancelLabel === 'string'
              ? draftConfig.popup.cancelLabel
              : 'Cancel',
          showTargetSelector:
            typeof draftConfig.popup?.showTargetSelector === 'boolean'
              ? draftConfig.popup.showTargetSelector
              : true,
          lockPopup:
            typeof draftConfig.popup?.lockPopup === 'boolean'
              ? draftConfig.popup.lockPopup
              : false,
          closeOnBackdropClick:
            typeof draftConfig.popup?.closeOnBackdropClick === 'boolean'
              ? draftConfig.popup.closeOnBackdropClick
              : false,
          backdropBlur:
            typeof draftConfig.popup?.backdropBlur === 'boolean'
              ? draftConfig.popup.backdropBlur
              : true,
          showCloseIcon:
            typeof draftConfig.popup?.showCloseIcon === 'boolean'
              ? draftConfig.popup.showCloseIcon
              : true,
          showIgnoreButton:
            typeof draftConfig.popup?.showIgnoreButton === 'boolean'
              ? draftConfig.popup.showIgnoreButton
              : true,
          allowEscapeClose:
            typeof draftConfig.popup?.allowEscapeClose === 'boolean'
              ? draftConfig.popup.allowEscapeClose
              : true,
          showOncePerSession:
            typeof draftConfig.popup?.showOncePerSession === 'boolean'
              ? draftConfig.popup.showOncePerSession
              : false,
        },
      }
    : {};

  const messagingTargetObj: Record<string, unknown> = draftConfig
    ? {
        site: {
          defaultChatId:
            typeof draftConfig.site?.defaultChatId === 'number'
              ? draftConfig.site.defaultChatId
              : 4,
        },
        profiles: draftConfig.profiles || {},
      }
    : {};
  const contentWidthClass = previewOpen ? 'w-full' : 'mx-auto w-full max-w-5xl';

  return (
    <div className="flex min-h-screen flex-col bg-[var(--ui-bg)] text-[var(--ui-text)]">
      <TopBar
        health={health}
        dirty={hasUnsavedChanges}
        previewOpen={previewOpen}
        mobileOpen={mobileNavOpen}
        theme={theme}
        onToggleMobileNav={() => setMobileNavOpen((prev) => !prev)}
        onTogglePreview={() => {
          setPreviewOpen((prev) => {
            if (!prev) setPreviewNonce(Date.now());
            return !prev;
          });
        }}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onRefresh={() => {
          if (hasUnsavedChanges) {
            setConfirmRefreshOpen(true);
          } else {
            void handleRefresh();
          }
        }}
        onDisconnect={handleDisconnect}
      />

      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <Sidebar
          schema={schema}
          activeSection={activeSection}
          mobileOpen={mobileNavOpen}
          onSelectSection={(sec) => {
            setActiveSection(sec);
            setInvalidJsonPaths([]);
            setAlert(null);
            setMobileNavOpen(false);
          }}
          onCloseMobile={() => setMobileNavOpen(false)}
        />

        <main className="min-w-0 flex-1 pb-14">
          <div className="sticky top-11 z-20 border-b border-[var(--ui-border)] bg-[var(--ui-bg)]/95 backdrop-blur-xs">
            <div
              className={`${contentWidthClass} flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-6`}
            >
              <div className="flex min-w-0 items-center gap-2">
                <h2 className="min-w-0 truncate text-sm font-medium text-[var(--ui-text)]">
                  {sectionTitle}
                </h2>
                {activePageId && <Badge>{activePageId}</Badge>}
              </div>

              {showConfigActions && (
                <div className="flex shrink-0 items-center gap-1.5">
                  <Button
                    variant="danger"
                    size="xs"
                    disabled={saving}
                    onClick={() => setConfirmResetOpen(true)}
                  >
                    Reset Defaults
                  </Button>
                  <Button
                    variant="primary"
                    size="xs"
                    disabled={saving || invalidJsonPaths.length > 0}
                    title={
                      invalidJsonPaths.length > 0
                        ? `Fix invalid input in: ${invalidJsonPaths.join(', ')}`
                        : undefined
                    }
                    onClick={() => {
                      let activePatch: Record<string, unknown>;
                      if (activeSection.startsWith('page:')) {
                        const pageId = activeSection.slice(5);
                        const pageObj = draftConfig?.pages?.[pageId] || {};
                        activePatch = { pages: { [pageId]: pageObj } };
                      } else if (activeSection === 'messaging') {
                        activePatch = {
                          site: { defaultChatId: draftConfig?.site?.defaultChatId },
                          profiles: draftConfig?.profiles || {},
                        };
                      } else {
                        activePatch = {
                          site: { appName: draftConfig?.site?.appName },
                          routing: draftConfig?.routing || {},
                          popup: {
                            enabled: draftConfig?.popup?.enabled,
                            continueLabel: draftConfig?.popup?.continueLabel,
                            cancelLabel: draftConfig?.popup?.cancelLabel,
                            showTargetSelector:
                              draftConfig?.popup?.showTargetSelector,
                            lockPopup: draftConfig?.popup?.lockPopup,
                            closeOnBackdropClick:
                              draftConfig?.popup?.closeOnBackdropClick,
                            backdropBlur: draftConfig?.popup?.backdropBlur,
                            showCloseIcon: draftConfig?.popup?.showCloseIcon,
                            showIgnoreButton:
                              draftConfig?.popup?.showIgnoreButton,
                            allowEscapeClose:
                              draftConfig?.popup?.allowEscapeClose,
                            showOncePerSession:
                              draftConfig?.popup?.showOncePerSession,
                          },
                        };
                      }
                      const crossSectionDiff = computeConfigDiffPatch(syncedConfig, draftConfig);
                      const combinedPatch = mergeConfigPatches(activePatch, crossSectionDiff);
                      void handleSaveConfigPatch(combinedPatch);
                    }}
                  >
                    {saving ? 'Saving...' : 'Save Changes'}
                  </Button>
                </div>
              )}
            </div>
          </div>

          <div className={`${contentWidthClass} px-4 py-4 sm:px-6`}>
            {confirmRefreshOpen && (
              <div className="mb-3">
                <ConfirmBar
                  message="You have unsaved configuration changes. Refresh from database and discard unsaved edits?"
                  confirmLabel="Discard & Refresh"
                  busy={refreshing}
                  onCancel={() => setConfirmRefreshOpen(false)}
                  onConfirm={() => void handleRefresh()}
                />
              </div>
            )}

            {confirmResetOpen && showConfigActions && (
              <div className="mb-3">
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
                targetObj={globalTargetObj}
                basePath={[]}
                cardTitlePrefix="Core Settings"
                sectionLabels={{
                  site: 'Site Identity',
                  routing: 'Entry & Target Routing',
                  popup: 'Shared Popup & Redirect Runner',
                }}
                schema={schema}
                onUpdatePath={handleUpdatePath}
                onInvalidJson={(msg) => setAlert({ type: 'error', message: msg })}
                onJsonErrorChange={handleJsonErrorChange}
              />
            )}

            {activeSection === 'messaging' && (
              <ConfigSection
                targetObj={messagingTargetObj}
                basePath={[]}
                cardTitlePrefix="Chat & Profile Defaults"
                sectionLabels={{
                  site: 'Default Chat Selection',
                  profiles: 'USA Girls Profile Generator',
                }}
                schema={schema}
                chats={chats}
                onUpdatePath={handleUpdatePath}
                onInvalidJson={(msg) => setAlert({ type: 'error', message: msg })}
                onJsonErrorChange={handleJsonErrorChange}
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
                onJsonErrorChange={handleJsonErrorChange}
              />
            )}

            {activeSection === 'live-data' && (
              <LiveDataSection
                chats={chats}
                threadsByChatId={threadsByChatId}
                profileConfig={profileConfig}
                tasks={tasks}
                selectedChatId={selectedChatId}
                syncNonce={syncNonce}
                randomizeOnReload={Boolean(draftConfig?.profiles?.randomizeOnReload)}
                profileDefaultMode={
                  draftConfig?.profiles?.defaultMode === 'default' ||
                  draftConfig?.profiles?.defaultMode === 'builtin'
                    ? draftConfig.profiles.defaultMode
                    : 'auto'
                }
                onOpenProfileDefaults={() => setActiveSection('messaging')}
                onSelectChatId={setSelectedChatId}
                onDirtyChange={setLiveDataDirty}
                onValidationError={(msg) => setAlert({ type: 'error', message: msg })}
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
                    handleActionError(err, 'Profile update failed');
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
                    handleActionError(err, 'Update failed');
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
                    handleActionError(err, 'Send failed');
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
                    handleActionError(err, 'Delete failed');
                  }
                }}
                onCreateTask={async (payload) => {
                  try {
                    const res = await createAdminTask(apiBaseUrl, authToken, payload);
                    setTasks((prev) => [res.task, ...prev]);
                    setAlert({ type: 'ok', message: `Task #${res.task.id} created.` });
                    return true;
                  } catch (err) {
                    handleActionError(err, 'Create task failed');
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
                    handleActionError(err, 'Update task failed');
                    return false;
                  }
                }}
                onDeleteTask={async (taskId) => {
                  try {
                    const res = await deleteAdminTask(apiBaseUrl, authToken, taskId);
                    setTasks(res.tasks);
                    setAlert({ type: 'ok', message: `Task #${taskId} deleted.` });
                  } catch (err) {
                    handleActionError(err, 'Delete task failed');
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
                syncedConfig={syncedConfig}
                saving={saving}
                controlledRawText={jsonInspectorDraft}
                onRawTextChange={setJsonInspectorDraft}
                onDirtyChange={setJsonInspectorDirty}
                onApplyJson={handleSaveConfigPatch}
                onError={(msg) => setAlert({ type: 'error', message: msg })}
              />
            )}
          </div>
        </main>

        {previewOpen && (
          <LivePreviewPane
            apiBaseUrl={apiBaseUrl}
            viewport={previewViewport}
            previewNonce={previewNonce}
            activeSection={activeSection}
            schema={schema}
            onChangeViewport={setPreviewViewport}
            onReload={() => setPreviewNonce(Date.now())}
          />
        )}
      </div>

      {alert && (
        <Toast
          type={alert.type}
          message={alert.message}
          onDismiss={() => setAlert(null)}
        />
      )}
    </div>
  );
}
