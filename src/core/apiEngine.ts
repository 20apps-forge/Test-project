import {
  CHAT_LIST,
  ChatItem,
  THREAD_ITEMS_BY_CHAT_ID,
  ThreadItem,
} from '../data/mockChats';
import {
  ProfileConfig,
  ProfileMode,
  ProfileScope,
  applyProfilesToChats,
  createDefaultProfileConfig,
  generateUsaGirlIdentities,
  mergeIdentitiesWithBuiltinFallback,
  normalizeSeed,
  parseRandomUserResults,
  restoreDefaultChatProfiles,
  shouldTransformChat,
} from '../data/profileGenerator';
import {
  INITIAL_WORKSPACE_TASKS,
  WorkspaceTask,
  WorkspaceTaskStatus,
} from './config';
import {
  GLOBAL_APP_CONFIG,
  GlobalAppConfig,
  PartialGlobalAppConfig,
  resolveGlobalAppConfig,
  validateAppConfigPatch,
} from '../App.Config';
import {
  DEFAULT_PAGES_CONFIG,
  INSTALLED_ENTRY_PAGE_IDS,
  INSTALLED_TRG_PAGE_IDS,
  INSTALLED_TRG_ROUTE_IDS,
  PAGE_MANIFESTS,
} from '../generated/pages.manifest.gen';

export type ServerThreadItem = ThreadItem;
type WorkspaceTaskPriority = WorkspaceTask['priority'];

export interface ApiErrorBody {
  error: string;
  code: string;
}

export type ApiStorageMode =
  | 'memory'
  | 'cloudflare-kv'
  | 'cloudflare-r2'
  | 'sqlite'
  | 'postgresql'
  | 'cloudflare-d1'
  | 'cloudflare-d1+r2'
  | 'custom';

export interface ConfigHistoryEntry {
  id: string;
  savedAt: string;
  config: GlobalAppConfig;
}

export interface ApiEngineStateSnapshot {
  appConfig: GlobalAppConfig;
  configHistory?: ConfigHistoryEntry[];
  chats: ChatItem[];
  profileConfig: ProfileConfig;
  tasks: WorkspaceTask[];
  messagesByChatId: Record<number, ServerThreadItem[]>;
}

export interface ApiStatePersistence {
  load: () => Promise<Partial<ApiEngineStateSnapshot> | null>;
  save: (snapshot: ApiEngineStateSnapshot) => Promise<void>;
  ping?: () => Promise<boolean>;
}

export interface CreateApiEngineOptions {
  fetchRandomUsers?: (count: number) => Promise<unknown>;
  randomUserTimeoutMs?: number;
  initialAppConfig?: PartialGlobalAppConfig;
  runtimeLabel?: string;
  storageLabel?: ApiStorageMode;
  persistence?: ApiStatePersistence;
  apiAuthToken?: string;
  requireAuthForReads?: boolean;
  requireAdminAuth?: boolean;
  forceSyncOnRead?: boolean;
  corsOrigin?: string;
  rateLimitMaxMutatingPerMinute?: number;
  trustProxyHeaders?: boolean;
}

export interface ApiIncomingRequest {
  method: string;
  url: string;
  headers: {
    get: (name: string) => string | null;
  };
  text: () => Promise<string>;
}

export interface ApiEngine {
  handleRequest: (request: ApiIncomingRequest) => Promise<Response>;
}

const MAX_JSON_BODY_BYTES = 100 * 1024;
const MAX_MESSAGES_PER_CHAT = 500;
const MAX_WORKSPACE_TASKS = 500;
const DEFAULT_RATE_LIMIT_MAX_MUTATING_PER_MINUTE = 120;
const MAX_AUTH_FAILURES_PER_MINUTE_CAP = 30;
const MIN_AUTH_FAILURES_PER_MINUTE_FLOOR = 5;
const RATE_LIMIT_WINDOW_MS = 60_000;
const VALID_PROFILE_MODES = new Set<ProfileMode>(['default', 'auto', 'builtin']);
const VALID_PROFILE_SCOPES = new Set<ProfileScope>(['direct', 'all']);
const VALID_TASK_STATUSES = new Set<WorkspaceTaskStatus>([
  'pending',
  'in_progress',
  'done',
]);
const VALID_TASK_PRIORITIES = new Set<WorkspaceTaskPriority>(['normal', 'high']);

const NEXT_STATUS: Record<WorkspaceTaskStatus, WorkspaceTaskStatus> = {
  pending: 'in_progress',
  in_progress: 'done',
  done: 'pending',
};

export function resolveEffectiveCorsOrigin(
  rawCorsOrigin: string | undefined,
  apiAuthToken: string | undefined
): string {
  const expectedAuthToken = apiAuthToken?.trim() || '';
  const rawExplicitCorsOrigin = rawCorsOrigin?.trim() || '';
  // When API_AUTH_TOKEN is enabled, never allow wildcard '*' (strip '*' entries and fall back to same-origin)
  const explicitCorsOrigin = expectedAuthToken
    ? rawExplicitCorsOrigin
        .split(',')
        .map((entry) => entry.trim().replace(/\/+$/, ''))
        .filter((entry) => entry.length > 0 && entry !== '*')
        .join(',')
    : rawExplicitCorsOrigin;
  return explicitCorsOrigin || (expectedAuthToken ? '' : '*');
}

export function resolveCorsHeaders(
  configuredCorsOrigin: string,
  requestOrigin: string | null = null
): Record<string, string> {
  const entries = configuredCorsOrigin
    .split(',')
    .map((entry) => entry.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (entries.length === 0) {
    return {};
  }

  if (entries.includes('*')) {
    return {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, HEAD, OPTIONS',
      'Access-Control-Allow-Headers':
        'Content-Type, Authorization, X-Api-Key, If-Match',
    };
  }

  const normalizedRequestOrigin =
    requestOrigin?.trim().replace(/\/+$/, '') || '';
  let matchedOrigin = '';
  if (normalizedRequestOrigin) {
    if (entries.includes(normalizedRequestOrigin)) {
      matchedOrigin = normalizedRequestOrigin;
    }
  } else if (entries.length === 1) {
    matchedOrigin = entries[0];
  }

  if (!matchedOrigin) {
    return { Vary: 'Origin' };
  }

  return {
    'Access-Control-Allow-Origin': matchedOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, HEAD, OPTIONS',
    'Access-Control-Allow-Headers':
      'Content-Type, Authorization, X-Api-Key, If-Match',
    Vary: 'Origin',
  };
}

function jsonResponse(
  body: unknown,
  status = 200,
  corsHeaders: Record<string, string> = {},
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...corsHeaders,
      ...extraHeaders,
    },
  });
}

function errorResponse(
  status: number,
  error: string,
  code: string,
  corsHeaders: Record<string, string> = {}
): Response {
  return jsonResponse({ error, code } satisfies ApiErrorBody, status, corsHeaders);
}

function parsePositiveId(raw: string | undefined): number | null {
  if (!raw || !/^\d+$/.test(raw)) return null;
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function computeFnv1aHex(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

async function fetchRandomUserApi(
  count: number,
  timeoutMs: number
): Promise<unknown> {
  const safeCount = Math.max(1, Math.min(Math.trunc(count), 25));
  const url = `https://randomuser.me/api/?results=${safeCount}&gender=female&nat=us&inc=name,picture`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      throw new Error(`randomuser.me responded with HTTP ${response.status}`);
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

type ParsedJsonResult =
  | { ok: true; value: Record<string, unknown> }
  | { ok: false; response: Response };

async function readJsonBody(
  request: ApiIncomingRequest,
  corsHeaders: Record<string, string> = {}
): Promise<ParsedJsonResult> {
  const declaredLength = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(declaredLength) && declaredLength > MAX_JSON_BODY_BYTES) {
    return {
      ok: false,
      response: errorResponse(
        413,
        'Request payload exceeds 100kb limit',
        'PAYLOAD_TOO_LARGE',
        corsHeaders
      ),
    };
  }

  let rawText: string;
  try {
    const streamBody = (
      request as Request & { body?: ReadableStream<Uint8Array> | null }
    ).body;
    if (streamBody && typeof streamBody.getReader === 'function') {
      const reader = streamBody.getReader();
      const chunks: Uint8Array[] = [];
      let totalBytes = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value && value.byteLength > 0) {
          totalBytes += value.byteLength;
          if (totalBytes > MAX_JSON_BODY_BYTES) {
            try {
              await reader.cancel();
            } catch {
              // Ignore stream cancel errors on aborted oversized payloads
            }
            return {
              ok: false,
              response: errorResponse(
                413,
                'Request payload exceeds 100kb limit',
                'PAYLOAD_TOO_LARGE',
                corsHeaders
              ),
            };
          }
          chunks.push(value);
        }
      }
      const combined = new Uint8Array(totalBytes);
      let offset = 0;
      for (const chunk of chunks) {
        combined.set(chunk, offset);
        offset += chunk.byteLength;
      }
      rawText = new TextDecoder().decode(combined);
    } else {
      rawText = await request.text();
    }
  } catch {
    return {
      ok: false,
      response: errorResponse(400, 'Invalid JSON payload', 'INVALID_JSON', corsHeaders),
    };
  }

  if (new TextEncoder().encode(rawText).byteLength > MAX_JSON_BODY_BYTES) {
    return {
      ok: false,
      response: errorResponse(
        413,
        'Request payload exceeds 100kb limit',
        'PAYLOAD_TOO_LARGE',
        corsHeaders
      ),
    };
  }

  if (!rawText.trim()) {
    return { ok: true, value: {} };
  }

  const contentType = request.headers.get('content-type');
  if (
    !contentType ||
    !contentType.toLowerCase().includes('application/json')
  ) {
    return {
      ok: false,
      response: errorResponse(
        415,
        'Content-Type must be application/json',
        'UNSUPPORTED_MEDIA_TYPE',
        corsHeaders
      ),
    };
  }

  try {
    const parsed: unknown = JSON.parse(rawText);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return { ok: true, value: { __nonObjectPayload: parsed } };
    }
    return { ok: true, value: parsed as Record<string, unknown> };
  } catch {
    return {
      ok: false,
      response: errorResponse(400, 'Invalid JSON payload', 'INVALID_JSON', corsHeaders),
    };
  }
}

