import test from 'node:test';
import assert from 'node:assert/strict';
import { CHATS_LOCAL_AVATAR_POOL } from '../globalAsset/index';
import { CHAT_LIST } from './mockChats';
import {
  USA_GIRL_FIRST_NAMES,
  USA_LAST_NAMES,
  applyProfilesToChats,
  createDefaultProfileConfig,
  generateUsaGirlIdentities,
  mergeIdentitiesWithBuiltinFallback,
  parseRandomUserResults,
  restoreDefaultChatProfiles,
} from './profileGenerator';

test('USA girls name pools provide 10,000 unique full-name combinations with zero duplicates', () => {
  assert.equal(USA_GIRL_FIRST_NAMES.length, 100);
  assert.equal(new Set(USA_GIRL_FIRST_NAMES).size, 100);
  assert.equal(USA_LAST_NAMES.length, 100);
  assert.equal(new Set(USA_LAST_NAMES).size, 100);
  assert.equal(USA_GIRL_FIRST_NAMES.length * USA_LAST_NAMES.length, 10000);
});

test('generateUsaGirlIdentities is deterministic per seed, unique per batch, and uses globalAsset avatars', () => {
  const batchA = generateUsaGirlIdentities(9, 12345);
  const batchARepeat = generateUsaGirlIdentities(9, 12345);
  const batchB = generateUsaGirlIdentities(9, 67890);

  assert.equal(batchA.length, 9);
  assert.deepEqual(batchA, batchARepeat);
  assert.notDeepEqual(
    batchA.map((item) => item.name),
    batchB.map((item) => item.name)
  );

  // Zero duplicate names and zero duplicate avatars within 9-item batch
  assert.equal(new Set(batchA.map((item) => item.name)).size, 9);
  assert.equal(new Set(batchA.map((item) => item.avatar)).size, 9);

  for (const item of batchA) {
    assert.ok(CHATS_LOCAL_AVATAR_POOL.includes(item.avatar));
    assert.equal(item.avatar, item.fallbackAvatar);
    assert.ok(item.name.startsWith(`${item.firstName} `));
  }
});

test('applyProfilesToChats preserves invariants, respects direct vs all scope, and syncs missed-call preview', () => {
  const identities = generateUsaGirlIdentities(9, 4242);

  // Direct-only scope leaves Group (id 5) and Community (id 8) untouched
  const directUpdated = applyProfilesToChats(CHAT_LIST, identities, 'direct');
  assert.equal(directUpdated.length, 9);
  assert.equal(directUpdated[4]?.id, 5);
  assert.equal(directUpdated[4]?.name, CHAT_LIST[4]?.name);
  assert.equal(directUpdated[4]?.avatar, CHAT_LIST[4]?.avatar);
  assert.equal(directUpdated[7]?.id, 8);
  assert.equal(directUpdated[7]?.name, CHAT_LIST[7]?.name);

  // Direct chat id 4 (Ahmed) gets new USA girl name, local fallbackAvatar, synced missed-call preview, and preserves isActive
  const chat4 = directUpdated.find((c) => c.id === 4);
  assert.ok(chat4);
  assert.notEqual(chat4.name, 'Ahmed Mahmoud HAmmad');
  assert.equal(chat4.isActive, true);
  assert.equal(chat4.chatCategory, 'direct');
  assert.ok(chat4.fallbackAvatar?.startsWith('/src/globalAsset/'));
  assert.equal(chat4.lastMsg, `You missed a call from ${chat4.name.split(' ')[0]}.`);

  // Non-missed-call URL preview on chat id 1 stays untouched
  const chat1 = directUpdated.find((c) => c.id === 1);
  assert.equal(chat1?.lastMsg, CHAT_LIST[0]?.lastMsg);

  // All scope transforms all 9 chats including group & community
  const allUpdated = applyProfilesToChats(CHAT_LIST, identities, 'all');
  assert.notEqual(allUpdated[4]?.name, CHAT_LIST[4]?.name);
  assert.notEqual(allUpdated[7]?.name, CHAT_LIST[7]?.name);
  assert.equal(allUpdated[4]?.chatCategory, 'group');
  assert.equal(allUpdated[7]?.chatCategory, 'community');

  // Switching scope back from 'all' to 'direct' restores group & community baseline identities
  const downgraded = applyProfilesToChats(
    allUpdated,
    generateUsaGirlIdentities(9, 5555),
    'direct'
  );
  assert.equal(downgraded[4]?.name, CHAT_LIST[4]?.name);
  assert.equal(downgraded[4]?.fallbackAvatar, undefined);
  assert.equal(downgraded[7]?.name, CHAT_LIST[7]?.name);
  assert.equal(downgraded[7]?.fallbackAvatar, undefined);
});

