import { useEffect, useReducer, useRef, useState } from 'react';
import { MainLayout, TopNav } from './components/entryPages/ChatsPage/layout';
import {
  applyChatProfiles,
  createWorkspaceTask,
  cycleWorkspaceTask,
  fetchChats,
  fetchWorkspaceTasks,
  markChatRead,
  sendChatMessage,
  toggleChatMute,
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
import { SupportPage } from './trgpages';

function createRandomSeed(previousSeed?: number): number {
  const entropy = Date.now() ^ Math.floor(Math.random() * 0x7fffffff);
  const candidate = normalizeSeed(entropy);
  if (previousSeed !== undefined && candidate === previousSeed) {
    return normalizeSeed(candidate + 1);
  }
  return candidate;
}

function createBootWorkspaceState() {
  const base = createInitialWorkspaceState();
  const seed = createRandomSeed();
  const identities = generateUsaGirlIdentities(base.chats.length, seed);
  return {
    ...base,
    chats: applyProfilesToChats(base.chats, identities, 'all', CHAT_LIST),
    profileConfig: {
      mode: 'auto' as ProfileMode,
      scope: 'all' as ProfileScope,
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
  const [isUpdatingProfiles, setIsUpdatingProfiles] = useState(false);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const profileReqIdRef = useRef(0);

  useEffect(() => {
    let cancelled = false;

    async function hydrateFromApi() {
      const [chatsRes, tasksRes] = await Promise.all([
        fetchChats(),
        fetchWorkspaceTasks(),
      ]);
      if (cancelled) return;

      if (chatsRes.ok) {
        dispatch({
          type: 'SET_THREADS',
          threadsByChatId: chatsRes.data.threadsByChatId,
        });
      }
      if (tasksRes.ok) {
        dispatch({ type: 'SET_TASKS', tasks: tasksRes.data.tasks });
      }

      // Every page load/reload automatically generates a fresh random USA Girls batch
      const serverConfig = chatsRes.ok ? chatsRes.data.profileConfig : undefined;
      const reloadMode: ProfileMode =
        serverConfig?.mode === 'builtin' ? 'builtin' : 'auto';
      const reloadScope: ProfileScope =
        serverConfig && serverConfig.mode !== 'default'
          ? serverConfig.scope
          : 'all';
      const reqId = ++profileReqIdRef.current;
      const reloadSeed = createRandomSeed(serverConfig?.seed);

      const profileRes = await applyChatProfiles({
        mode: reloadMode,
        scope: reloadScope,
        seed: reloadSeed,
      });

      if (cancelled || reqId !== profileReqIdRef.current) return;

      if (profileRes.ok && profileRes.data.chats.length > 0) {
        dispatch({ type: 'SET_CHATS', chats: profileRes.data.chats });
        dispatch({
          type: 'SET_PROFILE_CONFIG',
          profileConfig: profileRes.data.profileConfig,
        });
      }
    }

    void hydrateFromApi();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        dispatch({ type: 'HANDLE_ESCAPE' });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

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

  const handleSelectChat = async (chatId: number) => {
    dispatch({ type: 'SELECT_CHAT', chatId });
    const res = await markChatRead(chatId);
    if (res.ok) {
      dispatch({ type: 'UPDATE_CHAT', chat: res.data.chat });
    }
  };

  const handleSendMessage = async (text: string, clearDraft = true) => {
    if (!activeChat) return;
    const trimmed = text.trim();
    if (!trimmed) return;

    const res = await sendChatMessage(activeChat.id, trimmed);
    if (res.ok) {
      dispatch({
        type: 'APPEND_THREAD_ITEM',
        chatId: activeChat.id,
        item: res.data.item,
        updatedChat: res.data.chat,
        clearDraft,
      });
      return;
    }
    dispatch({ type: 'SET_ERROR_BANNER', message: res.error });
  };

  const handleToggleMute = async (chatId: number) => {
    dispatch({ type: 'TOGGLE_MUTE_CHAT', chatId });
    const res = await toggleChatMute(chatId);
    if (res.ok) {
      dispatch({ type: 'UPDATE_CHAT', chat: res.data.chat });
    }
  };

  const handleAddTask = async (title: string, linkedChatId?: number) => {
    const res = await createWorkspaceTask(title, linkedChatId);
    if (res.ok) {
      dispatch({ type: 'UPDATE_TASK', task: res.data.task });
      return;
    }
    dispatch({ type: 'ADD_TASK', title, linkedChatId });
  };

  const handleCycleTaskStatus = async (taskId: number) => {
    dispatch({ type: 'CYCLE_TASK_STATUS', taskId });
    const res = await cycleWorkspaceTask(taskId);
    if (res.ok) {
      dispatch({ type: 'UPDATE_TASK', task: res.data.task });
    }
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

  return (
    <MainLayout
      topNav={
        <TopNav
          activeView={state.activeView}
          activeTopTab={state.activeTopTab}
          searchQuery={state.searchQuery}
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
          onAccountProfileClick={() =>
            dispatch({ type: 'OPEN_ENTRY_POPUP', sourceTrigger: 'account-help' })
          }
        />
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
          onOpenChat={handleSelectChat}
          onBackToChats={() => dispatch({ type: 'SET_VIEW', view: 'chats' })}
          onSelectEntryPage={(entryPageId) =>
            dispatch({ type: 'SET_ENTRY_PAGE', entryPageId })
          }
          onSelectTrgPage={(trgPageId) =>
            dispatch({ type: 'SET_TRG_PAGE', trgPageId })
          }
          onTriggerEntryPopup={() =>
            dispatch({
              type: 'OPEN_ENTRY_POPUP',
              sourceTrigger: 'manual',
              trgPageId: state.activeTrgPageId,
            })
          }
          onOpenSupportDirect={() =>
            dispatch({ type: 'SET_VIEW', view: 'support' })
          }
          profileConfig={state.profileConfig}
          isUpdatingProfiles={isUpdatingProfiles}
          profileNotice={profileNotice}
          onApplyProfiles={handleApplyProfiles}
        />
      ) : state.activeView === 'support' ? (
        <SupportPage
          activeTrgPageId={state.activeTrgPageId}
          activeChat={activeChat}
          entryProviderLabel={entryMeta.providerName}
          onSelectTrgPage={(trgPageId) =>
            dispatch({ type: 'SET_TRG_PAGE', trgPageId })
          }
          onSubmitTicket={handleAddTask}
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
          onOpenEntryPopup={(sourceTrigger) =>
            dispatch({ type: 'OPEN_ENTRY_POPUP', sourceTrigger })
          }
        />
      )}

      <EntryPopup
        isOpen={state.entryPopup.isOpen}
        entryPageId={state.activeEntryPageId}
        targetPageId={state.entryPopup.targetPageId}
        sourceTrigger={state.entryPopup.sourceTrigger}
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
