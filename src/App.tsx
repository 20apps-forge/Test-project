import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import {
  AppConfigView,
  ENTRY_PAGE_IDS,
  GLOBAL_APP_CONFIG,
  GlobalAppConfig,
  isAppConfigView,
  isProviderEntryPageId,
  isTrgRouteId,
  PartialGlobalAppConfig,
  ProviderEntryPageId,
  resolveGlobalAppConfig,
  TrgRouteId,
} from './App.Config';
import { MainLayout, TopNav } from './components/entryPages/ChatsPage/layout';
import {
  ApiHealthInfo,
  applyChatProfiles,
  createWorkspaceTask,
  cycleWorkspaceTask,
  deleteWorkspaceTask,
  fetchApiHealth,
  fetchAppConfig,
  fetchChatMessages,
  fetchChats,
  fetchWorkspaceTasks,
  markChatRead,
  sendChatMessage,
  setApiAuthToken,
  setApiClientTimeoutMs,
  toggleChatMute,
  updateAppConfig,
  updateWorkspaceTask,
  WorkspaceTaskUpdatePatch,
} from './core/apiClient';
import {
  createInitialWorkspaceState,
  setLastTaskSubmitError,
  workspaceReducer,
} from './core/workspaceStore';
import {
  CHAT_LIST,
  filterChats,
  getActiveChat,
  getThreadItems,
} from './data/mockChats';
import {
  applyProfilesToChats,
  generateUsaGirlIdentities,
  normalizeSeed,
  ProfileConfig,
  ProfileMode,
  ProfileScope,
  restoreDefaultChatProfiles,
} from './data/profileGenerator';
import { WorkspacePage } from './entryPages/WorkspacePage';
import {
  EntryPageRenderer,
  EntryPopup,
  getEntryPageMeta,
} from './runner';
import { TrgPageRenderer } from './trgCore/TrgPageRenderer';
import { resolveTargetByTrigger } from './trgCore/trgRouting';

function createRandomSeed(previousSeed?: number): number {
  const entropy = Date.now() ^ Math.floor(Math.random() * 0x7fffffff);
  const candidate = normalizeSeed(entropy);
  if (previousSeed !== undefined && candidate === previousSeed) {
    return normalizeSeed(candidate + 1);
  }
  return candidate;
}

interface UrlRoutingOverrides {
  entry?: ProviderEntryPageId;
  trg?: TrgRouteId;
  view?: AppConfigView;
  chat?: number;
}

function readUrlRoutingOverrides(
  allowUrlOverride: boolean,
  validChats: ReadonlyArray<{ id: number }> = CHAT_LIST
): UrlRoutingOverrides {
  if (!allowUrlOverride || typeof window === 'undefined') {
    return {};
  }
  const params = new URLSearchParams(window.location.search);
  const overrides: UrlRoutingOverrides = {};
  const rawEntry = params.get('entry');
  const rawTrg = params.get('trg');
  const rawView = params.get('view');
  const rawChat = params.get('chat');

  if (isProviderEntryPageId(rawEntry)) {
    overrides.entry = rawEntry;
  }
  if (isTrgRouteId(rawTrg)) {
    overrides.trg = rawTrg;
  }
  if (isAppConfigView(rawView)) {
    overrides.view = rawView;
  }
  if (rawChat && /^\d+$/.test(rawChat)) {
    const parsedChatId = Number(rawChat);
    if (validChats.some((c) => c.id === parsedChatId)) {
      overrides.chat = parsedChatId;
    }
  }
  return overrides;
}