test('restoreDefaultChatProfiles restores baseline names/avatars while preserving user edits and mute state', () => {
  const identities = generateUsaGirlIdentities(9, 999);
  const transformed = applyProfilesToChats(CHAT_LIST, identities, 'all').map((chat) => {
    if (chat.id === 1) {
      return { ...chat, lastMsg: 'Hello from live user', isMuted: true };
    }
    if (chat.id === 4) {
      return { ...chat, isMuted: true };
    }
    return chat;
  });

  const restored = restoreDefaultChatProfiles(transformed);
  const chat1 = restored.find((c) => c.id === 1);
  const chat4 = restored.find((c) => c.id === 4);

  assert.equal(chat1?.name, 'Hesham Qarawi');
  assert.equal(chat1?.lastMsg, 'Hello from live user');
  assert.equal(chat1?.isMuted, true);
  assert.equal(chat1?.fallbackAvatar, undefined);

  assert.equal(chat4?.name, 'Ahmed Mahmoud HAmmad');
  assert.equal(chat4?.avatar, CHAT_LIST[3]?.avatar);
  assert.equal(chat4?.lastMsg, 'You missed a call from Ahmed.');
  assert.equal(chat4?.isMuted, true);
});

test('parseRandomUserResults validates HTTPS portraits, attaches local fallbackAvatar, and rejects bad payloads', () => {
  const validPayload = {
    results: [
      {
        name: { first: 'Chloe', last: 'Parker' },
        picture: { medium: 'https://randomuser.me/api/portraits/med/women/12.jpg' },
      },
      {
        // Unsafe non-https URL must be rejected
        name: { first: 'Unsafe', last: 'User' },
        picture: { medium: 'javascript:alert(1)' },
      },
      {
        // Missing last name must be rejected
        name: { first: 'OnlyFirst', last: '   ' },
        picture: { medium: 'https://randomuser.me/api/portraits/med/women/14.jpg' },
      },
      {
        // Falls back to picture.large if medium missing
        name: { first: 'Hannah', last: 'Brooks' },
        picture: { large: 'https://randomuser.me/api/portraits/women/22.jpg' },
      },
    ],
  };

  const parsed = parseRandomUserResults(validPayload, CHATS_LOCAL_AVATAR_POOL, 77);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0]?.name, 'Chloe Parker');
  assert.equal(
    parsed[0]?.avatar,
    'https://randomuser.me/api/portraits/med/women/12.jpg'
  );
  assert.ok(CHATS_LOCAL_AVATAR_POOL.includes(parsed[0]?.fallbackAvatar ?? ''));

  assert.equal(parsed[1]?.name, 'Hannah Brooks');
  assert.equal(
    parsed[1]?.avatar,
    'https://randomuser.me/api/portraits/women/22.jpg'
  );

  // Partial remote list pads cleanly with built-in identities without duplicate names
  const padded = mergeIdentitiesWithBuiltinFallback(parsed, 9, 77);
  assert.equal(padded.length, 9);
  assert.equal(new Set(padded.map((p) => p.name)).size, 9);
  assert.equal(padded[0]?.name, 'Chloe Parker');
  assert.equal(padded[1]?.name, 'Hannah Brooks');

  // Malformed payloads return empty array without throwing
  assert.deepEqual(parseRandomUserResults(null), []);
  assert.deepEqual(parseRandomUserResults({}), []);
  assert.deepEqual(parseRandomUserResults({ results: 'not-an-array' }), []);
  assert.equal(createDefaultProfileConfig().mode, 'default');
});