const authTextEncoder = new TextEncoder();

function timingSafeStringEqual(a: string, b: string): boolean {
  const aBytes = authTextEncoder.encode(a);
  const bBytes = authTextEncoder.encode(b);
  const maxLen = Math.max(aBytes.length, bBytes.length);
  let diff = aBytes.length ^ bBytes.length;
  for (let i = 0; i < maxLen; i += 1) {
    diff |= (aBytes[i] ?? 0) ^ (bBytes[i] ?? 0);
  }
  return diff === 0;
}

function extractClientIpKey(
  request: ApiIncomingRequest,
  trustProxyHeaders: boolean
): string {
  if (trustProxyHeaders) {
    const cfIp = request.headers.get('cf-connecting-ip')?.trim();
    if (cfIp) return cfIp;
    const xff = request.headers.get('x-forwarded-for');
    if (xff) {
      const first = xff.split(',')[0]?.trim();
      if (first) return first;
    }
    return 'local';
  }
  const serverClientIp = request.headers.get('x-messenger-client-ip')?.trim();
  if (serverClientIp) return serverClientIp;
  return 'local';
}

function extractProvidedAuthToken(request: ApiIncomingRequest): string | null {
  const authHeader = request.headers.get('authorization')?.trim();
  if (authHeader && /^bearer\s+/i.test(authHeader)) {
    return authHeader.replace(/^bearer\s+/i, '').trim();
  }
  const apiKeyHeader = request.headers.get('x-api-key')?.trim();
  if (apiKeyHeader) {
    return apiKeyHeader;
  }
  return null;
}

/**
 * Runtime-agnostic Web Standard API engine shared by both the local Express
 * server (`server.ts`) and Cloudflare Pages Functions (`functions/api/[[path]].ts`).
 */
