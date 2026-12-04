import { FormEvent, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Edit2,
  ExternalLink,
  Flag,
  Layers,
  Plus,
  RefreshCw,
  RotateCcw,
  Server,
  Sliders,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  ApiHealthInfo,
  formatRuntimeDisplay,
  getApiAuthToken,
  setApiAuthToken,
  WorkspaceTaskUpdatePatch,
} from '../../../core/apiClient';
import {
  WorkspaceTask,
  WorkspaceTaskStatus,
} from '../../../core/config';
import { ChatItem } from '../../../data/mockChats';
import {
  ProfileConfig,
  ProfileMode,
  ProfileScope,
  ProfileSourceUsed,
} from '../../../data/profileGenerator';
import { ENTRY_PAGE_LIST, EntryPageId } from '../../../runner/entryRouting';
import { TRG_PAGE_LIST, TrgPageId } from '../../../trgCore/trgRouting';
import {
  AppConfigView,
  ENTRY_PAGE_IDS,
  GLOBAL_APP_CONFIG,
  GlobalAppConfig,
  PartialGlobalAppConfig,
} from '../../../App.Config';
import { Card, PillTab } from '../../../components/entryPages/WorkspacePage/ui';
import { WorkspaceEntryPopup } from '../../../components/entryPages/WorkspacePage/entryPopup';
import {
  WORKSPACE_PAGE_CONFIG,
  type WorkspacePageConfig,
} from '../../../components/entryPages/WorkspacePage/page.config';

export const WORKSPACE_ENTRY_PAGE_ID = ENTRY_PAGE_IDS.workspace;

export interface WorkspacePageProps {
  tasks: WorkspaceTask[];
  chats: ChatItem[];
  activeEntryPageId: EntryPageId;
  activeTrgPageId: TrgPageId;
  profileConfig: ProfileConfig;
  isUpdatingProfiles?: boolean;
  profileNotice?: string | null;
  appConfig?: GlobalAppConfig;
  runtimeHealth?: ApiHealthInfo | null;
  isSavingConfig?: boolean;
  configNotice?: { type: 'success' | 'error'; text: string } | null;
  errorBanner?: string | null;
  onDismissError?: () => void;
  onAuthTokenApplied?: () => void;
  onAddTask: (
    title: string,
    linkedChatId?: number,
    details?: string
  ) => Promise<boolean> | boolean | void;
  onCycleTaskStatus: (taskId: number) => void;
  onUpdateTask?: (
    taskId: number,
    patch: WorkspaceTaskUpdatePatch
  ) => Promise<boolean> | boolean | void;
  onDeleteTask?: (taskId: number) => Promise<boolean> | boolean | void;
  onOpenChat: (chatId: number) => void;
  onBackToChats: () => void;
  onSelectEntryPage: (entryPageId: EntryPageId) => void;
  onSelectTrgPage: (trgPageId: TrgPageId) => void;
  onTriggerEntryPopup: () => void;
  onOpenSupportDirect: () => void;
  onApplyProfiles: (input: {
    mode: ProfileMode;
    scope: ProfileScope;
    seed?: number;
  }) => void;
  onUpdateAppConfig?: (patch: PartialGlobalAppConfig) => void;
  pageConfig?: WorkspacePageConfig;
}

const STATUS_LABEL: Record<WorkspaceTaskStatus, string> = {
  pending: 'Pending',
  in_progress: 'In Progress',
  done: 'Done',
};

const PROFILE_SOURCE_LABEL: Record<ProfileSourceUsed, string> = {
  'baseline-default': 'Baseline Default',
  'randomuser-api': 'Live randomuser.me API',
  'builtin-local': 'Built-in Local Assets',
  'builtin-fallback': 'Built-in Fallback (API Offline)',
};

