import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampRuntimeDelayMs,
  formatRuntimeDisplay,
} from './apiClient';
import { resolveEscapeAction } from './keyboard';
import {
  createInitialWorkspaceState,
  getLastTaskSubmitError,
  setLastTaskSubmitError,
  workspaceReducer,
} from './workspaceStore';

test('createInitialWorkspaceState defaults to chats view and Ahmed chat id 4', () => {
  const state = createInitialWorkspaceState();
  assert.equal(state.activeView, 'chats');
  assert.equal(state.activeTopTab, 'home');
  assert.equal(state.activeChatId, 4);
  assert.equal(state.activeFilter, 'All');
  assert.equal(state.tasks.length, 3);
  assert.deepEqual(state.openAccordions, []);
  assert.equal(state.profileConfig.mode, 'default');
  assert.equal(state.profileConfig.scope, 'direct');
  assert.equal(state.profileConfig.sourceUsed, 'baseline-default');
});

test('workspaceReducer adds valid tasks, rejects blank tasks, and cycles statuses', () => {
  const initial = createInitialWorkspaceState();
  const afterBlank = workspaceReducer(initial, { type: 'ADD_TASK', title: '   ' });
  assert.equal(afterBlank.tasks.length, 3);

  const afterAdd = workspaceReducer(initial, {
    type: 'ADD_TASK',
    title: 'Reply to Hesham',
    linkedChatId: 1,
    details: '  Customer requested call-back regarding invoice #42  ',
  });
  assert.equal(afterAdd.tasks.length, 4);
  assert.equal(afterAdd.tasks[0]?.title, 'Reply to Hesham');
  assert.equal(
    afterAdd.tasks[0]?.details,
    'Customer requested call-back regarding invoice #42'
  );
  assert.equal(afterAdd.tasks[0]?.status, 'pending');

  const afterCycle = workspaceReducer(afterAdd, {
    type: 'CYCLE_TASK_STATUS',
    taskId: afterAdd.tasks[0].id,
  });
  assert.equal(afterCycle.tasks[0]?.status, 'in_progress');

  const afterDelete = workspaceReducer(afterCycle, {
    type: 'DELETE_TASK',
    taskId: afterCycle.tasks[0].id,
  });
  assert.equal(afterDelete.tasks.length, 3);
});

test('workspaceReducer handles message append, mute toggle, accordions, and reset filters', () => {
  let state = createInitialWorkspaceState();
  state = workspaceReducer(state, {
    type: 'SET_SEARCH_QUERY',
    query: 'nonexistent',
  });
  state = workspaceReducer(state, { type: 'SET_FILTER', filter: 'Unread' });
  state = workspaceReducer(state, { type: 'RESET_FILTERS' });
  assert.equal(state.searchQuery, '');
  assert.equal(state.activeFilter, 'All');

  state = workspaceReducer(state, { type: 'TOGGLE_MUTE_CHAT', chatId: 4 });
  assert.equal(state.chats.find((c) => c.id === 4)?.isMuted, true);

  state = workspaceReducer(state, {
    type: 'TOGGLE_ACCORDION',
    title: 'Chat info',
  });
  assert.deepEqual(state.openAccordions, ['Chat info']);

  state = workspaceReducer(state, {
    type: 'APPEND_THREAD_ITEM',
    chatId: 4,
    item: {
      id: 99,
      kind: 'text',
      date: '12/1/26, 5:35 AM',
      time: '5:35 AM',
      text: 'Hello Ahmed',
      sender: 'me',
    },
    clearDraft: true,
  });
  assert.equal(state.threadsByChatId[4]?.length, 7);
  assert.equal(state.messageDraft, '');
});

