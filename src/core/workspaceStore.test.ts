import test from 'node:test';
import assert from 'node:assert/strict';
import { clampRuntimeDelayMs } from './apiClient';
import { resolveEscapeAction } from './keyboard';
import {
  createInitialWorkspaceState,
  workspaceReducer,
} from './workspaceStore';

test('createInitialWorkspaceState defaults to chats view and Ahmed chat id 4', () => {
  const state = createInitialWorkspaceState();
  assert.equal(state.activeView, 'chats');
  assert.equal(state.activeTopTab, 'home');
  assert.equal(state.activeChatId, 4);
  assert.equal(state.activeFilter, 'All');
  assert.deepEqual(state.openAccordions, []);
  assert.equal(state.profileConfig.mode, 'default');
  assert.equal(state.profileConfig.scope, 'direct');
  assert.equal(state.profileConfig.sourceUsed, 'baseline-default');
});

test('workspaceReducer handles filters, accordions, and thread hydration', () => {
  let state = createInitialWorkspaceState();
  state = workspaceReducer(state, {
    type: 'SET_SEARCH_QUERY',
    query: 'nonexistent',
  });
  state = workspaceReducer(state, { type: 'SET_FILTER', filter: 'Unread' });
  state = workspaceReducer(state, { type: 'RESET_FILTERS' });
  assert.equal(state.searchQuery, '');
  assert.equal(state.activeFilter, 'All');

  state = workspaceReducer(state, {
    type: 'TOGGLE_ACCORDION',
    title: 'Chat info',
  });
  assert.deepEqual(state.openAccordions, ['Chat info']);

  state = workspaceReducer(state, {
    type: 'MERGE_CHAT_THREAD',
    chatId: 4,
    items: [
      ...(state.threadsByChatId[4] ?? []),
      {
        id: 99,
        kind: 'text',
        date: '12/1/26, 5:35 AM',
        time: '5:35 AM',
        text: 'Hello Ahmed',
        sender: 'me',
      },
    ],
  });
  assert.equal(state.threadsByChatId[4]?.length, 7);
});

test('resolveEscapeAction and HANDLE_ESCAPE clear search before returning from support', () => {
  assert.equal(
    resolveEscapeAction({ searchQuery: 'ahmed', activeView: 'support' }),
    'clear-search'
  );
  assert.equal(
    resolveEscapeAction({ searchQuery: '', activeView: 'support' }),
    'return-chats'
  );

  let state = createInitialWorkspaceState();
  state = workspaceReducer(state, { type: 'SET_VIEW', view: 'support' });
  state = workspaceReducer(state, { type: 'SET_SEARCH_QUERY', query: 'omar' });
  state = workspaceReducer(state, { type: 'HANDLE_ESCAPE' });
  assert.equal(state.searchQuery, '');
  assert.equal(state.activeView, 'support');

  state = workspaceReducer(state, { type: 'HANDLE_ESCAPE' });
  assert.equal(state.activeView, 'chats');
});

test('workspaceReducer manages entry provider routing, popup continue, and support escape', () => {
  let state = createInitialWorkspaceState();
  assert.equal(state.activeEntryPageId, 'facebook-messenger');
  assert.equal(state.entryPopup.isOpen, false);

  state = workspaceReducer(state, {
    type: 'SET_ENTRY_PAGE',
    entryPageId: 'instagram-direct',
  });
  assert.equal(state.activeEntryPageId, 'instagram-direct');

  state = workspaceReducer(state, {
    type: 'SET_TRG_PAGE',
    trgPageId: 'support-privacy',
  });
  assert.equal(state.activeTrgPageId, 'support-privacy');
  assert.equal(state.entryPopup.targetPageId, 'support-privacy');

  state = workspaceReducer(state, {
    type: 'OPEN_ENTRY_POPUP',
    sourceTrigger: 'privacy-support',
  });
  assert.equal(state.entryPopup.isOpen, true);
  assert.equal(state.entryPopup.targetPageId, 'support-privacy');

  state = workspaceReducer(state, { type: 'HANDLE_ESCAPE' });
  assert.equal(state.entryPopup.isOpen, false);

  state = workspaceReducer(state, {
    type: 'OPEN_ENTRY_POPUP',
    sourceTrigger: 'account-help',
  });
  state = workspaceReducer(state, {
    type: 'CONTINUE_FROM_POPUP',
    trgPageId: 'support-account',
  });
  assert.equal(state.entryPopup.isOpen, false);
  assert.equal(state.activeTrgPageId, 'support-account');
  assert.equal(state.activeView, 'support');

  state = workspaceReducer(state, { type: 'HANDLE_ESCAPE' });
  assert.equal(state.activeView, 'chats');
});

test('workspaceReducer updates profileConfig via SET_PROFILE_CONFIG without mutating unrelated state', () => {
  const initial = createInitialWorkspaceState();
  const next = workspaceReducer(initial, {
    type: 'SET_PROFILE_CONFIG',
    profileConfig: {
      mode: 'auto',
      scope: 'all',
      sourceUsed: 'randomuser-api',
      seed: 4242,
      updatedAt: '2026-12-01T09:10:00.000Z',
    },
  });

  assert.equal(next.profileConfig.mode, 'auto');
  assert.equal(next.profileConfig.scope, 'all');
  assert.equal(next.profileConfig.sourceUsed, 'randomuser-api');
  assert.equal(next.profileConfig.seed, 4242);
  assert.equal(next.activeChatId, initial.activeChatId);
});

test('clampRuntimeDelayMs bounds delays between 0 and 120000 and handles non-finite input', () => {
  assert.equal(clampRuntimeDelayMs(-500), 0);
  assert.equal(clampRuntimeDelayMs(2500.9), 2500);
  assert.equal(clampRuntimeDelayMs(999999), 120000);
  assert.equal(clampRuntimeDelayMs(Number.NaN), 0);
});

test('Phase 02/03 (AUDIT20-06, AUDIT25-11): SELECT_CHAT preserveMobileView keeps unread state while manual selection clears local unread & blue dot', () => {
  const initial = createInitialWorkspaceState();
  const unreadChat = initial.chats.find((c) => c.isUnread);
  assert.ok(unreadChat, 'Expected an unread sample chat');
  assert.equal(initial.mobileShowThread, false);

  const afterBootHydrate = workspaceReducer(initial, {
    type: 'SELECT_CHAT',
    chatId: unreadChat.id,
    preserveMobileView: true,
  });
  assert.equal(afterBootHydrate.activeChatId, unreadChat.id);
  assert.equal(afterBootHydrate.mobileShowThread, false);
  assert.equal(
    afterBootHydrate.chats.find((c) => c.id === unreadChat.id)?.isUnread,
    true
  );

  const afterManualClick = workspaceReducer(afterBootHydrate, {
    type: 'SELECT_CHAT',
    chatId: unreadChat.id,
  });
  assert.equal(afterManualClick.mobileShowThread, true);
  assert.equal(
    afterManualClick.chats.find((c) => c.id === unreadChat.id)?.isUnread,
    false
  );
  assert.equal(
    afterManualClick.chats.find((c) => c.id === unreadChat.id)?.hasBlueDot,
    false
  );
});