export function createApiEngine(
  options: CreateApiEngineOptions = {}
): ApiEngine {
  const expectedAuthToken = options.apiAuthToken?.trim() || '';
  const corsOrigin = resolveEffectiveCorsOrigin(
    options.corsOrigin,
    expectedAuthToken
  );
  const trustProxyHeaders = Boolean(options.trustProxyHeaders);
  const maxMutatingPerMinute =
    typeof options.rateLimitMaxMutatingPerMinute === 'number' &&
    Number.isFinite(options.rateLimitMaxMutatingPerMinute) &&
    options.rateLimitMaxMutatingPerMinute > 0
      ? Math.trunc(options.rateLimitMaxMutatingPerMinute)
      : DEFAULT_RATE_LIMIT_MAX_MUTATING_PER_MINUTE;
  const maxAuthFailuresPerMinute = Math.min(
    Math.max(maxMutatingPerMinute, MIN_AUTH_FAILURES_PER_MINUTE_FLOOR),
    MAX_AUTH_FAILURES_PER_MINUTE_CAP
  );
  const mutatingTimestampsByIp = new Map<string, number[]>();
  const authFailureTimestampsByIp = new Map<string, number[]>();

  function pruneRateLimitMap(
    store: Map<string, number[]>,
    key: string,
    windowStart: number
  ): void {
    if (store.size >= 128) {
      for (const [entryKey, timestamps] of store.entries()) {
        const active = timestamps.filter((ts) => ts > windowStart);
        if (active.length === 0) {
          store.delete(entryKey);
        } else if (active.length !== timestamps.length) {
          store.set(entryKey, active);
        }
      }
    }
    if (store.size >= 512 && !store.has(key)) {
      const oldestKey = store.keys().next().value;
      if (typeof oldestKey === 'string') {
        store.delete(oldestKey);
      }
    }
  }

  function isRateLimited(request: ApiIncomingRequest): boolean {
    const now = Date.now();
    const key = extractClientIpKey(request, trustProxyHeaders);
    const windowStart = now - RATE_LIMIT_WINDOW_MS;
    const recent = (mutatingTimestampsByIp.get(key) ?? []).filter(
      (ts) => ts > windowStart
    );
    if (recent.length >= maxMutatingPerMinute) {
      mutatingTimestampsByIp.set(key, recent);
      return true;
    }
    recent.push(now);
    pruneRateLimitMap(mutatingTimestampsByIp, key, windowStart);
    mutatingTimestampsByIp.set(key, recent);
    return false;
  }

  function isAuthFailureRateLimited(request: ApiIncomingRequest): boolean {
    const now = Date.now();
    const key = extractClientIpKey(request, trustProxyHeaders);
    const windowStart = now - RATE_LIMIT_WINDOW_MS;
    const recent = (authFailureTimestampsByIp.get(key) ?? []).filter(
      (ts) => ts > windowStart
    );
    if (recent.length === 0) {
      authFailureTimestampsByIp.delete(key);
      return false;
    }
    authFailureTimestampsByIp.set(key, recent);
    return recent.length >= maxAuthFailuresPerMinute;
  }

  function recordAuthFailure(request: ApiIncomingRequest): boolean {
    const now = Date.now();
    const key = extractClientIpKey(request, trustProxyHeaders);
    const windowStart = now - RATE_LIMIT_WINDOW_MS;
    const recent = (authFailureTimestampsByIp.get(key) ?? []).filter(
      (ts) => ts > windowStart
    );
    if (recent.length >= maxAuthFailuresPerMinute) {
      authFailureTimestampsByIp.set(key, recent);
      return true;
    }
    recent.push(now);
    pruneRateLimitMap(authFailureTimestampsByIp, key, windowStart);
    authFailureTimestampsByIp.set(key, recent);
    return false;
  }

  const respondJsonWithCors = (
    corsHeaders: Record<string, string>,
    body: unknown,
    status = 200,
    extraHeaders: Record<string, string> = {}
  ) => jsonResponse(body, status, corsHeaders, extraHeaders);
  const respondErrorWithCors = (
    corsHeaders: Record<string, string>,
    status: number,
    error: string,
    code: string
  ) => errorResponse(status, error, code, corsHeaders);

  let appConfig: GlobalAppConfig = resolveGlobalAppConfig(
    options.initialAppConfig,
    GLOBAL_APP_CONFIG
  );
  let configHistory: ConfigHistoryEntry[] = [];

  function pushConfigHistory(prevConfigSnapshot: GlobalAppConfig): void {
    const entry: ConfigHistoryEntry = {
      id: `cfg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      savedAt: new Date().toISOString(),
      config: resolveGlobalAppConfig(prevConfigSnapshot, GLOBAL_APP_CONFIG),
    };
    configHistory = [entry, ...configHistory].slice(0, 10);
  }
  const fetchRandomUsers =
    options.fetchRandomUsers ??
    ((count: number) =>
      fetchRandomUserApi(
        count,
        options.randomUserTimeoutMs ?? appConfig.profiles.apiTimeoutMs
      ));

  let chats: ChatItem[] = CHAT_LIST.map((chat) => ({ ...chat }));
  let profileConfig: ProfileConfig = createDefaultProfileConfig();
  let tasks: WorkspaceTask[] = INITIAL_WORKSPACE_TASKS.map((task) => ({
    ...task,
  }));
  const messagesByChatId = new Map<number, ServerThreadItem[]>();
  for (const chat of chats) {
    const seeded = THREAD_ITEMS_BY_CHAT_ID[chat.id] ?? [];
    messagesByChatId.set(
      chat.id,
      seeded.map((item) => ({ ...item }))
    );
  }

  const persistence = options.persistence;
  const resolvedStorageMode: ApiStorageMode =
    options.storageLabel ?? (persistence ? 'custom' : 'memory');
  let hasHydratedFromPersistence = false;

  function buildThreadsRecord(): Record<number, ServerThreadItem[]> {
    const threadsByChatId: Record<number, ServerThreadItem[]> = {};
    for (const [id, items] of messagesByChatId.entries()) {
      threadsByChatId[id] = items;
    }
    return threadsByChatId;
  }

  let hasAppliedInitialConfiguredProfiles = false;
  let hasPersistedProfileConfig = false;

  interface PrefetchedRandomUsersResult {
    fetched: boolean;
    payload?: unknown;
    failed?: boolean;
  }

  async function prefetchAutoProfilesOutsideLock(
    scope: ProfileScope
  ): Promise<PrefetchedRandomUsersResult> {
    const neededCount = chats.filter((chat) =>
      shouldTransformChat(chat, scope)
    ).length;
    try {
      const payload = await fetchRandomUsers(
        neededCount > 0 ? neededCount : CHAT_LIST.length
      );
      return { fetched: true, payload };
    } catch {
      return { fetched: true, failed: true };
    }
  }

  async function applyProfileTransform(
    mode: ProfileMode,
    scope: ProfileScope,
    explicitSeed?: number,
    prefetched?: PrefetchedRandomUsersResult
  ): Promise<{ nextChats: ChatItem[]; nextProfileConfig: ProfileConfig }> {
    let resolvedSeed =
      typeof explicitSeed === 'number' && Number.isFinite(explicitSeed)
        ? normalizeSeed(explicitSeed)
        : normalizeSeed(Date.now());
    if (explicitSeed === undefined && resolvedSeed === profileConfig.seed) {
      resolvedSeed = normalizeSeed(resolvedSeed + 1);
    }

    const updatedAt = new Date().toISOString();

    if (mode === 'default') {
      return {
        nextChats: restoreDefaultChatProfiles(chats, CHAT_LIST),
        nextProfileConfig: {
          mode: 'default',
          scope,
          sourceUsed: 'baseline-default',
          seed: resolvedSeed,
          updatedAt,
        },
      };
    }

    const neededCount = chats.filter((chat) =>
      shouldTransformChat(chat, scope)
    ).length;

    if (mode === 'builtin') {
      const identities = generateUsaGirlIdentities(neededCount, resolvedSeed);
      return {
        nextChats: applyProfilesToChats(chats, identities, scope, CHAT_LIST),
        nextProfileConfig: {
          mode: 'builtin',
          scope,
          sourceUsed: 'builtin-local',
          seed: resolvedSeed,
          updatedAt,
        },
      };
    }

    let identities = null;
    let sourceUsed: ProfileConfig['sourceUsed'] = 'builtin-fallback';
    try {
      let payload: unknown = undefined;
      if (prefetched?.fetched) {
        if (prefetched.failed) {
          throw new Error('Prefetched randomuser.me lookup failed');
        }
        payload = prefetched.payload;
      } else {
        payload = await fetchRandomUsers(neededCount);
      }
      const parsed = parseRandomUserResults(payload, undefined, resolvedSeed);
      if (parsed.length > 0) {
        identities = mergeIdentitiesWithBuiltinFallback(
          parsed,
          neededCount,
          resolvedSeed
        );
        sourceUsed = 'randomuser-api';
      }
    } catch {
      // Handled cleanly by built-in fallback below
    }

    if (!identities) {
      identities = generateUsaGirlIdentities(neededCount, resolvedSeed);
      sourceUsed = 'builtin-fallback';
    }

    return {
      nextChats: applyProfilesToChats(chats, identities, scope, CHAT_LIST),
      nextProfileConfig: {
        mode: 'auto',
        scope,
        sourceUsed,
        seed: resolvedSeed,
        updatedAt,
      },
    };
  }

  async function syncProfilesAfterConfigRestore(
    prevConfigSnapshot: GlobalAppConfig,
    nextConfigSnapshot: GlobalAppConfig,
    prefetched?: PrefetchedRandomUsersResult
  ): Promise<void> {
    const profilesChanged =
      prevConfigSnapshot.profiles.defaultMode !==
        nextConfigSnapshot.profiles.defaultMode ||
      prevConfigSnapshot.profiles.defaultScope !==
        nextConfigSnapshot.profiles.defaultScope ||
      prevConfigSnapshot.profiles.randomizeOnReload !==
        nextConfigSnapshot.profiles.randomizeOnReload;
    if (!profilesChanged) {
      return;
    }
    hasAppliedInitialConfiguredProfiles = true;
    if (
      nextConfigSnapshot.profiles.randomizeOnReload ||
      nextConfigSnapshot.profiles.defaultMode === 'default'
    ) {
      chats = restoreDefaultChatProfiles(chats, CHAT_LIST);
      profileConfig = createDefaultProfileConfig();
      return;
    }
    const transformed = await applyProfileTransform(
      nextConfigSnapshot.profiles.defaultMode,
      nextConfigSnapshot.profiles.defaultScope,
      undefined,
      prefetched
    );
    chats = transformed.nextChats;
    profileConfig = transformed.nextProfileConfig;
  }

  async function syncFromPersistence(
    force = false,
    failClosed = false,
    corsHeaders: Record<string, string> = {}
  ): Promise<Response | null> {
    if (!persistence) return null;
    if (hasHydratedFromPersistence && !force) return null;
    try {
      const snapshot = await persistence.load();
      hasHydratedFromPersistence = true;
      if (!snapshot || typeof snapshot !== 'object') return null;

      if (snapshot.appConfig && typeof snapshot.appConfig === 'object') {
        appConfig = resolveGlobalAppConfig(
          snapshot.appConfig,
          GLOBAL_APP_CONFIG
        );
      }
      if (Array.isArray(snapshot.configHistory)) {
        configHistory = snapshot.configHistory
          .filter(
            (entry): entry is ConfigHistoryEntry =>
              Boolean(entry) &&
              typeof entry === 'object' &&
              typeof entry.id === 'string' &&
              typeof entry.savedAt === 'string' &&
              Boolean(entry.config) &&
              typeof entry.config === 'object'
          )
          .slice(0, 10)
          .map((entry) => ({
            id: entry.id,
            savedAt: entry.savedAt,
            config: resolveGlobalAppConfig(entry.config, GLOBAL_APP_CONFIG),
          }));
      }
      if (Array.isArray(snapshot.chats) && snapshot.chats.length > 0) {
        chats = snapshot.chats.map((chat) => ({ ...chat }));
      }
      if (
        snapshot.profileConfig &&
        typeof snapshot.profileConfig === 'object' &&
        VALID_PROFILE_MODES.has(snapshot.profileConfig.mode) &&
        VALID_PROFILE_SCOPES.has(snapshot.profileConfig.scope)
      ) {
        profileConfig = { ...snapshot.profileConfig };
        hasPersistedProfileConfig = true;
      }
      if (Array.isArray(snapshot.tasks)) {
        tasks = snapshot.tasks.map((task) => ({ ...task }));
      }
      if (
        snapshot.messagesByChatId &&
        typeof snapshot.messagesByChatId === 'object' &&
        !Array.isArray(snapshot.messagesByChatId)
      ) {
        messagesByChatId.clear();
        for (const [rawChatId, rawItems] of Object.entries(
          snapshot.messagesByChatId
        )) {
          const parsedChatId = parsePositiveId(rawChatId);
          if (parsedChatId && Array.isArray(rawItems)) {
            messagesByChatId.set(
              parsedChatId,
              rawItems.map((item) => ({ ...item }))
            );
          }
        }
      }
      return null;
    } catch {
      if (failClosed) {
        return respondErrorWithCors(
          corsHeaders,
          503,
          'Failed to sync latest state from active storage backend before writing',
          'STORAGE_WRITE_FAILED'
        );
      }
      // Keep current in-memory baseline resilient on read-only GETs if storage read fails
      return null;
    }
  }

  async function persistState(
    corsHeaders: Record<string, string> = {}
  ): Promise<Response | null> {
    if (!persistence) return null;
    try {
      await persistence.save({
        appConfig,
        configHistory,
        chats,
        profileConfig,
        tasks,
        messagesByChatId: buildThreadsRecord(),
      });
      hasHydratedFromPersistence = true;
      return null;
    } catch (err) {
      hasHydratedFromPersistence = false;
      const errCode =
        typeof err === 'object' && err !== null && 'code' in err
          ? (err as { code?: unknown }).code
          : undefined;
      if (errCode === 'KV_REVISION_CONFLICT') {
        const message =
          err instanceof Error && err.message
            ? err.message
            : 'State revision conflict detected; reload latest state and retry';
        return respondErrorWithCors(
          corsHeaders,
          409,
          message,
          'KV_REVISION_CONFLICT'
        );
      }
      return respondErrorWithCors(
        corsHeaders,
        503,
        'Failed to persist state to active storage backend',
        'STORAGE_WRITE_FAILED'
      );
    }
  }

  let mutationQueue: Promise<void> = Promise.resolve();

  function withMutationLock<T>(fn: () => Promise<T>): Promise<T> {
    const next = mutationQueue.then(fn, fn);
    mutationQueue = next.then(
      () => undefined,
      () => undefined
    );
    return next;
  }

  async function executeBusinessRoute(
    request: ApiIncomingRequest,
    method: string,
    pathname: string,
    isMutatingRequest: boolean,
    corsHeaders: Record<string, string>,
    routeContext?: {
      preloadedBody?: ParsedJsonResult;
      prefetchedRandomUsers?: PrefetchedRandomUsersResult;
      prefetchedInitialRandomUsers?: PrefetchedRandomUsersResult;
    }
  ): Promise<Response> {
    const respondJson = (
      body: unknown,
      status = 200,
      extraHeaders: Record<string, string> = {}
    ) => respondJsonWithCors(corsHeaders, body, status, extraHeaders);
    const respondError = (status: number, error: string, code: string) =>
      respondErrorWithCors(corsHeaders, status, error, code);

    const syncErr = await syncFromPersistence(
      isMutatingRequest || Boolean(options.forceSyncOnRead),
      isMutatingRequest,
      corsHeaders
    );
    if (syncErr) return syncErr;

    if (
      !hasAppliedInitialConfiguredProfiles &&
      !hasPersistedProfileConfig &&
      !appConfig.profiles.randomizeOnReload &&
      appConfig.profiles.defaultMode !== 'default'
    ) {
      hasAppliedInitialConfiguredProfiles = true;
      const transformed = await applyProfileTransform(
        appConfig.profiles.defaultMode,
        appConfig.profiles.defaultScope,
        undefined,
        routeContext?.prefetchedInitialRandomUsers
      );
      chats = transformed.nextChats;
      profileConfig = transformed.nextProfileConfig;
    } else {
      hasAppliedInitialConfiguredProfiles = true;
    }

    const respondCachedJson = (
      payload: unknown,
      etagPrefix: string,
      isAdminEndpoint = false
    ): Response => {
      const isPrivateRead =
        isAdminEndpoint ||
        Boolean(expectedAuthToken && options.requireAuthForReads);
      const cacheControl = isPrivateRead
        ? 'private, no-store'
        : 'public, max-age=0, must-revalidate';
      const varyHeader = isPrivateRead
        ? 'Origin, Authorization, X-Api-Key'
        : 'Origin';
      const etag = `"${etagPrefix}-${computeFnv1aHex(JSON.stringify(payload))}"`;
      const ifNoneMatch = request.headers.get('if-none-match');
      if (ifNoneMatch) {
        const tags = ifNoneMatch.split(',').map((t) => t.trim());
        if (
          tags.includes('*') ||
          tags.includes(etag) ||
          tags.includes(`W/${etag}`)
        ) {
          return new Response(null, {
            status: 304,
            headers: {
              ...corsHeaders,
              ETag: etag,
              'Cache-Control': cacheControl,
              Vary: varyHeader,
            },
          });
        }
      }
      return respondJson(payload, 200, {
        ETag: etag,
        'Cache-Control': cacheControl,
        Vary: varyHeader,
      });
    };

    if (pathname === '/api/config') {
      if (method === 'GET') {
        return respondCachedJson({ config: appConfig }, 'cfg');
      }
      if (method === 'PATCH') {
        return respondError(
          403,
          'Public config mutations are disabled; use /api/admin/config',
          'ADMIN_ONLY'
        );
      }
    }

    const getCurrentConfigRevision = (): string =>
      computeFnv1aHex(JSON.stringify(appConfig));

    const checkConfigRevisionConflict = (): Response | null => {
      const rawIfMatch = request.headers.get('if-match')?.trim() ?? '';
      if (!rawIfMatch || rawIfMatch === '*') {
        return null;
      }
      const unweakened = rawIfMatch.replace(/^W\//i, '').trim();
      const expectedRevision =
        unweakened.startsWith('"') &&
        unweakened.endsWith('"') &&
        unweakened.length >= 2
          ? unweakened.slice(1, -1).trim()
          : unweakened;
      const currentRevision = getCurrentConfigRevision();
      if (expectedRevision !== currentRevision) {
        return respondError(
          409,
          'Configuration was modified by another session. Refresh to load the latest config before saving.',
          'CONFIG_REVISION_CONFLICT'
        );
      }
      return null;
    };

    if (method === 'GET' && pathname === '/api/admin/config') {
      return respondCachedJson(
        {
          config: appConfig,
          chats,
          threadsByChatId: buildThreadsRecord(),
          profileConfig,
          configRevision: getCurrentConfigRevision(),
        },
        'admin-cfg',
        true
      );
    }

    if (method === 'PATCH' && pathname === '/api/admin/config') {
      const bodyRes =
        routeContext?.preloadedBody ??
        (await readJsonBody(request, corsHeaders));
      if (!bodyRes.ok) return bodyRes.response;
      const payload =
        '__nonObjectPayload' in bodyRes.value
          ? bodyRes.value.__nonObjectPayload
          : bodyRes.value;
      const validation = validateAppConfigPatch(payload);
      if (!validation.ok) {
        return respondError(400, validation.error, 'INVALID_APP_CONFIG');
      }
      if (
        validation.patch.site?.defaultChatId !== undefined &&
        !chats.some((c) => c.id === validation.patch.site!.defaultChatId)
      ) {
        return respondError(
          400,
          `Referenced site.defaultChatId (${validation.patch.site.defaultChatId}) does not exist in chats`,
          'INVALID_APP_CONFIG'
        );
      }
      const revisionConflictErr = checkConfigRevisionConflict();
      if (revisionConflictErr) return revisionConflictErr;

      const prevConfig = appConfig;
      const nextConfig = resolveGlobalAppConfig(validation.patch, appConfig);
      const patchedProfiles = validation.patch.profiles;
      const configUnchanged =
        JSON.stringify(nextConfig) === JSON.stringify(prevConfig);
      const profilesAlreadySynced =
        !patchedProfiles ||
        ((nextConfig.profiles.randomizeOnReload ||
          nextConfig.profiles.defaultMode === 'default')
          ? profileConfig.mode === 'default'
          : profileConfig.mode === nextConfig.profiles.defaultMode &&
            profileConfig.scope === nextConfig.profiles.defaultScope);
      if (configUnchanged && profilesAlreadySynced) {
        return respondJson({
          config: appConfig,
          chats,
          profileConfig,
          configRevision: getCurrentConfigRevision(),
          unchanged: true,
        });
      }

      const prevHistory = configHistory;
      const prevChats = chats;
      const prevProfileConfig = profileConfig;
      pushConfigHistory(prevConfig);
      appConfig = nextConfig;

      if (patchedProfiles) {
        hasAppliedInitialConfiguredProfiles = true;
        if (
          !appConfig.profiles.randomizeOnReload &&
          (patchedProfiles.defaultMode !== undefined ||
            patchedProfiles.defaultScope !== undefined ||
            patchedProfiles.randomizeOnReload === false)
        ) {
          const transformed = await applyProfileTransform(
            appConfig.profiles.defaultMode,
            appConfig.profiles.defaultScope,
            undefined,
            routeContext?.prefetchedRandomUsers
          );
          chats = transformed.nextChats;
          profileConfig = transformed.nextProfileConfig;
        } else if (patchedProfiles.randomizeOnReload === true) {
          chats = restoreDefaultChatProfiles(chats, CHAT_LIST);
          profileConfig = createDefaultProfileConfig();
        }
      }

      const persistErr = await persistState(corsHeaders);
      if (persistErr) {
        appConfig = prevConfig;
        configHistory = prevHistory;
        chats = prevChats;
        profileConfig = prevProfileConfig;
        return persistErr;
      }
      return respondJson({
        config: appConfig,
        chats,
        profileConfig,
        configRevision: getCurrentConfigRevision(),
      });
    }

    if (method === 'GET' && pathname === '/api/admin/config/history') {
      return respondJson({ history: configHistory });
    }

    if (method === 'POST' && pathname === '/api/admin/config/rollback') {
      const bodyRes =
        routeContext?.preloadedBody ??
        (await readJsonBody(request, corsHeaders));
      if (!bodyRes.ok) return bodyRes.response;
      if ('__nonObjectPayload' in bodyRes.value) {
        return respondError(
          400,
          'Rollback payload must be a JSON object',
          'INVALID_ROLLBACK_ID'
        );
      }
      const rawId =
        typeof bodyRes.value.id === 'string' ? bodyRes.value.id.trim() : '';
      if (!rawId) {
        return respondError(400, 'Rollback history id is required', 'INVALID_ROLLBACK_ID');
      }
      const targetEntry = configHistory.find((entry) => entry.id === rawId);
      if (!targetEntry) {
        return respondError(404, 'Config history snapshot not found', 'HISTORY_ENTRY_NOT_FOUND');
      }
      const revisionConflictErr = checkConfigRevisionConflict();
      if (revisionConflictErr) return revisionConflictErr;

      const prevConfig = appConfig;
      const prevHistory = configHistory;
      const prevChats = chats;
      const prevProfileConfig = profileConfig;
      pushConfigHistory(prevConfig);
      appConfig = resolveGlobalAppConfig(targetEntry.config, GLOBAL_APP_CONFIG);
      await syncProfilesAfterConfigRestore(
        prevConfig,
        appConfig,
        routeContext?.prefetchedRandomUsers
      );
      const persistErr = await persistState(corsHeaders);
      if (persistErr) {
        appConfig = prevConfig;
        configHistory = prevHistory;
        chats = prevChats;
        profileConfig = prevProfileConfig;
        return persistErr;
      }
      return respondJson({
        config: appConfig,
        chats,
        profileConfig,
        configRevision: getCurrentConfigRevision(),
        restoredFromId: targetEntry.id,
        history: configHistory,
      });
    }

    if (method === 'GET' && pathname === '/api/admin/schema') {
      return respondJson({
        manifests: PAGE_MANIFESTS,
        entryPageIds: INSTALLED_ENTRY_PAGE_IDS,
        trgPageIds: INSTALLED_TRG_PAGE_IDS,
        trgRouteIds: INSTALLED_TRG_ROUTE_IDS,
        defaultGlobalConfig: GLOBAL_APP_CONFIG,
        defaultPagesConfig: DEFAULT_PAGES_CONFIG,
      });
    }

    if (method === 'POST' && pathname === '/api/admin/config/reset') {
      const revisionConflictErr = checkConfigRevisionConflict();
      if (revisionConflictErr) return revisionConflictErr;

      const prevConfig = appConfig;
      const prevHistory = configHistory;
      const prevChats = chats;
      const prevProfileConfig = profileConfig;
      pushConfigHistory(prevConfig);
      appConfig = resolveGlobalAppConfig({}, GLOBAL_APP_CONFIG);
      await syncProfilesAfterConfigRestore(
        prevConfig,
        appConfig,
        routeContext?.prefetchedRandomUsers
      );
      const persistErr = await persistState(corsHeaders);
      if (persistErr) {
        appConfig = prevConfig;
        configHistory = prevHistory;
        chats = prevChats;
        profileConfig = prevProfileConfig;
        return persistErr;
      }
      return respondJson({
        config: appConfig,
        chats,
        profileConfig,
        configRevision: getCurrentConfigRevision(),
      });
    }

    const adminChatMatch = pathname.match(/^\/api\/admin\/chats\/([^/]+)$/);
    if (adminChatMatch && method === 'PATCH') {
      const chatId = parsePositiveId(adminChatMatch[1]);
      if (!chatId) {
        return respondError(400, 'Invalid chat ID', 'INVALID_CHAT_ID');
      }
      const chat = chats.find((c) => c.id === chatId);
      if (!chat) {
        return respondError(404, 'Chat not found', 'CHAT_NOT_FOUND');
      }
      const bodyRes = await readJsonBody(request, corsHeaders);
      if (!bodyRes.ok) return bodyRes.response;
      if ('__nonObjectPayload' in bodyRes.value) {
        return respondError(
          400,
          'Chat patch payload must be a JSON object',
          'INVALID_CHAT_PATCH'
        );
      }
      const body = bodyRes.value;
      const ALLOWED_CHAT_PATCH_KEYS = new Set([
        'name',
        'isUnread',
        'isMuted',
        'hasBlueDot',
      ]);
      for (const key of Object.keys(body)) {
        if (!ALLOWED_CHAT_PATCH_KEYS.has(key)) {
          return respondError(
            400,
            `Unknown chat patch field: "${key}"`,
            'INVALID_CHAT_PATCH'
          );
        }
      }

      let nextName: string | undefined;
      let nextUnread: boolean | undefined;
      let nextMuted: boolean | undefined;
      let nextBlueDot: boolean | undefined;
      let hasAnyField = false;

      if (body.name !== undefined) {
        if (typeof body.name !== 'string' || !body.name.trim() || body.name.trim().length > 120) {
          return respondError(
            400,
            'Chat name must be between 1 and 120 characters',
            'INVALID_CHAT_PATCH'
          );
        }
        nextName = body.name.trim();
        hasAnyField = true;
      }
      if (body.isUnread !== undefined) {
        if (typeof body.isUnread !== 'boolean') {
          return respondError(400, 'isUnread must be a boolean', 'INVALID_CHAT_PATCH');
        }
        nextUnread = body.isUnread;
        hasAnyField = true;
      }
      if (body.isMuted !== undefined) {
        if (typeof body.isMuted !== 'boolean') {
          return respondError(400, 'isMuted must be a boolean', 'INVALID_CHAT_PATCH');
        }
        nextMuted = body.isMuted;
        hasAnyField = true;
      }
      if (body.hasBlueDot !== undefined) {
        if (typeof body.hasBlueDot !== 'boolean') {
          return respondError(400, 'hasBlueDot must be a boolean', 'INVALID_CHAT_PATCH');
        }
        nextBlueDot = body.hasBlueDot;
        hasAnyField = true;
      }
      if (!hasAnyField) {
        return respondError(
          400,
          'At least one valid chat field (name, isUnread, isMuted, hasBlueDot) is required',
          'INVALID_CHAT_PATCH'
        );
      }

      const prevChatState = { ...chat };
      if (nextName !== undefined) {
        chat.name = nextName;
        if (
          chat.isMissedCall ||
          /^You missed a call from .+\.$/.test(chat.lastMsg)
        ) {
          chat.lastMsg = `You missed a call from ${nextName}.`;
        }
      }
      if (nextUnread !== undefined) chat.isUnread = nextUnread;
      if (nextMuted !== undefined) chat.isMuted = nextMuted;
      if (nextBlueDot !== undefined) chat.hasBlueDot = nextBlueDot;

      const persistErr = await persistState(corsHeaders);
      if (persistErr) {
        Object.assign(chat, prevChatState);
        return persistErr;
      }
      return respondJson({ chat });
    }

    const adminDeleteMsgMatch = pathname.match(
      /^\/api\/admin\/chats\/([^/]+)\/messages\/([^/]+)$/
    );
    if (adminDeleteMsgMatch && method === 'DELETE') {
      const chatId = parsePositiveId(adminDeleteMsgMatch[1]);
      if (!chatId) {
        return respondError(400, 'Invalid chat ID', 'INVALID_CHAT_ID');
      }
      const messageId = parsePositiveId(adminDeleteMsgMatch[2]);
      if (!messageId) {
        return respondError(400, 'Invalid message ID', 'INVALID_MESSAGE_ID');
      }
      const chat = chats.find((c) => c.id === chatId);
      if (!chat) {
        return respondError(404, 'Chat not found', 'CHAT_NOT_FOUND');
      }
      const existing = messagesByChatId.get(chatId) ?? [];
      const idx = existing.findIndex((m) => m.id === messageId);
      if (idx === -1) {
        return respondError(404, 'Message not found', 'MESSAGE_NOT_FOUND');
      }
      const prevItems = [...existing];
      const prevChatState = { ...chat };
      const nextItems = existing.filter((m) => m.id !== messageId);
      messagesByChatId.set(chatId, nextItems);

      const latestItem =
        nextItems.length > 0 ? nextItems[nextItems.length - 1] : undefined;
      if (
        latestItem?.kind === 'text' &&
        typeof latestItem.text === 'string' &&
        latestItem.text.trim().length > 0
      ) {
        chat.lastMsg = latestItem.text;
        chat.time = latestItem.time || '';
        chat.isMissedCall = false;
      } else if (latestItem?.kind === 'call') {
        chat.lastMsg = `You missed a call from ${chat.name}.`;
        chat.time = latestItem.time || '';
        chat.isMissedCall = true;
      } else {
        chat.lastMsg = 'No messages';
        chat.time = '';
        chat.isMissedCall = false;
      }

      const persistErr = await persistState(corsHeaders);
      if (persistErr) {
        messagesByChatId.set(chatId, prevItems);
        Object.assign(chat, prevChatState);
        return persistErr;
      }
      return respondJson({ deletedId: messageId, chat, items: nextItems });
    }

    if (method === 'GET' && pathname === '/api/chats') {
      return respondCachedJson(
        {
          chats,
          threadsByChatId: buildThreadsRecord(),
          profileConfig,
        },
        'chats'
      );
    }

    if (method === 'POST' && pathname === '/api/chats/profiles') {
      return respondError(
        403,
        'Public profile mutations are disabled; use /api/admin/chats/profiles',
        'ADMIN_ONLY'
      );
    }

    if (method === 'POST' && pathname === '/api/admin/chats/profiles') {
      const bodyRes =
        routeContext?.preloadedBody ??
        (await readJsonBody(request, corsHeaders));
      if (!bodyRes.ok) return bodyRes.response;
      if ('__nonObjectPayload' in bodyRes.value) {
        return respondError(
          400,
          'Request body must be a JSON object',
          'INVALID_JSON'
        );
      }
      const body = bodyRes.value;
      const ALLOWED_PROFILE_KEYS = new Set(['mode', 'scope', 'seed']);
      for (const key of Object.keys(body)) {
        if (!ALLOWED_PROFILE_KEYS.has(key)) {
          return respondError(
            400,
            `Unknown profile field: "${key}"`,
            'INVALID_PAYLOAD'
          );
        }
      }

      const rawMode = body.mode;
      if (
        typeof rawMode !== 'string' ||
        !VALID_PROFILE_MODES.has(rawMode as ProfileMode)
      ) {
        return respondError(
          400,
          'Invalid profile mode. Expected default, auto, or builtin.',
          'INVALID_PROFILE_MODE'
        );
      }
      const mode = rawMode as ProfileMode;

      const rawScope = body.scope ?? profileConfig.scope;
      if (
        typeof rawScope !== 'string' ||
        !VALID_PROFILE_SCOPES.has(rawScope as ProfileScope)
      ) {
        return respondError(
          400,
          'Invalid profile scope. Expected direct or all.',
          'INVALID_PROFILE_SCOPE'
        );
      }
      const scope = rawScope as ProfileScope;

      if (
        body.seed !== undefined &&
        (typeof body.seed !== 'number' || !Number.isSafeInteger(body.seed))
      ) {
        return respondError(
          400,
          'Invalid seed. Expected a safe integer.',
          'INVALID_SEED'
        );
      }
      const hasExplicitSeed = typeof body.seed === 'number';
      const prevChats = chats;
      const prevProfileConfig = profileConfig;
      hasAppliedInitialConfiguredProfiles = true;

      const transformed = await applyProfileTransform(
        mode,
        scope,
        hasExplicitSeed ? (body.seed as number) : undefined,
        routeContext?.prefetchedRandomUsers
      );
      chats = transformed.nextChats;
      profileConfig = transformed.nextProfileConfig;

      const persistErr = await persistState(corsHeaders);
      if (persistErr) {
        chats = prevChats;
        profileConfig = prevProfileConfig;
        return persistErr;
      }
      return respondJson({ chats, profileConfig });
    }

    const publicChatActionMatch = pathname.match(
      /^\/api\/chats\/([^/]+)\/(messages|read|mute)$/
    );
    if (publicChatActionMatch) {
      const [, rawId, action] = publicChatActionMatch;
      const chatId = parsePositiveId(rawId);

      if (action === 'messages' && method === 'GET') {
        if (!chatId) {
          return respondError(400, 'Invalid chat ID', 'INVALID_CHAT_ID');
        }
        const chat = chats.find((c) => c.id === chatId);
        if (!chat) {
          return respondError(404, 'Chat not found', 'CHAT_NOT_FOUND');
        }
        return respondCachedJson(
          {
            chatId,
            items: messagesByChatId.get(chatId) ?? [],
          },
          `msgs-${chatId}`
        );
      }

      if (
        (action === 'messages' && method === 'POST') ||
        ((action === 'read' || action === 'mute') && method === 'PATCH')
      ) {
        return respondError(
          403,
          'Public chat mutations are disabled; use /api/admin/chats/*',
          'ADMIN_ONLY'
        );
      }
    }

    const chatActionMatch = pathname.match(
      /^\/api\/admin\/chats\/([^/]+)\/(messages|read|mute)$/
    );
    if (chatActionMatch) {
      const [, rawId, action] = chatActionMatch;
      const chatId = parsePositiveId(rawId);

      if (action === 'messages' && (method === 'GET' || method === 'POST')) {
        if (!chatId) {
          return respondError(400, 'Invalid chat ID', 'INVALID_CHAT_ID');
        }
        const chat = chats.find((c) => c.id === chatId);
        if (!chat) {
          return respondError(404, 'Chat not found', 'CHAT_NOT_FOUND');
        }

        if (method === 'GET') {
          return respondCachedJson(
            {
              chatId,
              items: messagesByChatId.get(chatId) ?? [],
            },
            `admin-msgs-${chatId}`,
            true
          );
        }

        const bodyRes = await readJsonBody(request, corsHeaders);
        if (!bodyRes.ok) return bodyRes.response;
        if ('__nonObjectPayload' in bodyRes.value) {
          return respondError(
            400,
            'Request body must be a JSON object',
            'INVALID_JSON'
          );
        }
        const ALLOWED_MESSAGE_KEYS = new Set(['text']);
        for (const key of Object.keys(bodyRes.value)) {
          if (!ALLOWED_MESSAGE_KEYS.has(key)) {
            return respondError(
              400,
              `Unknown message field: "${key}"`,
              'INVALID_PAYLOAD'
            );
          }
        }
        const rawText =
          typeof bodyRes.value.text === 'string'
            ? bodyRes.value.text.trim()
            : '';
        if (!rawText || rawText.length > 2000) {
          return respondError(
            400,
            'Message text must be between 1 and 2000 characters',
            'INVALID_MESSAGE'
          );
        }

        const existing = messagesByChatId.get(chatId) ?? [];
        const nextId =
          existing.reduce((max, item) => Math.max(max, item.id), 0) + 1;
        const now = new Date();
        const time = now.toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
        });
        const date = `${now.getMonth() + 1}/${now.getDate()}/${String(
          now.getFullYear()
        ).slice(-2)}, ${time}`;

        const newItem: ServerThreadItem = {
          id: nextId,
          kind: 'text',
          date,
          time,
          text: rawText,
          sender: 'me',
        };
        const prevChatState = { ...chat };
        const prevItems = [...existing];
        const nextItems = [...existing, newItem];
        if (nextItems.length > MAX_MESSAGES_PER_CHAT) {
          nextItems.splice(0, nextItems.length - MAX_MESSAGES_PER_CHAT);
        }
        messagesByChatId.set(chatId, nextItems);

        chat.lastMsg = rawText;
        chat.time = 'Just now';
        chat.isUnread = false;
        chat.hasBlueDot = false;
        chat.isMissedCall = false;

        const persistErr = await persistState(corsHeaders);
        if (persistErr) {
          messagesByChatId.set(chatId, prevItems);
          Object.assign(chat, prevChatState);
          return persistErr;
        }
        return respondJson({ item: newItem, chat }, 201);
      }

      if (action === 'read' && method === 'PATCH') {
        if (!chatId) {
          return respondError(400, 'Invalid chat ID', 'INVALID_CHAT_ID');
        }
        const chat = chats.find((c) => c.id === chatId);
        if (!chat) {
          return respondError(404, 'Chat not found', 'CHAT_NOT_FOUND');
        }
        const prevUnread = chat.isUnread;
        const prevBlueDot = chat.hasBlueDot;
        chat.isUnread = false;
        chat.hasBlueDot = false;
        const persistErr = await persistState(corsHeaders);
        if (persistErr) {
          chat.isUnread = prevUnread;
          chat.hasBlueDot = prevBlueDot;
          return persistErr;
        }
        return respondJson({ chat });
      }

      if (action === 'mute' && method === 'PATCH') {
        if (!chatId) {
          return respondError(400, 'Invalid chat ID', 'INVALID_CHAT_ID');
        }
        const chat = chats.find((c) => c.id === chatId);
        if (!chat) {
          return respondError(404, 'Chat not found', 'CHAT_NOT_FOUND');
        }
        chat.isMuted = !chat.isMuted;
        const persistErr = await persistState(corsHeaders);
        if (persistErr) {
          chat.isMuted = !chat.isMuted;
          return persistErr;
        }
        return respondJson({ chat });
      }
    }

    if (
      pathname === '/api/workspace/tasks' ||
      /^\/api\/workspace\/tasks\/[^/]+$/.test(pathname)
    ) {
      return respondError(
        403,
        'Public workspace task routes are disabled; use /api/admin/tasks',
        'ADMIN_ONLY'
      );
    }

    if (pathname === '/api/admin/tasks') {
      if (method === 'GET') {
        return respondJson({ tasks });
      }
      if (method === 'POST') {
        const bodyRes = await readJsonBody(request, corsHeaders);
        if (!bodyRes.ok) return bodyRes.response;
        if ('__nonObjectPayload' in bodyRes.value) {
          return respondError(
            400,
            'Request body must be a JSON object',
            'INVALID_JSON'
          );
        }
        const body = bodyRes.value;
        const ALLOWED_TASK_CREATE_KEYS = new Set([
          'title',
          'details',
          'linkedChatId',
        ]);
        for (const key of Object.keys(body)) {
          if (!ALLOWED_TASK_CREATE_KEYS.has(key)) {
            return respondError(
              400,
              `Unknown task field: "${key}"`,
              'INVALID_PAYLOAD'
            );
          }
        }

        const title =
          typeof body.title === 'string' ? body.title.trim() : '';
        if (!title || title.length > 200) {
          return respondError(
            400,
            'Task title must be between 1 and 200 characters',
            'INVALID_TASK_TITLE'
          );
        }

        let details: string | undefined;
        if (body.details !== undefined && body.details !== null) {
          if (typeof body.details !== 'string') {
            return respondError(
              400,
              'Task details must be a string up to 2000 characters',
              'INVALID_TASK_DETAILS'
            );
          }
          const trimmedDetails = body.details.trim();
          if (trimmedDetails.length > 2000) {
            return respondError(
              400,
              'Task details must be at most 2000 characters',
              'INVALID_TASK_DETAILS'
            );
          }
          if (trimmedDetails.length > 0) {
            details = trimmedDetails;
          }
        }

        let linkedChatId: number | undefined;
        if (body.linkedChatId !== undefined && body.linkedChatId !== null) {
          const parsed = Number(body.linkedChatId);
          if (!Number.isSafeInteger(parsed) || parsed <= 0) {
            return respondError(
              400,
              'Invalid linkedChatId',
              'INVALID_LINKED_CHAT_ID'
            );
          }
          if (!chats.some((c) => c.id === parsed)) {
            return respondError(
              400,
              'Referenced linkedChatId does not exist',
              'INVALID_LINKED_CHAT_ID'
            );
          }
          linkedChatId = parsed;
        }

        const nextId = tasks.reduce((max, t) => Math.max(max, t.id), 0) + 1;
        const created: WorkspaceTask = {
          id: nextId,
          title,
          ...(details ? { details } : {}),
          linkedChatId,
          status: 'pending',
          priority: 'normal',
        };
        const prevTasks = [...tasks];
        tasks.unshift(created);
        if (tasks.length > MAX_WORKSPACE_TASKS) {
          tasks.length = MAX_WORKSPACE_TASKS;
        }
        const persistErr = await persistState(corsHeaders);
        if (persistErr) {
          tasks = prevTasks;
          return persistErr;
        }
        return respondJson({ task: created }, 201);
      }
    }

    const taskMatch = pathname.match(/^\/api\/admin\/tasks\/([^/]+)$/);
    if (taskMatch && (method === 'PATCH' || method === 'DELETE')) {
      const taskId = parsePositiveId(taskMatch[1]);
      if (!taskId) {
        return respondError(400, 'Invalid task ID', 'INVALID_TASK_ID');
      }

      if (method === 'DELETE') {
        const taskIndex = tasks.findIndex((t) => t.id === taskId);
        if (taskIndex === -1) {
          return respondError(404, 'Task not found', 'TASK_NOT_FOUND');
        }
        const [removed] = tasks.splice(taskIndex, 1);
        const persistErr = await persistState(corsHeaders);
        if (persistErr) {
          tasks.splice(taskIndex, 0, removed);
          return persistErr;
        }
        return respondJson({ deletedId: taskId, tasks });
      }

      const task = tasks.find((t) => t.id === taskId);
      if (!task) {
        return respondError(404, 'Task not found', 'TASK_NOT_FOUND');
      }

      const bodyRes = await readJsonBody(request, corsHeaders);
      if (!bodyRes.ok) return bodyRes.response;
      const body = bodyRes.value;
      if ('__nonObjectPayload' in body) {
        return respondError(
          400,
          'Task patch body must be a JSON object',
          'INVALID_TASK_PATCH'
        );
      }

      const prevSnapshot: WorkspaceTask = { ...task };
      const hadDetails = Object.prototype.hasOwnProperty.call(task, 'details');
      const patchKeys = Object.keys(body);

      if (patchKeys.length === 0) {
        task.status = NEXT_STATUS[task.status];
      } else {
        const ALLOWED_TASK_PATCH_KEYS = new Set([
          'title',
          'status',
          'priority',
          'details',
        ]);
        for (const key of patchKeys) {
          if (!ALLOWED_TASK_PATCH_KEYS.has(key)) {
            return respondError(
              400,
              `Unknown task patch field: "${key}"`,
              'INVALID_TASK_PATCH'
            );
          }
        }

        let nextTitle: string | undefined;
        let nextStatus: WorkspaceTaskStatus | undefined;
        let nextPriority: WorkspaceTaskPriority | undefined;
        let nextDetailsAction: 'keep' | 'set' | 'delete' = 'keep';
        let nextDetailsValue = '';

        if (body.title !== undefined) {
          const parsedTitle =
            typeof body.title === 'string' ? body.title.trim() : '';
          if (!parsedTitle || parsedTitle.length > 200) {
            return respondError(
              400,
              'Task title must be between 1 and 200 characters',
              'INVALID_TASK_TITLE'
            );
          }
          nextTitle = parsedTitle;
        }
        if (body.status !== undefined) {
          if (
            typeof body.status !== 'string' ||
            !VALID_TASK_STATUSES.has(body.status as WorkspaceTaskStatus)
          ) {
            return respondError(
              400,
              'Invalid task status',
              'INVALID_TASK_STATUS'
            );
          }
          nextStatus = body.status as WorkspaceTaskStatus;
        }
        if (body.priority !== undefined) {
          if (
            typeof body.priority !== 'string' ||
            !VALID_TASK_PRIORITIES.has(body.priority as WorkspaceTaskPriority)
          ) {
            return respondError(
              400,
              'Invalid task priority',
              'INVALID_TASK_PRIORITY'
            );
          }
          nextPriority = body.priority as WorkspaceTaskPriority;
        }
        if (body.details !== undefined) {
          if (body.details === null) {
            nextDetailsAction = 'delete';
          } else if (typeof body.details === 'string') {
            const trimmedDetails = body.details.trim();
            if (trimmedDetails.length > 2000) {
              return respondError(
                400,
                'Task details must be at most 2000 characters',
                'INVALID_TASK_DETAILS'
              );
            }
            if (trimmedDetails.length > 0) {
              nextDetailsAction = 'set';
              nextDetailsValue = trimmedDetails;
            } else {
              nextDetailsAction = 'delete';
            }
          } else {
            return respondError(
              400,
              'Task details must be a string up to 2000 characters',
              'INVALID_TASK_DETAILS'
            );
          }
        }

        // Apply staged mutations atomically only after ALL fields pass validation
        if (nextTitle !== undefined) {
          task.title = nextTitle;
        }
        if (nextStatus !== undefined) {
          task.status = nextStatus;
        }
        if (nextPriority !== undefined) {
          task.priority = nextPriority;
        }
        if (nextDetailsAction === 'set') {
          task.details = nextDetailsValue;
        } else if (nextDetailsAction === 'delete') {
          delete task.details;
        }
      }

      const persistErr = await persistState(corsHeaders);
      if (persistErr) {
        Object.assign(task, prevSnapshot);
        if (!hadDetails) {
          delete task.details;
        }
        return persistErr;
      }
      return respondJson({ task });
    }

    return respondError(404, 'API route not found', 'NOT_FOUND');
  }

  async function handleRequest(request: ApiIncomingRequest): Promise<Response> {
    const requestOrigin = request.headers?.get('origin') ?? null;
    const corsHeaders = resolveCorsHeaders(corsOrigin, requestOrigin);
    const respondJson = (
      body: unknown,
      status = 200,
      extraHeaders: Record<string, string> = {}
    ) => respondJsonWithCors(corsHeaders, body, status, extraHeaders);
    const respondError = (status: number, error: string, code: string) =>
      respondErrorWithCors(corsHeaders, status, error, code);

    try {
      const method = request.method.toUpperCase();
      const url = new URL(request.url);
      const pathname =
        url.pathname.length > 1
          ? url.pathname.replace(/\/+$/, '')
          : url.pathname;

      if (method === 'OPTIONS' && pathname.startsWith('/api/')) {
        return new Response(null, {
          status: 204,
          headers: {
            Allow: 'GET, POST, PATCH, DELETE, HEAD, OPTIONS',
            ...corsHeaders,
            'Cache-Control': 'no-store',
          },
        });
      }

      const checkStorageHealthyNonBlocking = async (): Promise<boolean> => {
        if (!persistence?.ping) return true;
        let timeoutId: ReturnType<typeof setTimeout> | undefined;
        try {
          return await Promise.race([
            Promise.resolve().then(() => persistence.ping!()),
            new Promise<boolean>((resolve) => {
              timeoutId = setTimeout(() => resolve(false), 3000);
            }),
          ]);
        } catch {
          return false;
        } finally {
          if (timeoutId !== undefined) {
            clearTimeout(timeoutId);
          }
        }
      };

      if (
        (method === 'HEAD' || method === 'GET') &&
        pathname === '/api/health'
      ) {
        const storageHealthy = await checkStorageHealthyNonBlocking();
        const status = storageHealthy ? 200 : 503;

        if (method === 'HEAD') {
          return new Response(null, {
            status,
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'Cache-Control': 'no-store',
              ...corsHeaders,
            },
          });
        }

        return respondJson(
          {
            ok: storageHealthy,
            service: 'messenger-clone-api',
            timestamp: new Date().toISOString(),
          },
          status
        );
      }

      const isMutatingRequest = method !== 'GET' && method !== 'HEAD';
      const isAdminRoute =
        pathname === '/api/admin' || pathname.startsWith('/api/admin/');
      if (isAdminRoute && options.requireAdminAuth && !expectedAuthToken) {
        return respondError(
          503,
          'Admin API is disabled until API_AUTH_TOKEN is configured',
          'ADMIN_AUTH_NOT_CONFIGURED'
        );
      }
      if (
        expectedAuthToken &&
        (isMutatingRequest || options.requireAuthForReads || isAdminRoute)
      ) {
        if (isAuthFailureRateLimited(request)) {
          return respondError(
            429,
            'Too many unauthorized requests. Please retry in a moment.',
            'RATE_LIMITED'
          );
        }
        const provided = extractProvidedAuthToken(request);
        if (!provided || !timingSafeStringEqual(provided, expectedAuthToken)) {
          if (recordAuthFailure(request)) {
            return respondError(
              429,
              'Too many unauthorized requests. Please retry in a moment.',
              'RATE_LIMITED'
            );
          }
          return respondError(
            401,
            isMutatingRequest
              ? 'Valid API authorization token required for mutating requests'
              : 'Valid API authorization token required',
            'UNAUTHORIZED'
          );
        }
      }
      if (
        (method === 'GET' || method === 'HEAD') &&
        pathname === '/api/admin/health'
      ) {
        const storageHealthy = await checkStorageHealthyNonBlocking();
        const status = storageHealthy ? 200 : 503;
        if (method === 'HEAD') {
          return new Response(null, {
            status,
            headers: {
              'Content-Type': 'application/json; charset=utf-8',
              'Cache-Control': 'no-store',
              ...corsHeaders,
            },
          });
        }
        return respondJson(
          {
            ok: storageHealthy,
            service: 'messenger-clone-api',
            runtime: options.runtimeLabel ?? 'web-standard',
            storageMode: resolvedStorageMode,
            storageHealthy,
            ...(storageHealthy
              ? {}
              : {
                  code: 'STORAGE_UNHEALTHY',
                  error: `Active storage backend (${resolvedStorageMode}) failed health check`,
                }),
            timestamp: new Date().toISOString(),
          },
          status
        );
      }
      if (isMutatingRequest) {
        if (isRateLimited(request)) {
          return respondError(
            429,
            'Too many mutating requests. Please retry in a moment.',
            'RATE_LIMITED'
          );
        }
        let preloadedBody: ParsedJsonResult | undefined;
        let prefetchedRandomUsers: PrefetchedRandomUsersResult | undefined;
        let prefetchedRandomUsersScope: ProfileScope | undefined;
        let prefetchedInitialRandomUsers:
          | PrefetchedRandomUsersResult
          | undefined;
        if (
          (method === 'POST' &&
            (pathname === '/api/admin/chats/profiles' ||
              pathname === '/api/admin/config/rollback')) ||
          (method === 'PATCH' && pathname === '/api/admin/config')
        ) {
          preloadedBody = await readJsonBody(request, corsHeaders);
          if (!preloadedBody.ok) {
            return preloadedBody.response;
          }
          if (!('__nonObjectPayload' in preloadedBody.value)) {
            const rawBody = preloadedBody.value;
            if (method === 'POST' && pathname === '/api/admin/chats/profiles') {
              const hasValidKeys = Object.keys(rawBody).every((k) =>
                k === 'mode' || k === 'scope' || k === 'seed'
              );
              const rawScope = rawBody.scope ?? profileConfig.scope;
              const validSeed =
                rawBody.seed === undefined ||
                (typeof rawBody.seed === 'number' &&
                  Number.isSafeInteger(rawBody.seed));
              if (
                hasValidKeys &&
                rawBody.mode === 'auto' &&
                typeof rawScope === 'string' &&
                VALID_PROFILE_SCOPES.has(rawScope as ProfileScope) &&
                validSeed
              ) {
                prefetchedRandomUsersScope = rawScope as ProfileScope;
                prefetchedRandomUsers = await prefetchAutoProfilesOutsideLock(
                  prefetchedRandomUsersScope
                );
              }
            } else if (method === 'PATCH' && pathname === '/api/admin/config') {
              const validation = validateAppConfigPatch(rawBody);
              if (validation.ok && validation.patch.profiles) {
                const nextMode =
                  validation.patch.profiles.defaultMode ??
                  appConfig.profiles.defaultMode;
                const nextRandomize =
                  validation.patch.profiles.randomizeOnReload ??
                  appConfig.profiles.randomizeOnReload;
                const triggersProfileSync =
                  validation.patch.profiles.defaultMode !== undefined ||
                  validation.patch.profiles.defaultScope !== undefined ||
                  validation.patch.profiles.randomizeOnReload === false;
                if (nextMode === 'auto' && !nextRandomize && triggersProfileSync) {
                  prefetchedRandomUsersScope =
                    validation.patch.profiles.defaultScope ??
                    appConfig.profiles.defaultScope;
                  prefetchedRandomUsers = await prefetchAutoProfilesOutsideLock(
                    prefetchedRandomUsersScope
                  );
                }
              }
            } else if (
              method === 'POST' &&
              pathname === '/api/admin/config/rollback' &&
              typeof rawBody.id === 'string'
            ) {
              const targetEntry = configHistory.find(
                (entry) => entry.id === rawBody.id?.toString().trim()
              );
              if (
                targetEntry &&
                targetEntry.config.profiles.defaultMode === 'auto' &&
                !targetEntry.config.profiles.randomizeOnReload
              ) {
                prefetchedRandomUsersScope =
                  targetEntry.config.profiles.defaultScope;
                prefetchedRandomUsers = await prefetchAutoProfilesOutsideLock(
                  prefetchedRandomUsersScope
                );
              }
            }
          }
        } else if (
          method === 'POST' &&
          pathname === '/api/admin/config/reset' &&
          GLOBAL_APP_CONFIG.profiles.defaultMode === 'auto' &&
          !GLOBAL_APP_CONFIG.profiles.randomizeOnReload
        ) {
          prefetchedRandomUsersScope = GLOBAL_APP_CONFIG.profiles.defaultScope;
          prefetchedRandomUsers = await prefetchAutoProfilesOutsideLock(
            prefetchedRandomUsersScope
          );
        }

        if (
          (!persistence || hasHydratedFromPersistence) &&
          !hasAppliedInitialConfiguredProfiles &&
          !hasPersistedProfileConfig &&
          !appConfig.profiles.randomizeOnReload &&
          appConfig.profiles.defaultMode === 'auto'
        ) {
          prefetchedInitialRandomUsers =
            prefetchedRandomUsers &&
            prefetchedRandomUsersScope === appConfig.profiles.defaultScope
              ? prefetchedRandomUsers
              : await prefetchAutoProfilesOutsideLock(
                  appConfig.profiles.defaultScope
                );
        }
        return await withMutationLock(() =>
          executeBusinessRoute(request, method, pathname, true, corsHeaders, {
            preloadedBody,
            prefetchedRandomUsers,
            prefetchedInitialRandomUsers,
          })
        );
      }
      if (
        persistence &&
        (!hasHydratedFromPersistence || Boolean(options.forceSyncOnRead))
      ) {
        return await withMutationLock(() =>
          executeBusinessRoute(request, method, pathname, false, corsHeaders)
        );
      }
      return await executeBusinessRoute(
        request,
        method,
        pathname,
        false,
        corsHeaders
      );
    } catch {
      return respondError(500, 'Internal server error', 'INTERNAL_ERROR');
    }
  }

  return { handleRequest };
}