test('resolveEscapeAction and HANDLE_ESCAPE clear search before returning from workspace', () => {
  assert.equal(
    resolveEscapeAction({ searchQuery: 'ahmed', activeView: 'workspace' }),
    'clear-search'
  );
  assert.equal(
    resolveEscapeAction({ searchQuery: '', activeView: 'workspace' }),
    'return-chats'
  );

  let state = createInitialWorkspaceState();
  state = workspaceReducer(state, { type: 'SET_VIEW', view: 'workspace' });
  state = workspaceReducer(state, { type: 'SET_SEARCH_QUERY', query: 'omar' });
  state = workspaceReducer(state, { type: 'HANDLE_ESCAPE' });
  assert.equal(state.searchQuery, '');
  assert.equal(state.activeView, 'workspace');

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
  assert.equal(next.tasks.length, initial.tasks.length);
});

test('clampRuntimeDelayMs bounds delays between 0 and 120000 and handles non-finite input', () => {
  assert.equal(clampRuntimeDelayMs(-500), 0);
  assert.equal(clampRuntimeDelayMs(2500.9), 2500);
  assert.equal(clampRuntimeDelayMs(999999), 120000);
  assert.equal(clampRuntimeDelayMs(Number.NaN), 0);
});

test('formatRuntimeDisplay formats Cloudflare Pages, Express Node, multi-DB storage modes, and offline fallback states', () => {
  const cfKv = formatRuntimeDisplay({
    ok: true,
    service: 'messenger-clone-api',
    runtime: 'cloudflare-pages-functions',
    storageMode: 'cloudflare-kv',
    timestamp: '2026-12-03T00:00:00.000Z',
  });
  assert.equal(cfKv.runtimeLabel, 'Cloudflare Pages Functions');
  assert.equal(cfKv.storageLabel, 'Cloudflare KV');
  assert.equal(cfKv.isConnected, true);

  const cfD1 = formatRuntimeDisplay({
    ok: true,
    service: 'messenger-clone-api',
    runtime: 'cloudflare-pages-functions',
    storageMode: 'cloudflare-d1',
    timestamp: '2026-12-03T00:00:00.000Z',
  });
  assert.equal(cfD1.runtimeLabel, 'Cloudflare Pages Functions');
  assert.equal(cfD1.storageLabel, 'Cloudflare D1');
  assert.equal(cfD1.isConnected, true);

  const expressSqlite = formatRuntimeDisplay({
    ok: true,
    service: 'messenger-clone-api',
    runtime: 'express-node',
    storageMode: 'sqlite',
    timestamp: '2026-12-03T00:00:00.000Z',
  });
  assert.equal(expressSqlite.runtimeLabel, 'Express Node.js');
  assert.equal(expressSqlite.storageLabel, 'SQLite (Node)');
  assert.equal(expressSqlite.isConnected, true);

  const expressPg = formatRuntimeDisplay({
    ok: true,
    service: 'messenger-clone-api',
    runtime: 'express-node',
    storageMode: 'postgresql',
    timestamp: '2026-12-03T00:00:00.000Z',
  });
  assert.equal(expressPg.runtimeLabel, 'Express Node.js');
  assert.equal(expressPg.storageLabel, 'PostgreSQL');
  assert.equal(expressPg.isConnected, true);

  const express = formatRuntimeDisplay({
    ok: true,
    service: 'messenger-clone-api',
    runtime: 'express-node',
    storageMode: 'memory',
    timestamp: '2026-12-03T00:00:00.000Z',
  });
  assert.equal(express.runtimeLabel, 'Express Node.js');
  assert.equal(express.storageLabel, 'In-Memory');
  assert.equal(express.isConnected, true);

  const offline = formatRuntimeDisplay(null);
  assert.equal(offline.runtimeLabel, 'Offline / Local Fallback');
  assert.equal(offline.storageLabel, 'Browser Memory');
  assert.equal(offline.isConnected, false);
});

test('Phase 02 (AUDIT20-06, AUDIT20-11): SELECT_CHAT preserveMobileView keeps mobile inbox list & unread state, and task submit error helper round-trips', () => {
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

  setLastTaskSubmitError('Valid API authorization token required for mutating requests');
  assert.equal(
    getLastTaskSubmitError(),
    'Valid API authorization token required for mutating requests'
  );
  setLastTaskSubmitError(null);
  assert.equal(getLastTaskSubmitError(), null);
});