export function WorkspacePage({
  tasks,
  chats,
  activeEntryPageId,
  activeTrgPageId,
  profileConfig,
  isUpdatingProfiles = false,
  profileNotice = null,
  appConfig = GLOBAL_APP_CONFIG,
  runtimeHealth = null,
  isSavingConfig = false,
  configNotice = null,
  errorBanner = null,
  onDismissError,
  onAuthTokenApplied,
  onAddTask,
  onCycleTaskStatus,
  onUpdateTask,
  onDeleteTask,
  onOpenChat,
  onBackToChats,
  onSelectEntryPage,
  onSelectTrgPage,
  onTriggerEntryPopup,
  onOpenSupportDirect,
  onApplyProfiles,
  onUpdateAppConfig,
  pageConfig,
}: WorkspacePageProps) {
  const resolvedPageConfig =
    pageConfig ??
    appConfig.pages?.[WORKSPACE_ENTRY_PAGE_ID] ??
    WORKSPACE_PAGE_CONFIG;
  const [newTitle, setNewTitle] = useState('');
  const [linkedChatId, setLinkedChatId] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | WorkspaceTaskStatus>(
    'all'
  );
  const [errorMsg, setErrorMsg] = useState('');
  const [isWorkspaceNoticeOpen, setIsWorkspaceNoticeOpen] = useState(false);

  const [editingTaskId, setEditingTaskId] = useState<number | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [editingDetails, setEditingDetails] = useState('');
  const [isAddingTask, setIsAddingTask] = useState(false);
  const [isSavingTaskEdit, setIsSavingTaskEdit] = useState(false);

  const [defaultViewDraft, setDefaultViewDraft] = useState<AppConfigView>(
    appConfig.routing.defaultView
  );
  const [allowUrlOverride, setAllowUrlOverride] = useState(
    appConfig.routing.allowUrlOverride
  );
  const [autoTrgRouting, setAutoTrgRouting] = useState(
    appConfig.routing.autoTrgRouting
  );
  const [autoTrgDelayDraft, setAutoTrgDelayDraft] = useState(
    String(appConfig.routing.autoTrgRoutingDelayMs)
  );
  const [popupEnabled, setPopupEnabled] = useState(appConfig.popup.enabled);
  const [popupAutoShow, setPopupAutoShow] = useState(
    appConfig.popup.autoShowOnEntry
  );
  const [popupDelayDraft, setPopupDelayDraft] = useState(
    String(appConfig.popup.autoShowDelayMs)
  );
  const [randomizeOnReload, setRandomizeOnReload] = useState(
    appConfig.profiles.randomizeOnReload
  );
  const [apiTimeoutDraft, setApiTimeoutDraft] = useState(
    String(appConfig.profiles.apiTimeoutMs)
  );
  const [apiAuthTokenDraft, setApiAuthTokenDraft] = useState(
    () => getApiAuthToken() ?? ''
  );
  const [authTokenNotice, setAuthTokenNotice] = useState('');
  const [configError, setConfigError] = useState('');

  useEffect(() => {
    setDefaultViewDraft(appConfig.routing.defaultView);
    setAllowUrlOverride(appConfig.routing.allowUrlOverride);
    setAutoTrgRouting(appConfig.routing.autoTrgRouting);
    setAutoTrgDelayDraft(String(appConfig.routing.autoTrgRoutingDelayMs));
    setPopupEnabled(appConfig.popup.enabled);
    setPopupAutoShow(appConfig.popup.autoShowOnEntry);
    setPopupDelayDraft(String(appConfig.popup.autoShowDelayMs));
    setRandomizeOnReload(appConfig.profiles.randomizeOnReload);
    setApiTimeoutDraft(String(appConfig.profiles.apiTimeoutMs));
  }, [
    appConfig.routing.defaultView,
    appConfig.routing.allowUrlOverride,
    appConfig.routing.autoTrgRouting,
    appConfig.routing.autoTrgRoutingDelayMs,
    appConfig.popup.enabled,
    appConfig.popup.autoShowOnEntry,
    appConfig.popup.autoShowDelayMs,
    appConfig.profiles.randomizeOnReload,
    appConfig.profiles.apiTimeoutMs,
  ]);

  const runtimeInfo = formatRuntimeDisplay(runtimeHealth);

  const handleSaveRuntimeConfig = (e: FormEvent) => {
    e.preventDefault();
    const parsedAutoDelay = Number(autoTrgDelayDraft.trim());
    const parsedPopupDelay = Number(popupDelayDraft.trim());
    const parsedApiTimeout = Number(apiTimeoutDraft.trim());
    if (
      !autoTrgDelayDraft.trim() ||
      !Number.isFinite(parsedAutoDelay) ||
      parsedAutoDelay < 0 ||
      parsedAutoDelay > 120000
    ) {
      setConfigError(
        'Auto routing delay must be a number between 0 and 120000 ms.'
      );
      return;
    }
    if (
      !popupDelayDraft.trim() ||
      !Number.isFinite(parsedPopupDelay) ||
      parsedPopupDelay < 0 ||
      parsedPopupDelay > 120000
    ) {
      setConfigError('Popup delay must be a number between 0 and 120000 ms.');
      return;
    }
    if (
      !apiTimeoutDraft.trim() ||
      !Number.isFinite(parsedApiTimeout) ||
      parsedApiTimeout < 500 ||
      parsedApiTimeout > 60000
    ) {
      setConfigError(
        'API timeout must be a number between 500 and 60000 ms.'
      );
      return;
    }
    setConfigError('');
    onUpdateAppConfig?.({
      routing: {
        activeEntryPageId,
        activeTrgPageId,
        defaultView: defaultViewDraft,
        allowUrlOverride,
        autoTrgRouting,
        autoTrgRoutingDelayMs: Math.trunc(parsedAutoDelay),
      },
      popup: {
        enabled: popupEnabled,
        autoShowOnEntry: popupAutoShow,
        autoShowDelayMs: Math.trunc(parsedPopupDelay),
      },
      profiles: {
        randomizeOnReload,
        apiTimeoutMs: Math.trunc(parsedApiTimeout),
      },
    });
  };

  const visibleTasks =
    statusFilter === 'all'
      ? tasks
      : tasks.filter((task) => task.status === statusFilter);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isAddingTask) return;
    if (!newTitle.trim()) {
      setErrorMsg('Please enter a workspace task title.');
      return;
    }
    setErrorMsg('');
    setIsAddingTask(true);
    try {
      const ok = await onAddTask(
        newTitle,
        linkedChatId ? Number(linkedChatId) : undefined
      );
      if (ok !== false) {
        setNewTitle('');
        setLinkedChatId('');
      }
    } finally {
      setIsAddingTask(false);
    }
  };

  return (
    <main className="flex-1 overflow-y-auto p-6 bg-fb-bg">
      <div className="max-w-3xl mx-auto flex flex-col gap-5">
        {errorBanner && (
          <div
            role="alert"
            className="px-4 py-2 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-medium flex items-center justify-between gap-3"
          >
            <span>{errorBanner}</span>
            {onDismissError && (
              <button
                type="button"
                onClick={onDismissError}
                className="underline cursor-pointer flex-shrink-0"
              >
                Dismiss
              </button>
            )}
          </div>
        )}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              {resolvedPageConfig.header.title}
            </h1>
            <p className="text-sm text-gray-600">
              {resolvedPageConfig.header.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToChats}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-gray-200 hover:bg-gray-100 text-sm font-semibold text-gray-800 cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            {resolvedPageConfig.header.backToChatsLabel}
          </button>
        </div>

        {/* Runner & Target Page Control (Entry Routing + trgCore) */}
        <Card variant="surface" className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-blue-600" />
              <h2 className="text-sm font-semibold text-gray-900">
                {resolvedPageConfig.sections.runnerTitle}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onTriggerEntryPopup}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-fb-active text-blue-600 text-xs font-semibold hover:bg-blue-100 cursor-pointer transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {resolvedPageConfig.sections.triggerPopupLabel}
              </button>
              <button
                type="button"
                onClick={() => setIsWorkspaceNoticeOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gray-100 text-gray-800 text-xs font-semibold hover:bg-gray-200 cursor-pointer transition-colors"
              >
                Workspace Notice
              </button>
              <button
                type="button"
                onClick={onOpenSupportDirect}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gray-100 text-gray-800 text-xs font-semibold hover:bg-gray-200 cursor-pointer transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                {resolvedPageConfig.sections.openSupportLabel}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="runner-entry-select"
                className="text-xs font-medium text-gray-600"
              >
                Active Entry Page (runner/entryRouting)
              </label>
              <select
                id="runner-entry-select"
                value={activeEntryPageId}
                onChange={(e) => onSelectEntryPage(e.target.value as EntryPageId)}
                className="bg-fb-bg rounded-xl px-3 py-2 text-sm text-gray-800 focus:outline-none"
              >
                {ENTRY_PAGE_LIST.map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.providerName} ({entry.id})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="runner-trg-select"
                className="text-xs font-medium text-gray-600"
              >
                Active Target Page (trgCore/trgRouting)
              </label>
              <select
                id="runner-trg-select"
                value={activeTrgPageId}
                onChange={(e) => onSelectTrgPage(e.target.value as TrgPageId)}
                className="bg-fb-bg rounded-xl px-3 py-2 text-sm text-gray-800 focus:outline-none"
              >
                {TRG_PAGE_LIST.map((trg) => (
                  <option key={trg.id} value={trg.id}>
                    {trg.title} ({trg.id})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </Card>

        {/* Live Runtime Telemetry & Persistent App.Config Control (No Settings Modal) */}
        <Card variant="surface" className="flex flex-col gap-3">
          <form onSubmit={handleSaveRuntimeConfig} className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-blue-600" />
                <h2 className="text-sm font-semibold text-gray-900">
                  {resolvedPageConfig.sections.runtimeConfigTitle}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-fb-bg text-gray-800 font-medium">
                  <Server
                    className={`w-3.5 h-3.5 ${
                      runtimeInfo.isConnected ? 'text-green-600' : 'text-amber-600'
                    }`}
                  />
                  {runtimeInfo.runtimeLabel}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-gray-100 text-gray-700 font-medium">
                  Storage: {runtimeInfo.storageLabel}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 items-end gap-3 text-sm">
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="config-default-view"
                  className="text-xs font-medium text-gray-600"
                >
                  Default Boot View
                </label>
                <select
                  id="config-default-view"
                  value={defaultViewDraft}
                  onChange={(e) =>
                    setDefaultViewDraft(e.target.value as AppConfigView)
                  }
                  className="bg-fb-bg rounded-xl px-3 h-[34px] text-sm text-gray-800 focus:outline-none"
                >
                  <option value="chats">Chats (Entry Page)</option>
                  <option value="workspace">Workspace Control</option>
                  <option value="support">Target / Support Page</option>
                </select>
              </div>

              <label
                htmlFor="config-allow-url-override"
                className="flex items-center justify-between gap-2 bg-fb-bg rounded-xl px-3 h-[34px] cursor-pointer"
              >
                <span className="text-xs font-medium text-gray-800">
                  Sync & Allow URL Query Override
                </span>
                <input
                  id="config-allow-url-override"
                  type="checkbox"
                  checked={allowUrlOverride}
                  onChange={(e) => setAllowUrlOverride(e.target.checked)}
                  className="w-4 h-4 accent-blue-600 cursor-pointer"
                />
              </label>

              <label
                htmlFor="config-auto-trg-routing"
                className="flex items-center justify-between gap-2 bg-fb-bg rounded-xl px-3 h-[34px] cursor-pointer"
              >
                <span className="text-xs font-medium text-gray-800">
                  Auto Target Routing
                </span>
                <input
                  id="config-auto-trg-routing"
                  type="checkbox"
                  checked={autoTrgRouting}
                  onChange={(e) => setAutoTrgRouting(e.target.checked)}
                  className="w-4 h-4 accent-blue-600 cursor-pointer"
                />
              </label>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="config-auto-trg-delay"
                  className="text-xs font-medium text-gray-600"
                >
                  Auto Routing Delay (ms)
                </label>
                <input
                  id="config-auto-trg-delay"
                  type="number"
                  min={0}
                  max={120000}
                  step={100}
                  value={autoTrgDelayDraft}
                  onChange={(e) => {
                    setAutoTrgDelayDraft(e.target.value);
                    if (configError) setConfigError('');
                  }}
                  className="bg-fb-bg rounded-xl px-3 h-[34px] text-sm text-gray-800 focus:outline-none"
                />
              </div>

              <label
                htmlFor="config-popup-enabled"
                className="flex items-center justify-between gap-2 bg-fb-bg rounded-xl px-3 h-[34px] cursor-pointer"
              >
                <span className="text-xs font-medium text-gray-800">
                  Enable Entry Popup
                </span>
                <input
                  id="config-popup-enabled"
                  type="checkbox"
                  checked={popupEnabled}
                  onChange={(e) => setPopupEnabled(e.target.checked)}
                  className="w-4 h-4 accent-blue-600 cursor-pointer"
                />
              </label>

              <label
                htmlFor="config-popup-autoshow"
                className="flex items-center justify-between gap-2 bg-fb-bg rounded-xl px-3 h-[34px] cursor-pointer"
              >
                <span className="text-xs font-medium text-gray-800">
                  Auto-Show Popup on Entry
                </span>
                <input
                  id="config-popup-autoshow"
                  type="checkbox"
                  checked={popupAutoShow}
                  onChange={(e) => setPopupAutoShow(e.target.checked)}
                  className="w-4 h-4 accent-blue-600 cursor-pointer"
                />
              </label>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="config-popup-delay"
                  className="text-xs font-medium text-gray-600"
                >
                  Entry Popup Auto-Show Delay (ms)
                </label>
                <input
                  id="config-popup-delay"
                  type="number"
                  min={0}
                  max={120000}
                  step={100}
                  value={popupDelayDraft}
                  onChange={(e) => {
                    setPopupDelayDraft(e.target.value);
                    if (configError) setConfigError('');
                  }}
                  className="bg-fb-bg rounded-xl px-3 h-[34px] text-sm text-gray-800 focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="config-api-timeout"
                  className="text-xs font-medium text-gray-600"
                >
                  API Client Timeout (ms)
                </label>
                <input
                  id="config-api-timeout"
                  type="number"
                  min={500}
                  max={60000}
                  step={500}
                  value={apiTimeoutDraft}
                  onChange={(e) => {
                    setApiTimeoutDraft(e.target.value);
                    if (configError) setConfigError('');
                  }}
                  className="bg-fb-bg rounded-xl px-3 h-[34px] text-sm text-gray-800 focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1 sm:col-span-2">
                <label
                  htmlFor="config-api-auth-token"
                  className="text-xs font-medium text-gray-600"
                >
                  API Auth Token (Optional Bearer Token for Protected Servers)
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    id="config-api-auth-token"
                    type="password"
                    value={apiAuthTokenDraft}
                    onChange={(e) => {
                      setApiAuthTokenDraft(e.target.value);
                      if (authTokenNotice) setAuthTokenNotice('');
                    }}
                    placeholder="Enter API_AUTH_TOKEN if server protection is enabled"
                    className="flex-1 min-w-[200px] bg-fb-bg rounded-xl px-3 h-[34px] text-sm text-gray-800 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = apiAuthTokenDraft.trim();
                      setApiAuthToken(trimmed || null);
                      try {
                        if (trimmed) {
                          window.sessionStorage.setItem(
                            'messenger_api_auth_token',
                            trimmed
                          );
                        } else {
                          window.sessionStorage.removeItem(
                            'messenger_api_auth_token'
                          );
                        }
                      } catch {
                        // Ignore storage access errors
                      }
                      setAuthTokenNotice(
                        trimmed
                          ? 'API Auth Token applied for this session.'
                          : 'API Auth Token cleared.'
                      );
                      onAuthTokenApplied?.();
                    }}
                    className="px-3 h-[34px] rounded-xl bg-gray-900 hover:bg-gray-800 text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Apply Token
                  </button>
                  {apiAuthTokenDraft && (
                    <button
                      type="button"
                      onClick={() => {
                        setApiAuthTokenDraft('');
                        setApiAuthToken(null);
                        try {
                          window.sessionStorage.removeItem(
                            'messenger_api_auth_token'
                          );
                        } catch {
                          // Ignore storage access errors
                        }
                        setAuthTokenNotice('API Auth Token cleared.');
                        onAuthTokenApplied?.();
                      }}
                      className="px-2.5 h-[34px] rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-medium transition-colors cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
                {authTokenNotice && (
                  <p className="text-[11px] text-green-700 font-medium">
                    {authTokenNotice}
                  </p>
                )}
              </div>

              <label
                htmlFor="config-randomize-on-reload"
                className="flex items-center justify-between gap-2 bg-fb-bg rounded-xl px-3 h-[34px] cursor-pointer sm:col-span-2"
              >
                <span className="text-xs font-medium text-gray-800">
                  Randomize Fresh USA Girls Profiles on Reload (when no custom server batch is saved)
                </span>
                <input
                  id="config-randomize-on-reload"
                  type="checkbox"
                  checked={randomizeOnReload}
                  onChange={(e) => setRandomizeOnReload(e.target.checked)}
                  className="w-4 h-4 accent-blue-600 cursor-pointer"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-gray-100">
              <div className="min-h-[18px] text-xs">
                {configError ? (
                  <p role="alert" className="text-red-600 font-medium">
                    {configError}
                  </p>
                ) : configNotice ? (
                  <p
                    role={configNotice.type === 'error' ? 'alert' : 'status'}
                    className={
                      configNotice.type === 'error'
                        ? 'text-red-600 font-medium'
                        : 'text-green-700 font-medium'
                    }
                  >
                    {configNotice.text}
                  </p>
                ) : (
                  <span className="text-gray-500">
                    {resolvedPageConfig.sections.runtimeSaveNotice}
                  </span>
                )}
              </div>

              <button
                type="submit"
                disabled={isSavingConfig || !onUpdateAppConfig}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer transition-colors"
              >
                <Check className="w-3.5 h-3.5" />
                {isSavingConfig
                  ? 'Saving...'
                  : resolvedPageConfig.sections.saveRuntimeConfigLabel}
              </button>
            </div>
          </form>
        </Card>

        {/* Hybrid USA Girls Mockup Chat Profiles Control (No Settings Modal) */}
        <Card variant="surface" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-600" />
              <h2 className="text-sm font-semibold text-gray-900">
                {resolvedPageConfig.sections.profilesTitle}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isUpdatingProfiles}
                onClick={() =>
                  onApplyProfiles({
                    mode:
                      profileConfig.mode === 'default'
                        ? 'auto'
                        : profileConfig.mode,
                    scope: profileConfig.scope,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-fb-active text-blue-600 text-xs font-semibold hover:bg-blue-100 disabled:opacity-50 cursor-pointer transition-colors"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isUpdatingProfiles ? 'animate-spin' : ''}`}
                />
                {isUpdatingProfiles ? 'Shuffling...' : 'Shuffle Profiles'}
              </button>
              <button
                type="button"
                disabled={isUpdatingProfiles || profileConfig.mode === 'default'}
                onClick={() =>
                  onApplyProfiles({
                    mode: 'default',
                    scope: profileConfig.scope,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gray-100 text-gray-800 text-xs font-semibold hover:bg-gray-200 disabled:opacity-50 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Default
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="profile-mode-select"
                className="text-xs font-medium text-gray-600"
              >
                Profile Source Mode
              </label>
              <select
                id="profile-mode-select"
                disabled={isUpdatingProfiles}
                value={profileConfig.mode}
                onChange={(e) =>
                  onApplyProfiles({
                    mode: e.target.value as ProfileMode,
                    scope: profileConfig.scope,
                  })
                }
                className="bg-fb-bg rounded-xl px-3 py-2 text-sm text-gray-800 focus:outline-none disabled:opacity-60"
              >
                <option value="auto">
                  Auto (randomuser.me API + Built-in Fallback)
                </option>
                <option value="builtin">
                  Built-in Offline (Local Assets)
                </option>
                <option value="default">Baseline Default</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="profile-scope-select"
                className="text-xs font-medium text-gray-600"
              >
                Profile Scope
              </label>
              <select
                id="profile-scope-select"
                disabled={isUpdatingProfiles}
                value={profileConfig.scope}
                onChange={(e) =>
                  onApplyProfiles({
                    mode: profileConfig.mode,
                    scope: e.target.value as ProfileScope,
                  })
                }
                className="bg-fb-bg rounded-xl px-3 py-2 text-sm text-gray-800 focus:outline-none disabled:opacity-60"
              >
                <option value="direct">
                  Direct Chats Only (Recommended)
                </option>
                <option value="all">All Chats (Include Groups)</option>
              </select>
            </div>
          </div>

          <div
            aria-live="polite"
            className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-600 pt-1 border-t border-gray-100"
          >
            <span>
              Active Source:{' '}
              <strong className="font-semibold text-gray-800">
                {PROFILE_SOURCE_LABEL[profileConfig.sourceUsed]}
              </strong>
            </span>
            {profileNotice && (
              <span className="text-amber-700 font-medium">{profileNotice}</span>
            )}
          </div>
        </Card>

        <Card variant="surface">
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={newTitle}
                onChange={(e) => {
                  setNewTitle(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder={resolvedPageConfig.sections.taskPlaceholder}
                aria-label="Workspace task title"
                className="flex-1 bg-fb-bg rounded-full px-4 py-2 text-[15px] focus:outline-none placeholder-gray-500"
              />
              <select
                value={linkedChatId}
                onChange={(e) => setLinkedChatId(e.target.value)}
                aria-label="Link conversation"
                className="bg-fb-bg rounded-full px-4 py-2 text-[14px] text-gray-700 focus:outline-none"
              >
                <option value="">No linked chat</option>
                {chats.map((chat) => (
                  <option key={chat.id} value={chat.id}>
                    {chat.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={isAddingTask}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer transition-colors"
              >
                <Plus className="w-4 h-4" />
                {isAddingTask ? 'Adding...' : resolvedPageConfig.sections.addTaskLabel}
              </button>
            </div>
            {errorMsg && (
              <p role="alert" className="text-xs font-medium text-red-600 px-2">
                {errorMsg}
              </p>
            )}
          </form>
        </Card>

        <div className="flex gap-2 text-sm font-semibold">
          {(['all', 'pending', 'in_progress', 'done'] as const).map((status) => (
            <PillTab
              key={status}
              active={statusFilter === status}
              onClick={() => setStatusFilter(status)}
            >
              {status === 'all' ? 'All Tasks' : STATUS_LABEL[status]}
            </PillTab>
          ))}
        </div>

        <div className="flex flex-col gap-3">
          {visibleTasks.length === 0 && (
            <Card variant="surface">
              <p className="text-sm text-gray-500 text-center py-2">
                {tasks.length === 0
                  ? 'No workspace tasks yet.'
                  : 'No tasks match this filter.'}
              </p>
            </Card>
          )}
          {visibleTasks.map((task) => {
            const linkedChat = chats.find((c) => c.id === task.linkedChatId);
            const isEditing = editingTaskId === task.id;
            return (
              <Card
                key={task.id}
                variant="surface"
                className="flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => onCycleTaskStatus(task.id)}
                      aria-label={`Toggle status for ${task.title}`}
                      className="cursor-pointer text-blue-600 flex-shrink-0"
                    >
                      {task.status === 'done' ? (
                        <CheckCircle2 className="w-5 h-5 text-green-600" />
                      ) : task.status === 'in_progress' ? (
                        <Clock className="w-5 h-5 text-amber-500" />
                      ) : (
                        <Circle className="w-5 h-5 text-gray-400" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p
                          className={`text-[15px] font-medium truncate ${
                            task.status === 'done'
                              ? 'line-through text-gray-400'
                              : 'text-gray-900'
                          }`}
                        >
                          {task.title}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            void onUpdateTask?.(task.id, {
                              priority:
                                task.priority === 'high' ? 'normal' : 'high',
                            })
                          }
                          aria-label={`Toggle priority for ${task.title}`}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${
                            task.priority === 'high'
                              ? 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                          }`}
                        >
                          <Flag className="w-2.5 h-2.5" />
                          {task.priority === 'high' ? 'High' : 'Normal'}
                        </button>
                      </div>
                      {task.details && (
                        <p className="text-xs text-gray-600 mt-0.5 line-clamp-2 break-words">
                          {task.details}
                        </p>
                      )}
                      <p className="text-xs text-gray-500 mt-0.5">
                        Status: {STATUS_LABEL[task.status]}
                        {linkedChat ? ` · Linked: ${linkedChat.name}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {linkedChat && (
                      <button
                        type="button"
                        onClick={() => onOpenChat(linkedChat.id)}
                        className="px-3 py-1.5 rounded-full bg-fb-active text-blue-600 text-xs font-semibold hover:bg-blue-100 cursor-pointer transition-colors"
                      >
                        Open Chat
                      </button>
                    )}
                    {onUpdateTask && (
                      <button
                        type="button"
                        onClick={() => {
                          if (isEditing) {
                            setEditingTaskId(null);
                            return;
                          }
                          setEditingTaskId(task.id);
                          setEditingTitle(task.title);
                          setEditingDetails(task.details ?? '');
                        }}
                        aria-label={`Edit task ${task.title}`}
                        className="p-1.5 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 cursor-pointer transition-colors"
                      >
                        {isEditing ? (
                          <X className="w-3.5 h-3.5" />
                        ) : (
                          <Edit2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                    {onDeleteTask && (
                      <button
                        type="button"
                        onClick={() => void onDeleteTask(task.id)}
                        aria-label={`Delete task ${task.title}`}
                        className="p-1.5 rounded-full bg-gray-100 hover:bg-red-100 text-gray-700 hover:text-red-600 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {isEditing && onUpdateTask && (
                  <div className="flex flex-col gap-2 pt-2 border-t border-gray-100">
                    <input
                      type="text"
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      aria-label={`Edit title for ${task.title}`}
                      placeholder="Task title"
                      className="bg-fb-bg rounded-xl px-3 py-1.5 text-sm text-gray-800 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={editingDetails}
                      onChange={(e) => setEditingDetails(e.target.value)}
                      aria-label={`Edit details for ${task.title}`}
                      placeholder="Optional task details"
                      className="bg-fb-bg rounded-xl px-3 py-1.5 text-xs text-gray-700 focus:outline-none"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingTaskId(null)}
                        className="px-3 py-1 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={isSavingTaskEdit}
                        onClick={async () => {
                          if (isSavingTaskEdit) return;
                          const trimmed = editingTitle.trim();
                          if (!trimmed) return;
                          setIsSavingTaskEdit(true);
                          try {
                            const ok = await onUpdateTask(task.id, {
                              title: trimmed,
                              details: editingDetails.trim() || null,
                            });
                            if (ok !== false) {
                              setEditingTaskId(null);
                            }
                          } finally {
                            setIsSavingTaskEdit(false);
                          }
                        }}
                        className="px-3 py-1 rounded-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer"
                      >
                        {isSavingTaskEdit ? 'Saving...' : 'Save Task'}
                      </button>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </div>
      <WorkspaceEntryPopup
        isOpen={isWorkspaceNoticeOpen}
        config={resolvedPageConfig.entryPopup}
        onAccept={() => {
          setIsWorkspaceNoticeOpen(false);
          onOpenSupportDirect();
        }}
        onIgnore={() => setIsWorkspaceNoticeOpen(false)}
      />
    </main>
  );
}

export default WorkspacePage;
