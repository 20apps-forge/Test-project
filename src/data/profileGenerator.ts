import { CHATS_LOCAL_AVATAR_POOL } from '../globalAsset/index';
import { CHAT_LIST, ChatItem } from './mockChats';

export type ProfileMode = 'default' | 'auto' | 'builtin';
export type ProfileScope = 'direct' | 'all';
export type ProfileSourceUsed =
  | 'baseline-default'
  | 'randomuser-api'
  | 'builtin-local'
  | 'builtin-fallback';

export interface ProfileConfig {
  mode: ProfileMode;
  scope: ProfileScope;
  sourceUsed: ProfileSourceUsed;
  seed: number;
  updatedAt: string;
}

export interface GeneratedProfileIdentity {
  name: string;
  firstName: string;
  avatar: string;
  fallbackAvatar: string;
}

export const USA_GIRL_FIRST_NAMES: readonly string[] = [
  'Emma', 'Olivia', 'Ava', 'Sophia', 'Isabella', 'Mia', 'Charlotte', 'Amelia', 'Harper', 'Evelyn',
  'Abigail', 'Emily', 'Ella', 'Elizabeth', 'Camila', 'Luna', 'Sofia', 'Avery', 'Mila', 'Aria',
  'Scarlett', 'Penelope', 'Layla', 'Chloe', 'Victoria', 'Madison', 'Eleanor', 'Grace', 'Nora', 'Riley',
  'Zoey', 'Hannah', 'Hazel', 'Lily', 'Ellie', 'Violet', 'Lillian', 'Zoe', 'Stella', 'Aurora',
  'Natalie', 'Emilia', 'Everly', 'Leah', 'Aubrey', 'Willow', 'Addison', 'Lucy', 'Audrey', 'Bella',
  'Nova', 'Brooklyn', 'Paisley', 'Savannah', 'Claire', 'Skylar', 'Isla', 'Genesis', 'Naomi', 'Elena',
  'Caroline', 'Eliana', 'Anna', 'Maya', 'Valentina', 'Ruby', 'Kennedy', 'Ivy', 'Ariana', 'Aaliyah',
  'Cora', 'Madelyn', 'Alice', 'Kinsley', 'Hailey', 'Gabriella', 'Allison', 'Gianna', 'Serenity', 'Samantha',
  'Sarah', 'Autumn', 'Quinn', 'Eva', 'Piper', 'Sophie', 'Sadie', 'Delilah', 'Josephine', 'Nevaeh',
  'Adeline', 'Arya', 'Emery', 'Lydia', 'Clara', 'Vivian', 'Madeline', 'Peyton', 'Julia', 'Ashley',
] as const;

export const USA_LAST_NAMES: readonly string[] = [
  'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Miller', 'Davis', 'Wilson', 'Anderson', 'Taylor',
  'Thomas', 'Moore', 'Jackson', 'Martin', 'Lee', 'Thompson', 'White', 'Harris', 'Clark', 'Lewis',
  'Robinson', 'Walker', 'Young', 'Allen', 'King', 'Wright', 'Scott', 'Green', 'Baker', 'Adams',
  'Nelson', 'Hill', 'Campbell', 'Mitchell', 'Roberts', 'Carter', 'Phillips', 'Evans', 'Turner', 'Parker',
  'Collins', 'Edwards', 'Stewart', 'Morris', 'Murphy', 'Cook', 'Rogers', 'Morgan', 'Peterson', 'Cooper',
  'Reed', 'Bailey', 'Bell', 'Kelly', 'Howard', 'Ward', 'Cox', 'Richardson', 'Wood', 'Watson',
  'Brooks', 'Bennett', 'Gray', 'James', 'Hughes', 'Price', 'Myers', 'Long', 'Foster', 'Sanders',
  'Ross', 'Powell', 'Sullivan', 'Russell', 'Jenkins', 'Perry', 'Butler', 'Barnes', 'Fisher', 'Henderson',
  'Coleman', 'Simmons', 'Patterson', 'Jordan', 'Reynolds', 'Hamilton', 'Graham', 'Wallace', 'Woods', 'Cole',
  'West', 'Hayes', 'Bryant', 'Gibson', 'Ellis', 'Stevens', 'Murray', 'Ford', 'Marshall', 'Owens',
] as const;