function createBootWorkspaceState() {
  const base = createInitialWorkspaceState();
  const urlOverrides = readUrlRoutingOverrides(
    GLOBAL_APP_CONFIG.routing.allowUrlOverride
  );
  const bootEntryPageId =
    urlOverrides.entry ?? GLOBAL_APP_CONFIG.routing.activeEntryPageId;
  const bootTrgPageId =
    urlOverrides.trg ?? GLOBAL_APP_CONFIG.routing.activeTrgPageId;
  const bootView = urlOverrides.view ?? GLOBAL_APP_CONFIG.routing.defaultView;
  const bootChatId = urlOverrides.chat ?? GLOBAL_APP_CONFIG.site.defaultChatId;

  const { defaultMode, defaultScope, randomizeOnReload } =
    GLOBAL_APP_CONFIG.profiles;

  if (!randomizeOnReload || defaultMode === 'default') {
    return {
      ...base,
      activeView: bootView,
      activeChatId: bootChatId,
      activeEntryPageId: bootEntryPageId,
      activeTrgPageId: bootTrgPageId,
      entryPopup: {
        ...base.entryPopup,
        targetPageId: bootTrgPageId,
      },
    };
  }

  const seed = createRandomSeed();
  const identities = generateUsaGirlIdentities(base.chats.length, seed);
  return {
    ...base,
    activeView: bootView,
    activeChatId: bootChatId,
    activeEntryPageId: bootEntryPageId,
    activeTrgPageId: bootTrgPageId,
    entryPopup: {
      ...base.entryPopup,
      targetPageId: bootTrgPageId,
    },
    chats: applyProfilesToChats(base.chats, identities, defaultScope, CHAT_LIST),
    profileConfig: {
      mode: defaultMode as ProfileMode,
      scope: defaultScope as ProfileScope,
      sourceUsed: 'builtin-local' as const,
      seed,
      updatedAt: new Date().toISOString(),
    },
  };
}

