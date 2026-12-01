import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAT_LIST,
  filterChats,
  getActiveChat,
  getThreadItems,
} from './mockChats';

test('CHAT_LIST imports all 9 conversations with Ahmed active by default', () => {
  assert.equal(CHAT_LIST.length, 9);
  const active = getActiveChat(CHAT_LIST, 4);
  assert.equal(active?.name, 'Ahmed Mahmoud HAmmad');
});

test('filterChats filters All, Unread, Groups, Communities, and search queries', () => {
  const unread = filterChats(CHAT_LIST, '', 'Unread');
  assert.equal(unread.length, 5);
  assert.ok(unread.every((chat) => chat.isUnread));

  const groups = filterChats(CHAT_LIST, '', 'Groups');
  assert.equal(groups.length, 1);
  assert.equal(groups[0]?.id, 5);

  const communities = filterChats(CHAT_LIST, '', 'Communities');
  assert.equal(communities.length, 1);
  assert.equal(communities[0]?.id, 8);

  const searched = filterChats(CHAT_LIST, 'ahmed', 'All');
  assert.equal(searched.length, 1);
  assert.equal(searched[0]?.id, 4);
});

test('getActiveChat returns null safely when chat list is empty', () => {
  assert.equal(getActiveChat([], 4), null);
});

test('getThreadItems returns per-chat timelines and preserves Ahmed 6 calls', () => {
  const ahmedThread = getThreadItems(4);
  assert.equal(ahmedThread.length, 6);
  assert.equal(ahmedThread[0]?.kind, 'call');
  assert.equal(ahmedThread[0]?.date, '5/3/21, 10:06 AM');

  const heshamThread = getThreadItems(1);
  assert.equal(heshamThread.length, 1);
  assert.equal(heshamThread[0]?.kind, 'text');
  assert.equal(heshamThread[0]?.text, 'https://serji.com/aR/?n=Soma-So...');

  assert.deepEqual(getThreadItems(null), []);
});
