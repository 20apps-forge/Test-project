import { useEffect, useReducer } from 'react';
import { MainLayout, TopNav } from './components/entryPages/ChatsPage/layout';
import {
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
  filterChats,
  getActiveChat,
  getThreadItems,
} from './data/mockChats';
import { WorkspacePage } from './entryPages/WorkspacePage';
import {
  EntryPageRenderer,
  EntryPopup,
  getEntryPageMeta,
} from './runner';
import { SupportPage } from './trgpages';

export default function App() {
  const [state, dispatch] = useReducer(
    workspaceReducer,
    undefined,
    createInitialWorkspaceState
  );

  useEffect(() => {
    let cancelled = false;

    async function hydrateFromApi() {
      const [chatsRes, tasksRes] = await Promise.all([
        fetchChats(),
        fetchWorkspaceTasks(),
      ]);
      if (cancelled) return;
      if (chatsRes.ok && chatsRes.data.chats.length > 0) {
        dispatch({ type: 'SET_CHATS', chats: chatsRes.data.chats });
        dispatch({
          type: 'SET_THREADS',
          threadsByChatId: chatsRes.data.threadsByChatId,
        });
      }
      if (tasksRes.ok) {
        dispatch({ type: 'SET_TASKS', tasks: tasksRes.data.tasks });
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