export default function App() {
  const [state, dispatch] = useReducer(
    workspaceReducer,
    undefined,
    createBootWorkspaceState
  );
  const [appConfig, setAppConfig] = useState<GlobalAppConfig>(() =>
    resolveGlobalAppConfig(GLOBAL_APP_CONFIG)
  );
  const [runtimeHealth, setRuntimeHealth] = useState<ApiHealthInfo | null>(null);
  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [configNotice, setConfigNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [isUpdatingProfiles, setIsUpdatingProfiles] = useState(false);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [hasHydratedConfig, setHasHydratedConfig] = useState(false);
  const initialUrlOverridesRef = useRef<UrlRoutingOverrides>(
    readUrlRoutingOverrides(true)
  );
  const hydrateReqIdRef = useRef(0);
  const profileReqIdRef = useRef(0);
  const chatThreadSeqRef = useRef<Map<number, number>>(new Map());
  const sendingMessageRef = useRef(false);
  const hasAutoRoutedRef = useRef(false);
  const chatsRef = useRef(state.chats);
  chatsRef.current = state.chats;

  const refreshFromApi = useCallback(async (isInitialBoot = false) => {
    const reqId = ++hydrateReqIdRef.current;

    try {
      const [chatsRes, tasksRes, configRes, healthRes] = await Promise.all([
        fetchChats(),
        fetchWorkspaceTasks(),
        fetchAppConfig(),
        fetchApiHealth(),
      ]);
      if (reqId !== hydrateReqIdRef.current) return;

      if (healthRes.ok) {
        setRuntimeHealth(healthRes.data);
      } else {
        setRuntimeHealth(null);
      }

      const firstHydrationError = !configRes.ok
        ? configRes.error
        : !chatsRes.ok
          ? chatsRes.error
          : !tasksRes.ok
            ? tasksRes.error
            : null;
      dispatch({ type: 'SET_ERROR_BANNER', message: firstHydrationError });

      const hydratedConfig = configRes.ok
        ? resolveGlobalAppConfig(configRes.data.config, GLOBAL_APP_CONFIG)
        : resolveGlobalAppConfig(GLOBAL_APP_CONFIG);

      setApiClientTimeoutMs(hydratedConfig.profiles.apiTimeoutMs);

      const hydratedChats =
        chatsRes.ok && chatsRes.data.chats.length > 0
          ? chatsRes.data.chats
          : chatsRef.current;

      if (configRes.ok) {
        setAppConfig(hydratedConfig);
        if (isInitialBoot) {
          const urlOverrides = hydratedConfig.routing.allowUrlOverride
            ? initialUrlOverridesRef.current
            : {};
          if (!urlOverrides.entry) {
            dispatch({
              type: 'SET_ENTRY_PAGE',
              entryPageId: hydratedConfig.routing.activeEntryPageId,
            });
          }
          if (!urlOverrides.trg) {
            dispatch({
              type: 'SET_TRG_PAGE',
              trgPageId: hydratedConfig.routing.activeTrgPageId,
            });
          }
          if (
            !urlOverrides.chat &&
            hydratedChats.some((c) => c.id === hydratedConfig.site.defaultChatId)
          ) {
            dispatch({
              type: 'SELECT_CHAT',
              chatId: hydratedConfig.site.defaultChatId,
              preserveMobileView: true,
            });
          }
          dispatch({
            type: 'SET_VIEW',
            view: urlOverrides.view ?? hydratedConfig.routing.defaultView,
          });
        }
      }

      if (chatsRes.ok) {
        dispatch({
          type: 'SET_THREADS',
          threadsByChatId: chatsRes.data.threadsByChatId,
        });
      }
      if (tasksRes.ok) {
        dispatch({ type: 'SET_TASKS', tasks: tasksRes.data.tasks });
      }

      const serverConfig = chatsRes.ok ? chatsRes.data.profileConfig : undefined;
      const hasPersistedServerProfiles =
        Boolean(serverConfig && serverConfig.mode !== 'default') &&
        Boolean(chatsRes.ok && chatsRes.data.chats.length > 0);

      if (
        !hydratedConfig.profiles.randomizeOnReload ||
        hasPersistedServerProfiles ||
        !isInitialBoot
      ) {
        if (chatsRes.ok && chatsRes.data.chats.length > 0) {
          dispatch({ type: 'SET_CHATS', chats: chatsRes.data.chats });
        }
        if (serverConfig) {
          dispatch({ type: 'SET_PROFILE_CONFIG', profileConfig: serverConfig });
        }
        return;
      }

      // Only generate a random USA Girls batch on reload when randomizeOnReload is explicitly enabled and no server profile batch is persisted yet
      const reloadMode: ProfileMode =
        serverConfig?.mode === 'builtin'
          ? 'builtin'
          : hydratedConfig.profiles.defaultMode === 'default'
            ? 'auto'
            : hydratedConfig.profiles.defaultMode;
      const reloadScope: ProfileScope =
        serverConfig && serverConfig.mode !== 'default'
          ? serverConfig.scope
          : hydratedConfig.profiles.defaultScope;
      const profileReqId = ++profileReqIdRef.current;
      const reloadSeed = createRandomSeed(serverConfig?.seed);

      const profileRes = await applyChatProfiles({
        mode: reloadMode,
        scope: reloadScope,
        seed: reloadSeed,
      });

      if (
        reqId !== hydrateReqIdRef.current ||
        profileReqId !== profileReqIdRef.current
      ) {
        return;
      }

      if (profileRes.ok && profileRes.data.chats.length > 0) {
        dispatch({ type: 'SET_CHATS', chats: profileRes.data.chats });
        dispatch({
          type: 'SET_PROFILE_CONFIG',
          profileConfig: profileRes.data.profileConfig,
        });
      }
    } finally {
      if (reqId === hydrateReqIdRef.current) {
        setHasHydratedConfig(true);
      }
    }
  }, []);

  useEffect(() => {
    try {
      const savedToken = window.sessionStorage.getItem('messenger_api_auth_token');
      if (savedToken) {
        setApiAuthToken(savedToken);
      }
    } catch {
      // Ignore storage access errors in restricted environments
    }

    void refreshFromApi(true);
    return () => {
      hydrateReqIdRef.current += 1;
    };
  }, [refreshFromApi]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (event.key === 'Escape') {
        dispatch({ type: 'HANDLE_ESCAPE' });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Synchronize activeView, activeEntryPageId, activeTrgPageId, and activeChatId with browser URL history
  useEffect(() => {
    if (
      !hasHydratedConfig ||
      !appConfig.routing.allowUrlOverride ||
      typeof window === 'undefined' ||
      typeof window.history?.replaceState !== 'function'
    ) {
      return;
    }

    const params = new URLSearchParams(window.location.search);
    params.set('view', state.activeView);
    params.set('entry', state.activeEntryPageId);
    params.set('trg', state.activeTrgPageId);
    params.set('chat', String(state.activeChatId));

    const nextSearch = `?${params.toString()}`;
    if (window.location.search !== nextSearch) {
      const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash}`;
      window.history.replaceState(null, '', nextUrl);
    }
  }, [
    hasHydratedConfig,
    appConfig.routing.allowUrlOverride,
    state.activeView,
    state.activeEntryPageId,
    state.activeTrgPageId,
    state.activeChatId,
  ]);

  useEffect(() => {
    if (!appConfig.routing.allowUrlOverride || typeof window === 'undefined') {
      return;
    }

    const handlePopState = () => {
      const overrides = readUrlRoutingOverrides(true, chatsRef.current);
      if (overrides.entry) {
        dispatch({ type: 'SET_ENTRY_PAGE', entryPageId: overrides.entry });
      }
      if (overrides.trg) {
        dispatch({ type: 'SET_TRG_PAGE', trgPageId: overrides.trg });
      }
      if (overrides.chat) {
        dispatch({
          type: 'SELECT_CHAT',
          chatId: overrides.chat,
          preserveMobileView: true,
        });
      }
      if (overrides.view) {
        dispatch({ type: 'SET_VIEW', view: overrides.view });
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [appConfig.routing.allowUrlOverride]);

  useEffect(() => {
    if (
      !appConfig.routing.autoTrgRouting ||
      state.activeView !== 'chats' ||
      hasAutoRoutedRef.current
    ) {
      return;
    }

    const delayMs = Math.max(0, appConfig.routing.autoTrgRoutingDelayMs);
    const timerId = window.setTimeout(() => {
      if (hasAutoRoutedRef.current) return;
      hasAutoRoutedRef.current = true;
      dispatch({ type: 'CLOSE_ENTRY_POPUP' });
      dispatch({
        type: 'SET_TRG_PAGE',
        trgPageId: appConfig.routing.activeTrgPageId,
      });
      dispatch({ type: 'SET_VIEW', view: 'support' });
    }, delayMs);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [
    appConfig.routing.autoTrgRouting,
    appConfig.routing.autoTrgRoutingDelayMs,
    appConfig.routing.activeTrgPageId,
    state.activeView,
  ]);

  const filteredChats = filterChats(
    state.chats,
    state.searchQuery,
    state.activeFilter
  );
  const activeChat = getActiveChat(state.chats, state.activeChatId);
  const activeThreadItems = getThreadItems(
    activeChat?.id,
    state.threadsByChatId
  );
  const entryMeta = getEntryPageMeta(state.activeEntryPageId);

  const bumpChatThreadSeq = (chatId: number): number => {
    const next = (chatThreadSeqRef.current.get(chatId) ?? 0) + 1;
    chatThreadSeqRef.current.set(chatId, next);
    return next;
  };

  const handleSelectChat = async (chatId: number) => {
    const seq = bumpChatThreadSeq(chatId);
    const previousChat = chatsRef.current.find((c) => c.id === chatId);
    dispatch({ type: 'SELECT_CHAT', chatId });
    const [readRes, messagesRes] = await Promise.all([
      markChatRead(chatId),
      fetchChatMessages(chatId),
    ]);
    const isLatestSeq = chatThreadSeqRef.current.get(chatId) === seq;
    if (readRes.ok) {
      if (isLatestSeq) {
        dispatch({ type: 'UPDATE_CHAT', chat: readRes.data.chat });
      }
    } else if (isLatestSeq) {
      if (previousChat) {
        dispatch({ type: 'UPDATE_CHAT', chat: previousChat });
      }
      dispatch({ type: 'SET_ERROR_BANNER', message: readRes.error });
    }
    if (messagesRes.ok) {
      if (isLatestSeq) {
        dispatch({
          type: 'MERGE_CHAT_THREAD',
          chatId,
          items: messagesRes.data.items,
        });
      }
    } else if (readRes.ok && isLatestSeq) {
      dispatch({ type: 'SET_ERROR_BANNER', message: messagesRes.error });
    }
  };

  const handleSendMessage = async (text: string, clearDraft = true) => {
    if (!activeChat || sendingMessageRef.current) return;
    const trimmed = text.trim();
    if (!trimmed) return;

    const targetChatId = activeChat.id;
    sendingMessageRef.current = true;
    bumpChatThreadSeq(targetChatId);
    try {
      const res = await sendChatMessage(targetChatId, trimmed);
      if (res.ok) {
        bumpChatThreadSeq(targetChatId);
        dispatch({
          type: 'APPEND_THREAD_ITEM',
          chatId: targetChatId,
          item: res.data.item,
          updatedChat: res.data.chat,
          clearDraft,
        });
        return;
      }
      dispatch({ type: 'SET_ERROR_BANNER', message: res.error });
    } finally {
      sendingMessageRef.current = false;
    }
  };

  const handleToggleMute = async (chatId: number) => {
    dispatch({ type: 'TOGGLE_MUTE_CHAT', chatId });
    const res = await toggleChatMute(chatId);
    if (res.ok) {
      dispatch({ type: 'UPDATE_CHAT', chat: res.data.chat });
      return;
    }
    // Rollback optimistic mute toggle on API error
    dispatch({ type: 'TOGGLE_MUTE_CHAT', chatId });
    dispatch({ type: 'SET_ERROR_BANNER', message: res.error });
  };

  const handleAddTask = async (
    title: string,
    linkedChatId?: number,
    details?: string
  ): Promise<boolean> => {
    setLastTaskSubmitError(null);
    const res = await createWorkspaceTask(title, linkedChatId, details);
    if (res.ok) {
      dispatch({ type: 'UPDATE_TASK', task: res.data.task });
      return true;
    }
    setLastTaskSubmitError(res.error);
    dispatch({ type: 'SET_ERROR_BANNER', message: res.error });
    return false;
  };

  const handleCycleTaskStatus = async (taskId: number) => {
    const previousTask = state.tasks.find((t) => t.id === taskId);
    dispatch({ type: 'CYCLE_TASK_STATUS', taskId });
    const res = await cycleWorkspaceTask(taskId);
    if (res.ok) {
      dispatch({ type: 'UPDATE_TASK', task: res.data.task });
      return;
    }
    // Rollback optimistic task status cycle on API error
    if (previousTask) {
      dispatch({ type: 'UPDATE_TASK', task: previousTask });
    }
    dispatch({ type: 'SET_ERROR_BANNER', message: res.error });
  };

  const handleUpdateTask = async (
    taskId: number,
    patch: WorkspaceTaskUpdatePatch
  ): Promise<boolean> => {
    const previousTask = state.tasks.find((t) => t.id === taskId);
    if (previousTask) {
      const optimisticTask = {
        ...previousTask,
        ...(patch.title !== undefined ? { title: patch.title } : {}),
        ...(patch.status !== undefined ? { status: patch.status } : {}),
        ...(patch.priority !== undefined ? { priority: patch.priority } : {}),
        ...(patch.details !== undefined
          ? { details: patch.details ?? undefined }
          : {}),
      };
      dispatch({ type: 'UPDATE_TASK', task: optimisticTask });
    }
    const res = await updateWorkspaceTask(taskId, patch);
    if (res.ok) {
      dispatch({ type: 'UPDATE_TASK', task: res.data.task });
      return true;
    }
    if (previousTask) {
      dispatch({ type: 'UPDATE_TASK', task: previousTask });
    }
    dispatch({ type: 'SET_ERROR_BANNER', message: res.error });
    return false;
  };

  const handleDeleteTask = async (taskId: number): Promise<boolean> => {
    const previousTask = state.tasks.find((t) => t.id === taskId);
    dispatch({ type: 'DELETE_TASK', taskId });
    const res = await deleteWorkspaceTask(taskId);
    if (res.ok) {
      dispatch({ type: 'SET_TASKS', tasks: res.data.tasks });
      return true;
    }
    if (previousTask) {
      dispatch({ type: 'UPDATE_TASK', task: previousTask });
    }
    dispatch({ type: 'SET_ERROR_BANNER', message: res.error });
    return false;
  };

  const handleApplyProfiles = async (input: {
    mode: ProfileMode;
    scope: ProfileScope;
    seed?: number;
  }) => {
    const reqId = ++profileReqIdRef.current;
    setIsUpdatingProfiles(true);
    setProfileNotice(null);

    const nextSeed =
      input.seed !== undefined
        ? normalizeSeed(input.seed)
        : createRandomSeed(state.profileConfig.seed);

    const res = await applyChatProfiles({
      mode: input.mode,
      scope: input.scope,
      seed: nextSeed,
    });

    if (reqId !== profileReqIdRef.current) {
      return;
    }

    if (res.ok) {
      dispatch({ type: 'SET_CHATS', chats: res.data.chats });
      dispatch({
        type: 'SET_PROFILE_CONFIG',
        profileConfig: res.data.profileConfig,
      });
      setIsUpdatingProfiles(false);
      return;
    }

    const isClientRejection =
      res.status === 400 ||
      res.status === 401 ||
      res.status === 403 ||
      res.status === 429 ||
      res.code === 'UNAUTHORIZED' ||
      res.code === 'RATE_LIMITED';

    if (isClientRejection) {
      setProfileNotice(res.error);
      dispatch({ type: 'SET_ERROR_BANNER', message: res.error });
      setIsUpdatingProfiles(false);
      return;
    }

    // Client-side offline fallback so profiles never break even if Express is unreachable
    const updatedAt = new Date().toISOString();
    let fallbackChats = state.chats;
    let fallbackConfig: ProfileConfig;

    if (input.mode === 'default') {
      fallbackChats = restoreDefaultChatProfiles(state.chats, CHAT_LIST);
      fallbackConfig = {
        mode: 'default',
        scope: input.scope,
        sourceUsed: 'baseline-default',
        seed: 1,
        updatedAt,
      };
    } else {
      const identities = generateUsaGirlIdentities(
        state.chats.length,
        nextSeed
      );
      fallbackChats = applyProfilesToChats(
        state.chats,
        identities,
        input.scope,
        CHAT_LIST
      );
      fallbackConfig = {
        mode: input.mode,
        scope: input.scope,
        sourceUsed:
          input.mode === 'builtin' ? 'builtin-local' : 'builtin-fallback',
        seed: nextSeed,
        updatedAt,
      };
    }

    dispatch({ type: 'SET_CHATS', chats: fallbackChats });
    dispatch({ type: 'SET_PROFILE_CONFIG', profileConfig: fallbackConfig });
    setProfileNotice(
      input.mode === 'default'
        ? 'Server unavailable — restored baseline default profiles locally.'
        : 'Server unavailable — applied built-in local profiles.'
    );
    setIsUpdatingProfiles(false);
  };

  const handleUpdateAppConfig = async (patch: PartialGlobalAppConfig) => {
    setIsSavingConfig(true);
    setConfigNotice(null);

    const res = await updateAppConfig(patch);
    if (res.ok) {
      const resolved = resolveGlobalAppConfig(res.data.config, GLOBAL_APP_CONFIG);
      setAppConfig(resolved);
      setApiClientTimeoutMs(resolved.profiles.apiTimeoutMs);
      if (patch.routing?.activeEntryPageId) {
        dispatch({
          type: 'SET_ENTRY_PAGE',
          entryPageId: resolved.routing.activeEntryPageId,
        });
      }
      if (patch.routing?.activeTrgPageId) {
        dispatch({
          type: 'SET_TRG_PAGE',
          trgPageId: resolved.routing.activeTrgPageId,
        });
      }
      if (patch.routing?.autoTrgRouting !== undefined) {
        hasAutoRoutedRef.current = false;
      }
      setConfigNotice({
        type: 'success',
        text: 'Runtime config saved to active backend.',
      });
      setIsSavingConfig(false);
      return;
    }

    setConfigNotice({
      type: 'error',
      text: res.error || 'Failed to save runtime config.',
    });
    setIsSavingConfig(false);
  };

  const showChatsTopNav =
    state.activeView === 'chats' &&
    state.activeEntryPageId === ENTRY_PAGE_IDS.chats;

  return (
    <MainLayout
      topNav={
        showChatsTopNav ? (
          <TopNav
            activeView={state.activeView}
            activeTopTab={state.activeTopTab}
            searchQuery={state.searchQuery}
            notificationsCount={state.chats.filter((c) => c.isUnread).length}
            config={appConfig.pages?.[ENTRY_PAGE_IDS.chats]?.topNav}
            onSearchChange={(query) =>
              dispatch({ type: 'SET_SEARCH_QUERY', query })
            }
            onSelectTopTab={(tab) => dispatch({ type: 'SET_TOP_TAB', tab })}
            onToggleWorkspace={() =>
              dispatch({
                type: 'SET_VIEW',
                view: state.activeView === 'chats' ? 'workspace' : 'chats',
              })
            }
            onNotificationsClick={() => {
              dispatch({ type: 'SET_VIEW', view: 'chats' });
              dispatch({
                type: 'SET_FILTER',
                filter: state.activeFilter === 'Unread' ? 'All' : 'Unread',
              });
            }}
            onAccountProfileClick={() => {
              const resolvedTrgId = resolveTargetByTrigger(
                'account-help',
                appConfig.routing
              );
              if (!appConfig.popup.enabled) {
                dispatch({ type: 'SET_TRG_PAGE', trgPageId: resolvedTrgId });
                dispatch({ type: 'SET_VIEW', view: 'support' });
                return;
              }
              dispatch({
                type: 'OPEN_ENTRY_POPUP',
                sourceTrigger: 'account-help',
                trgPageId: resolvedTrgId,
              });
            }}
          />
        ) : null
      }
    >
      {state.activeView === 'workspace' ? (
        <WorkspacePage
          tasks={state.tasks}
          chats={state.chats}
          activeEntryPageId={state.activeEntryPageId}
          activeTrgPageId={state.activeTrgPageId}
          onAddTask={handleAddTask}
          onCycleTaskStatus={handleCycleTaskStatus}
          onUpdateTask={handleUpdateTask}
          onDeleteTask={handleDeleteTask}
          onOpenChat={handleSelectChat}
          onBackToChats={() => dispatch({ type: 'SET_VIEW', view: 'chats' })}
          onSelectEntryPage={(entryPageId) =>
            dispatch({ type: 'SET_ENTRY_PAGE', entryPageId })
          }
          onSelectTrgPage={(trgPageId) =>
            dispatch({ type: 'SET_TRG_PAGE', trgPageId })
          }
          onTriggerEntryPopup={() => {
            if (!appConfig.popup.enabled) {
              dispatch({ type: 'SET_VIEW', view: 'support' });
              return;
            }
            dispatch({
              type: 'OPEN_ENTRY_POPUP',
              sourceTrigger: 'manual',
              trgPageId: state.activeTrgPageId,
            });
          }}
          onOpenSupportDirect={() =>
            dispatch({ type: 'SET_VIEW', view: 'support' })
          }
          profileConfig={state.profileConfig}
          isUpdatingProfiles={isUpdatingProfiles}
          profileNotice={profileNotice}
          onApplyProfiles={handleApplyProfiles}
          appConfig={appConfig}
          pageConfig={appConfig.pages[ENTRY_PAGE_IDS.workspace]}
          runtimeHealth={runtimeHealth}
          isSavingConfig={isSavingConfig}
          configNotice={configNotice}
          errorBanner={state.errorBanner}
          onDismissError={() =>
            dispatch({ type: 'SET_ERROR_BANNER', message: null })
          }
          onAuthTokenApplied={() => {
            void refreshFromApi(false);
          }}
          onUpdateAppConfig={handleUpdateAppConfig}
        />
      ) : state.activeView === 'support' ? (
        <TrgPageRenderer
          activeTrgPageId={state.activeTrgPageId}
          fallbackTrgPageId={appConfig.routing.activeTrgPageId}
          activeChat={activeChat}
          entryProviderLabel={entryMeta.providerName}
          pagesConfig={appConfig.pages}
          errorBanner={state.errorBanner}
          onDismissError={() =>
            dispatch({ type: 'SET_ERROR_BANNER', message: null })
          }
          onSelectTrgPage={(trgPageId) =>
            dispatch({ type: 'SET_TRG_PAGE', trgPageId })
          }
          onSubmitTicket={handleAddTask}
          onWindowsLightDecision={(decision) =>
            handleAddTask(
              `[Windows Light] User ${decision === 'allow' ? 'confirmed' : 'declined'} notice prompt`,
              activeChat?.id
            )
          }
          onBackToEntry={() => dispatch({ type: 'SET_VIEW', view: 'chats' })}
          onOpenWorkspace={() =>
            dispatch({ type: 'SET_VIEW', view: 'workspace' })
          }
        />
      ) : (
        <EntryPageRenderer
          activeEntryPageId={state.activeEntryPageId}
          chats={filteredChats}
          activeChat={activeChat}
          threadItems={activeThreadItems}
          searchQuery={state.searchQuery}
          activeFilter={state.activeFilter}
          messageDraft={state.messageDraft}
          mobileShowThread={state.mobileShowThread}
          openAccordions={state.openAccordions}
          isInChatSearchOpen={state.isInChatSearchOpen}
          inChatSearchQuery={state.inChatSearchQuery}
          errorBanner={state.errorBanner}
          popupConfig={appConfig.popup}
          disableAutoPopup={appConfig.routing.autoTrgRouting}
          pagesConfig={appConfig.pages}
          onSelectChat={handleSelectChat}
          onBackToList={() =>
            dispatch({ type: 'SET_MOBILE_THREAD', show: false })
          }
          onSearchChange={(query) =>
            dispatch({ type: 'SET_SEARCH_QUERY', query })
          }
          onFilterChange={(filter) => dispatch({ type: 'SET_FILTER', filter })}
          onResetFilters={() => dispatch({ type: 'RESET_FILTERS' })}
          onMessageDraftChange={(draft) =>
            dispatch({ type: 'SET_MESSAGE_DRAFT', draft })
          }
          onSendMessage={(text) => handleSendMessage(text, true)}
          onSendLike={() => handleSendMessage('👍', false)}
          onToggleMute={handleToggleMute}
          onToggleAccordion={(title) =>
            dispatch({ type: 'TOGGLE_ACCORDION', title })
          }
          onToggleInChatSearch={() =>
            dispatch({ type: 'TOGGLE_IN_CHAT_SEARCH' })
          }
          onInChatSearchChange={(query) =>
            dispatch({ type: 'SET_IN_CHAT_SEARCH_QUERY', query })
          }
          onDismissError={() =>
            dispatch({ type: 'SET_ERROR_BANNER', message: null })
          }
          onOpenWorkspace={() =>
            dispatch({ type: 'SET_VIEW', view: 'workspace' })
          }
          onOpenEntryPopup={(sourceTrigger) => {
            const resolvedTrgId = resolveTargetByTrigger(
              sourceTrigger,
              appConfig.routing
            );
            if (!appConfig.popup.enabled) {
              dispatch({ type: 'SET_TRG_PAGE', trgPageId: resolvedTrgId });
              dispatch({ type: 'SET_VIEW', view: 'support' });
              return;
            }
            dispatch({
              type: 'OPEN_ENTRY_POPUP',
              sourceTrigger,
              trgPageId: resolvedTrgId,
            });
          }}
          onAcceptTimedEntryPopup={() => {
            hasAutoRoutedRef.current = true;
            dispatch({
              type: 'SET_TRG_PAGE',
              trgPageId: appConfig.routing.activeTrgPageId,
            });
            dispatch({ type: 'SET_VIEW', view: 'support' });
          }}
        />
      )}

      <EntryPopup
        isOpen={state.entryPopup.isOpen}
        entryPageId={state.activeEntryPageId}
        targetPageId={state.entryPopup.targetPageId}
        sourceTrigger={state.entryPopup.sourceTrigger}
        popupConfig={appConfig.popup}
        routingConfig={appConfig.routing}
        onContinue={(trgPageId) =>
          dispatch({ type: 'CONTINUE_FROM_POPUP', trgPageId })
        }
        onClose={() => dispatch({ type: 'CLOSE_ENTRY_POPUP' })}
        onOpenWorkspace={() =>
          dispatch({ type: 'SET_VIEW', view: 'workspace' })
        }
      />
    </MainLayout>
  );
}
