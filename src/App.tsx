import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import {
  AppConfigView,
  ENTRY_PAGE_IDS,
  GLOBAL_APP_CONFIG,
  GlobalAppConfig,
  isAppConfigView,
  isProviderEntryPageId,
  isTrgRouteId,
  ProviderEntryPageId,
  resolveGlobalAppConfig,
  TrgRouteId,
} from './App.Config';
import { TopNav } from './components/entryPages/ChatsPage/layout';
import { MainLayout } from './components/shared';
import {
  fetchAppConfig,
  fetchChatMessages,
  fetchChats,
  setApiClientTimeoutMs,
} from './core/apiClient';
import {
  createInitialWorkspaceState,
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
  mergeIdentitiesWithBuiltinFallback,
  normalizeSeed,
  parseRandomUserResults,
  ProfileConfig,
  ProfileMode,
  ProfileScope,
  shouldTransformChat,
} from './data/profileGenerator';
import {
  ENTRY_PAGE_REGISTRY,
  EntryPageRenderer,
  EntryPopup,
  getEntryPageMeta,
  shouldScheduleAutoTargetRouting,
  shouldSuppressEntryAutoPopup,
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

async function fetchRandomUserProfilesClient(
  count: number,
  timeoutMs: number
): Promise<unknown> {
  const safeCount = Math.max(1, Math.min(Math.trunc(count), 25));
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(
      `https://randomuser.me/api/?results=${safeCount}&gender=female&nat=us&inc=name,picture`,
      {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      }
    );
    if (!response.ok) {
      throw new Error(`randomuser.me responded with HTTP ${response.status}`);
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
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
  const [hasHydratedConfig, setHasHydratedConfig] = useState(false);
  const initialUrlOverridesRef = useRef<UrlRoutingOverrides>(
    readUrlRoutingOverrides(true)
  );
  const hydrateReqIdRef = useRef(0);
  const chatThreadSeqRef = useRef<Map<number, number>>(new Map());
  const hasAutoRoutedRef = useRef(false);
  const chatsRef = useRef(state.chats);
  chatsRef.current = state.chats;
  const appConfigRef = useRef(appConfig);
  appConfigRef.current = appConfig;

  const refreshFromApi = useCallback(async (isInitialBoot = false) => {
    const reqId = ++hydrateReqIdRef.current;

    try {
      const [chatsRes, configRes] = await Promise.all([
        fetchChats(),
        fetchAppConfig(),
      ]);
      if (reqId !== hydrateReqIdRef.current) return;

      const hydrationErrors: string[] = [];
      if (!configRes.ok) {
        hydrationErrors.push(
          configRes.status === 401
            ? 'Public read access requires API authorization token.'
            : configRes.error
        );
      }
      if (!chatsRes.ok) {
        const chatsError =
          chatsRes.status === 401
            ? 'Public read access requires API authorization token.'
            : chatsRes.error;
        if (!hydrationErrors.includes(chatsError)) {
          hydrationErrors.push(chatsError);
        }
      }
      const firstHydrationError =
        hydrationErrors.length > 0 ? hydrationErrors.join(' | ') : null;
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
      }

      if (isInitialBoot) {
        const urlOverrides = hydratedConfig.routing.allowUrlOverride
          ? readUrlRoutingOverrides(true, hydratedChats)
          : {};
        if (configRes.ok || urlOverrides.entry) {
          dispatch({
            type: 'SET_ENTRY_PAGE',
            entryPageId:
              urlOverrides.entry ?? hydratedConfig.routing.activeEntryPageId,
          });
        }
        if (configRes.ok || urlOverrides.trg) {
          dispatch({
            type: 'SET_TRG_PAGE',
            trgPageId: urlOverrides.trg ?? hydratedConfig.routing.activeTrgPageId,
          });
        }
        const resolvedChatId =
          urlOverrides.chat ??
          (configRes.ok &&
          hydratedChats.some((c) => c.id === hydratedConfig.site.defaultChatId)
            ? hydratedConfig.site.defaultChatId
            : undefined);
        if (resolvedChatId !== undefined) {
          dispatch({
            type: 'SELECT_CHAT',
            chatId: resolvedChatId,
            preserveMobileView: true,
          });
        }
        if (configRes.ok || urlOverrides.view) {
          dispatch({
            type: 'SET_VIEW',
            view: urlOverrides.view ?? hydratedConfig.routing.defaultView,
          });
        }
      }

      const shouldRandomizeOnBoot =
        isInitialBoot &&
        hydratedConfig.profiles.randomizeOnReload &&
        hydratedConfig.profiles.defaultMode !== 'default';

      if (chatsRes.ok) {
        dispatch({
          type: 'SET_THREADS',
          threadsByChatId: chatsRes.data.threadsByChatId,
        });
      }

      if (shouldRandomizeOnBoot) {
        const seed = createRandomSeed();
        const scope = hydratedConfig.profiles.defaultScope as ProfileScope;
        const neededCount = hydratedChats.filter((chat) =>
          shouldTransformChat(chat, scope)
        ).length;
        let identities = null;
        let sourceUsed: ProfileConfig['sourceUsed'] = 'builtin-local';

        if (hydratedConfig.profiles.defaultMode === 'auto') {
          sourceUsed = 'builtin-fallback';
          try {
            const payload = await fetchRandomUserProfilesClient(
              neededCount,
              hydratedConfig.profiles.apiTimeoutMs
            );
            if (reqId !== hydrateReqIdRef.current) return;
            const parsed = parseRandomUserResults(payload, undefined, seed);
            if (parsed.length > 0) {
              identities = mergeIdentitiesWithBuiltinFallback(
                parsed,
                neededCount,
                seed
              );
              sourceUsed = 'randomuser-api';
            }
          } catch {
            if (reqId !== hydrateReqIdRef.current) return;
          }
        }

        if (!identities) {
          identities = generateUsaGirlIdentities(neededCount, seed);
        }

        const randomizedChats = applyProfilesToChats(
          hydratedChats,
          identities,
          scope,
          CHAT_LIST
        );
        dispatch({ type: 'SET_CHATS', chats: randomizedChats });
        dispatch({
          type: 'SET_PROFILE_CONFIG',
          profileConfig: {
            mode: hydratedConfig.profiles.defaultMode as ProfileMode,
            scope,
            sourceUsed,
            seed,
            updatedAt: new Date().toISOString(),
          },
        });
      } else if (chatsRes.ok) {
        if (chatsRes.data.chats.length > 0) {
          dispatch({ type: 'SET_CHATS', chats: chatsRes.data.chats });
        }
        if (chatsRes.data.profileConfig) {
          dispatch({
            type: 'SET_PROFILE_CONFIG',
            profileConfig: chatsRes.data.profileConfig,
          });
        }
      }
    } finally {
      if (reqId === hydrateReqIdRef.current) {
        setHasHydratedConfig(true);
      }
    }
  }, []);

  useEffect(() => {
    void refreshFromApi(true);
    return () => {
      hydrateReqIdRef.current += 1;
    };
  }, [refreshFromApi]);

  useEffect(() => {
    const nextTitle = appConfig.site.appName?.trim();
    if (typeof document !== 'undefined' && nextTitle) {
      document.title = nextTitle;
    }
  }, [appConfig.site.appName]);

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

  // Synchronize non-default route state with browser URL history (clean '/' when matching server defaults)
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

    if (state.activeView !== appConfig.routing.defaultView) {
      params.set('view', state.activeView);
    } else {
      params.delete('view');
    }

    if (state.activeEntryPageId !== appConfig.routing.activeEntryPageId) {
      params.set('entry', state.activeEntryPageId);
    } else {
      params.delete('entry');
    }

    if (state.activeTrgPageId !== appConfig.routing.activeTrgPageId) {
      params.set('trg', state.activeTrgPageId);
    } else {
      params.delete('trg');
    }

    if (state.activeChatId !== appConfig.site.defaultChatId) {
      params.set('chat', String(state.activeChatId));
    } else {
      params.delete('chat');
    }

    const serialized = params.toString();
    const nextSearch = serialized ? `?${serialized}` : '';
    if (window.location.search !== nextSearch) {
      const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash}`;
      window.history.replaceState(null, '', nextUrl);
    }
  }, [
    hasHydratedConfig,
    appConfig.routing.allowUrlOverride,
    appConfig.routing.defaultView,
    appConfig.routing.activeEntryPageId,
    appConfig.routing.activeTrgPageId,
    appConfig.site.defaultChatId,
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
      const cfg = appConfigRef.current;
      const overrides = readUrlRoutingOverrides(true, chatsRef.current);
      dispatch({
        type: 'SET_ENTRY_PAGE',
        entryPageId: overrides.entry ?? cfg.routing.activeEntryPageId,
      });
      dispatch({
        type: 'SET_TRG_PAGE',
        trgPageId: overrides.trg ?? cfg.routing.activeTrgPageId,
      });
      const nextChatId = overrides.chat ?? cfg.site.defaultChatId;
      if (chatsRef.current.some((c) => c.id === nextChatId)) {
        dispatch({
          type: 'SELECT_CHAT',
          chatId: nextChatId,
          preserveMobileView: true,
        });
      }
      dispatch({
        type: 'SET_VIEW',
        view: overrides.view ?? cfg.routing.defaultView,
      });
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [appConfig.routing.allowUrlOverride]);

  useEffect(() => {
    if (
      !shouldScheduleAutoTargetRouting({
        hasHydratedConfig,
        autoTrgRouting: appConfig.routing.autoTrgRouting,
        activeView: state.activeView,
        hasAutoRouted: hasAutoRoutedRef.current,
      })
    ) {
      return;
    }

    const rawDelayMs = appConfig.routing.autoTrgRoutingDelayMs;
    const delayMs = Number.isFinite(rawDelayMs)
      ? Math.max(0, Math.trunc(rawDelayMs))
      : 0;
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
    hasHydratedConfig,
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
    dispatch({ type: 'SELECT_CHAT', chatId });
    const messagesRes = await fetchChatMessages(chatId);
    const isLatestSeq = chatThreadSeqRef.current.get(chatId) === seq;
    if (messagesRes.ok) {
      if (isLatestSeq) {
        dispatch({
          type: 'MERGE_CHAT_THREAD',
          chatId,
          items: messagesRes.data.items,
        });
      }
    } else if (isLatestSeq) {
      dispatch({ type: 'SET_ERROR_BANNER', message: messagesRes.error });
    }
  };

  const showChatsTopNav =
    state.activeView === 'chats' &&
    state.activeEntryPageId === ENTRY_PAGE_IDS.chats &&
    Object.prototype.hasOwnProperty.call(
      ENTRY_PAGE_REGISTRY,
      ENTRY_PAGE_IDS.chats
    );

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
      {state.activeView === 'support' ? (
        <TrgPageRenderer
          activeTrgPageId={state.activeTrgPageId}
          fallbackTrgPageId={appConfig.routing.activeTrgPageId}
          activeChat={activeChat}
          entryProviderLabel={entryMeta.providerName}
          popupConfig={appConfig.popup}
          pagesConfig={appConfig.pages}
          errorBanner={state.errorBanner}
          onDismissError={() =>
            dispatch({ type: 'SET_ERROR_BANNER', message: null })
          }
          onSelectTrgPage={(trgPageId) =>
            dispatch({ type: 'SET_TRG_PAGE', trgPageId })
          }
          onBackToEntry={() => dispatch({ type: 'SET_VIEW', view: 'chats' })}
        />
      ) : (
        <EntryPageRenderer
          activeEntryPageId={state.activeEntryPageId}
          chats={filteredChats}
          activeChat={activeChat}
          threadItems={activeThreadItems}
          searchQuery={state.searchQuery}
          activeFilter={state.activeFilter}
          mobileShowThread={state.mobileShowThread}
          openAccordions={state.openAccordions}
          isInChatSearchOpen={state.isInChatSearchOpen}
          inChatSearchQuery={state.inChatSearchQuery}
          errorBanner={state.errorBanner}
          popupConfig={appConfig.popup}
          disableAutoPopup={shouldSuppressEntryAutoPopup({
            hasHydratedConfig,
            autoTrgRouting: appConfig.routing.autoTrgRouting,
          })}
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
              trgPageId: resolveTargetByTrigger('manual', appConfig.routing),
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
      />
    </MainLayout>
  );
}