const MISSED_CALL_FROM_REGEX = /^You missed a call from .+\.$/;

export function createDefaultProfileConfig(): ProfileConfig {
  return {
    mode: 'default',
    scope: 'direct',
    sourceUsed: 'baseline-default',
    seed: 1,
    updatedAt: '',
  };
}

export function normalizeSeed(seed?: number): number {
  if (typeof seed === 'number' && Number.isFinite(seed)) {
    const normalized = Math.abs(Math.trunc(seed)) % 2147483647;
    return normalized === 0 ? 1 : normalized;
  }
  return Math.max(1, Date.now() % 2147483647);
}

/**
 * Deterministic PRNG (Mulberry32) so any seed yields reproducible shuffles.
 */
function createSeededRng(seed: number): () => number {
  let a = normalizeSeed(seed) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleCopy<T>(items: readonly T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function isSafeHttpsUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed.startsWith('https://')) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function cleanNameToken(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim();
}

export function generateUsaGirlIdentities(
  count: number,
  seed?: number,
  avatarPool: readonly string[] = CHATS_LOCAL_AVATAR_POOL
): GeneratedProfileIdentity[] {
  const safeCount = Math.max(0, Math.min(Math.trunc(count), 1000));
  if (safeCount === 0) return [];

  const rng = createSeededRng(normalizeSeed(seed));
  const shuffledFirst = shuffleCopy(USA_GIRL_FIRST_NAMES, rng);
  const shuffledLast = shuffleCopy(USA_LAST_NAMES, rng);
  const effectivePool = avatarPool.length > 0 ? shuffleCopy(avatarPool, rng) : [];

  const usedNames = new Set<string>();
  const identities: GeneratedProfileIdentity[] = [];
  let cursor = 0;

  while (identities.length < safeCount && cursor < shuffledFirst.length * shuffledLast.length) {
    const firstIdx = cursor % shuffledFirst.length;
    const lastIdx =
      (Math.floor(cursor / shuffledFirst.length) + firstIdx) % shuffledLast.length;
    const firstName = shuffledFirst[firstIdx];
    const lastName = shuffledLast[lastIdx];
    const fullName = `${firstName} ${lastName}`;
    cursor += 1;

    if (usedNames.has(fullName)) continue;
    usedNames.add(fullName);

    const localAvatar =
      effectivePool.length > 0
        ? effectivePool[identities.length % effectivePool.length]
        : '';

    identities.push({
      name: fullName,
      firstName,
      avatar: localAvatar,
      fallbackAvatar: localAvatar,
    });
  }

  return identities;
}

export function parseRandomUserResults(
  payload: unknown,
  avatarPool: readonly string[] = CHATS_LOCAL_AVATAR_POOL,
  seed?: number
): GeneratedProfileIdentity[] {
  if (!payload || typeof payload !== 'object') return [];
  const rawResults = (payload as { results?: unknown }).results;
  if (!Array.isArray(rawResults)) return [];

  const rng = createSeededRng(normalizeSeed(seed));
  const shuffledFallbacks =
    avatarPool.length > 0 ? shuffleCopy(avatarPool, rng) : [];

  const seenNames = new Set<string>();
  const parsed: GeneratedProfileIdentity[] = [];

  for (const entry of rawResults) {
    if (!entry || typeof entry !== 'object') continue;
    const record = entry as {
      name?: { first?: unknown; last?: unknown };
      picture?: { medium?: unknown; large?: unknown; thumbnail?: unknown };
    };

    const firstName = cleanNameToken(record.name?.first);
    const lastName = cleanNameToken(record.name?.last);
    if (!firstName || !lastName) continue;

    const fullName = `${firstName} ${lastName}`;
    if (seenNames.has(fullName)) continue;

    const candidateAvatar = isSafeHttpsUrl(record.picture?.medium)
      ? record.picture.medium.trim()
      : isSafeHttpsUrl(record.picture?.large)
        ? record.picture.large.trim()
        : null;

    if (!candidateAvatar) continue;

    const fallbackAvatar =
      shuffledFallbacks.length > 0
        ? shuffledFallbacks[parsed.length % shuffledFallbacks.length]
        : '';

    seenNames.add(fullName);
    parsed.push({
      name: fullName,
      firstName,
      avatar: candidateAvatar,
      fallbackAvatar,
    });
  }

  return parsed;
}

export function mergeIdentitiesWithBuiltinFallback(
  remoteIdentities: readonly GeneratedProfileIdentity[],
  neededCount: number,
  seed?: number,
  avatarPool: readonly string[] = CHATS_LOCAL_AVATAR_POOL
): GeneratedProfileIdentity[] {
  const safeCount = Math.max(0, Math.trunc(neededCount));
  if (remoteIdentities.length >= safeCount) {
    return remoteIdentities.slice(0, safeCount);
  }

  const usedNames = new Set(remoteIdentities.map((item) => item.name));
  const merged: GeneratedProfileIdentity[] = [...remoteIdentities];
  const extras = generateUsaGirlIdentities(
    safeCount + remoteIdentities.length + 5,
    seed,
    avatarPool
  );

  for (const extra of extras) {
    if (merged.length >= safeCount) break;
    if (usedNames.has(extra.name)) continue;
    usedNames.add(extra.name);
    merged.push(extra);
  }

  return merged;
}

export function shouldTransformChat(chat: ChatItem, scope: ProfileScope): boolean {
  if (scope === 'all') return true;
  return (chat.chatCategory ?? 'direct') === 'direct';
}

export function applyProfilesToChats(
  chats: readonly ChatItem[],
  identities: readonly GeneratedProfileIdentity[],
  scope: ProfileScope = 'direct',
  baselineChats: readonly ChatItem[] = CHAT_LIST
): ChatItem[] {
  const baselineById = new Map<number, ChatItem>();
  for (const item of baselineChats) {
    baselineById.set(item.id, item);
  }

  let identityIndex = 0;
  return chats.map((chat) => {
    if (!shouldTransformChat(chat, scope)) {
      const base = baselineById.get(chat.id);
      if (!base) {
        return { ...chat, fallbackAvatar: undefined };
      }
      const restoredLastMsg =
        MISSED_CALL_FROM_REGEX.test(chat.lastMsg) &&
        MISSED_CALL_FROM_REGEX.test(base.lastMsg)
          ? base.lastMsg
          : chat.lastMsg;
      return {
        ...chat,
        name: base.name,
        avatar: base.avatar,
        fallbackAvatar: undefined,
        lastMsg: restoredLastMsg,
      };
    }
    const identity = identities[identityIndex];
    if (!identity) {
      return { ...chat };
    }
    identityIndex += 1;

    const updatedLastMsg = MISSED_CALL_FROM_REGEX.test(chat.lastMsg)
      ? `You missed a call from ${identity.firstName}.`
      : chat.lastMsg;

    return {
      ...chat,
      name: identity.name,
      avatar: identity.avatar,
      fallbackAvatar: identity.fallbackAvatar || undefined,
      lastMsg: updatedLastMsg,
    };
  });
}

export function restoreDefaultChatProfiles(
  currentChats: readonly ChatItem[],
  baselineChats: readonly ChatItem[] = CHAT_LIST
): ChatItem[] {
  const baselineById = new Map<number, ChatItem>();
  for (const item of baselineChats) {
    baselineById.set(item.id, item);
  }

  return currentChats.map((chat) => {
    const base = baselineById.get(chat.id);
    if (!base) {
      return { ...chat, fallbackAvatar: undefined };
    }

    const restoredLastMsg =
      MISSED_CALL_FROM_REGEX.test(chat.lastMsg) &&
      MISSED_CALL_FROM_REGEX.test(base.lastMsg)
        ? base.lastMsg
        : chat.lastMsg;

    return {
      ...chat,
      name: base.name,
      avatar: base.avatar,
      fallbackAvatar: undefined,
      lastMsg: restoredLastMsg,
    };
  });
}
