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

export type ServerThreadItem = ThreadItem;

export interface ApiErrorBody {
  error: string;
  code: string;
}

export type ApiStorageMode =
  | 'memory'
  | 'cloudflare-kv'
  | 'sqlite'
  | 'postgresql'
  | 'cloudflare-d1'
  | 'custom';

export interface ApiEngineStateSnapshot {
  appConfig: GlobalAppConfig;
  chats: ChatItem[];
  profileConfig: ProfileConfig;
  tasks: WorkspaceTask[];
  messagesByChatId: Record<number, ServerThreadItem[]>;
}

export interface ApiStatePersistence {
  load: () => Promise<Partial<ApiEngineStateSnapshot> | null>;
  save: (snapshot: ApiEngineStateSnapshot) => Promise<void>;
}

export interface CreateApiEngineOptions {
  fetchRandomUsers?: (count: number) => Promise<unknown>;
  randomUserTimeoutMs?: number;
  initialAppConfig?: PartialGlobalAppConfig;
  runtimeLabel?: string;
  storageLabel?: ApiStorageMode;
  persistence?: ApiStatePersistence;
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
const VALID_PROFILE_MODES = new Set<ProfileMode>(['default', 'auto', 'builtin']);
const VALID_PROFILE_SCOPES = new Set<ProfileScope>(['direct', 'all']);

const NEXT_STATUS: Record<WorkspaceTaskStatus, WorkspaceTaskStatus> = {
  pending: 'in_progress',
  in_progress: 'done',
  done: 'pending',
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function errorResponse(status: number, error: string, code: string): Response {
  return jsonResponse({ error, code } satisfies ApiErrorBody, status);
}

function parsePositiveId(raw: string | undefined): number | null {
  if (!raw || !/^\d+$/.test(raw)) return null;
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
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

async function readJsonBody(request: ApiIncomingRequest): Promise<ParsedJsonResult> {
  const declaredLength = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(declaredLength) && declaredLength > MAX_JSON_BODY_BYTES) {
    return {
      ok: false,
      response: errorResponse(
        413,
        'Request payload exceeds 100kb limit',
        'PAYLOAD_TOO_LARGE'
      ),
    };
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return {
      ok: false,
      response: errorResponse(400, 'Invalid JSON payload', 'INVALID_JSON'),
    };
  }

  if (new TextEncoder().encode(rawText).byteLength > MAX_JSON_BODY_BYTES) {
    return {
      ok: false,
      response: errorResponse(
        413,
        'Request payload exceeds 100kb limit',
        'PAYLOAD_TOO_LARGE'
      ),
    };
  }

  if (!rawText.trim()) {
    return { ok: true, value: {} };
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
      response: errorResponse(400, 'Invalid JSON payload', 'INVALID_JSON'),
    };
  }
}

/**
 * Runtime-agnostic Web Standard API engine shared by both the local Express
 * server (`server.ts`) and Cloudflare Pages Functions (`functions/api/[[path]].ts`).
 */
export function createApiEngine(
  options: CreateApiEngineOptions = {}
): ApiEngine {
  let appConfig: GlobalAppConfig = resolveGlobalAppConfig(
    options.initialAppConfig,
    GLOBAL_APP_CONFIG
  );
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

  function buildThreadsRecord(): Record<number, ServerThreadItem[]> {
    const threadsByChatId: Record<number, ServerThreadItem[]> = {};
    for (const [id, items] of messagesByChatId.entries()) {
      threadsByChatId[id] = items;
    }
    return threadsByChatId;
  }

  async function syncFromPersistence(): Promise<void> {
    if (!persistence) return;
    try {
      const snapshot = await persistence.load();
      if (!snapshot || typeof snapshot !== 'object') return;

      if (snapshot.appConfig && typeof snapshot.appConfig === 'object') {
        appConfig = resolveGlobalAppConfig(snapshot.appConfig, GLOBAL_APP_CONFIG);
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
      }
      if (Array.isArray(snapshot.tasks)) {
        tasks = snapshot.tasks.map((task) => ({ ...task }));
      }
      if (
        snapshot.messagesByChatId &&
        typeof snapshot.messagesByChatId === 'object' &&
        !Array.isArray(snapshot.messagesByChatId)
      ) {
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
    } catch {
      // Keep current in-memory baseline resilient if storage read fails
    }
  }

  async function persistState(): Promise<void> {
    if (!persistence) return;
    try {
      await persistence.save({
        appConfig,
        chats,
        profileConfig,
        tasks,
        messagesByChatId: buildThreadsRecord(),
      });
    } catch {
      // Preserve successful API response if storage write fails
    }
  }

  async function handleRequest(request: ApiIncomingRequest): Promise<Response> {
    try {
      const method = request.method.toUpperCase();
      const url = new URL(request.url);
      const pathname =
        url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname;

      if (method === 'OPTIONS' && pathname.startsWith('/api/')) {
        return new Response(null, {
          status: 204,
          headers: {
            Allow: 'GET, POST, PATCH, HEAD, OPTIONS',
            'Access-Control-Allow-Methods': 'GET, POST, PATCH, HEAD, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type',
            'Cache-Control': 'no-store',
          },
        });
      }

      if (method === 'HEAD' && pathname === '/api/health') {
        return new Response(null, {
          status: 200,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store',
          },
        });
      }

      if (method === 'GET' && pathname === '/api/health') {
        return jsonResponse({
          ok: true,
          service: 'messenger-clone-api',
          runtime: options.runtimeLabel ?? 'web-standard',
          storageMode: resolvedStorageMode,
          timestamp: new Date().toISOString(),
        });
      }

      await syncFromPersistence();

      if (pathname === '/api/config') {
        if (method === 'GET') {
          return jsonResponse({ config: appConfig });
        }
        if (method === 'PATCH') {
          const bodyRes = await readJsonBody(request);
          if (!bodyRes.ok) return bodyRes.response;
          const payload =
            '__nonObjectPayload' in bodyRes.value
              ? bodyRes.value.__nonObjectPayload
              : bodyRes.value;
          const validation = validateAppConfigPatch(payload);
          if (!validation.ok) {
            return errorResponse(400, validation.error, 'INVALID_APP_CONFIG');
          }
          appConfig = resolveGlobalAppConfig(validation.patch, appConfig);
          await persistState();
          return jsonResponse({ config: appConfig });
        }
      }

      if (method === 'GET' && pathname === '/api/chats') {
        return jsonResponse({
          chats,
          threadsByChatId: buildThreadsRecord(),
          profileConfig,
        });
      }

      if (method === 'POST' && pathname === '/api/chats/profiles') {
        const bodyRes = await readJsonBody(request);
        if (!bodyRes.ok) return bodyRes.response;
        const body = bodyRes.value;

        const rawMode = body.mode;
        if (
          typeof rawMode !== 'string' ||
          !VALID_PROFILE_MODES.has(rawMode as ProfileMode)
        ) {
          return errorResponse(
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
          return errorResponse(
            400,
            'Invalid profile scope. Expected direct or all.',
            'INVALID_PROFILE_SCOPE'
          );
        }
        const scope = rawScope as ProfileScope;

        const hasExplicitSeed =
          typeof body.seed === 'number' && Number.isFinite(body.seed);
        let resolvedSeed = hasExplicitSeed
          ? normalizeSeed(body.seed as number)
          : normalizeSeed(Date.now());
        if (!hasExplicitSeed && resolvedSeed === profileConfig.seed) {
          resolvedSeed = normalizeSeed(resolvedSeed + 1);
        }

        const updatedAt = new Date().toISOString();

        if (mode === 'default') {
          chats = restoreDefaultChatProfiles(chats, CHAT_LIST);
          profileConfig = {
            mode: 'default',
            scope,
            sourceUsed: 'baseline-default',
            seed: resolvedSeed,
            updatedAt,
          };
          await persistState();
          return jsonResponse({ chats, profileConfig });
        }

        const neededCount = chats.filter((chat) =>
          shouldTransformChat(chat, scope)
        ).length;

        if (mode === 'builtin') {
          const identities = generateUsaGirlIdentities(neededCount, resolvedSeed);
          chats = applyProfilesToChats(chats, identities, scope, CHAT_LIST);
          profileConfig = {
            mode: 'builtin',
            scope,
            sourceUsed: 'builtin-local',
            seed: resolvedSeed,
            updatedAt,
          };
          await persistState();
          return jsonResponse({ chats, profileConfig });
        }

        let identities = null;
        let sourceUsed: ProfileConfig['sourceUsed'] = 'builtin-fallback';
        try {
          const payload = await fetchRandomUsers(neededCount);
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

        chats = applyProfilesToChats(chats, identities, scope, CHAT_LIST);
        profileConfig = {
          mode: 'auto',
          scope,
          sourceUsed,
          seed: resolvedSeed,
          updatedAt,
        };
        await persistState();
        return jsonResponse({ chats, profileConfig });
      }

      const chatActionMatch = pathname.match(
        /^\/api\/chats\/([^/]+)\/(messages|read|mute)$/
      );
      if (chatActionMatch) {
        const [, rawId, action] = chatActionMatch;
        const chatId = parsePositiveId(rawId);

        if (action === 'messages' && (method === 'GET' || method === 'POST')) {
          if (!chatId) {
            return errorResponse(400, 'Invalid chat ID', 'INVALID_CHAT_ID');
          }
          const chat = chats.find((c) => c.id === chatId);
          if (!chat) {
            return errorResponse(404, 'Chat not found', 'CHAT_NOT_FOUND');
          }

          if (method === 'GET') {
            return jsonResponse({
              chatId,
              items: messagesByChatId.get(chatId) ?? [],
            });
          }

          const bodyRes = await readJsonBody(request);
          if (!bodyRes.ok) return bodyRes.response;
          const rawText =
            typeof bodyRes.value.text === 'string'
              ? bodyRes.value.text.trim()
              : '';
          if (!rawText || rawText.length > 2000) {
            return errorResponse(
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
          existing.push(newItem);
          messagesByChatId.set(chatId, existing);

          chat.lastMsg = rawText;
          chat.time = 'Just now';
          chat.isUnread = false;
          chat.hasBlueDot = false;
          chat.isMissedCall = false;

          await persistState();
          return jsonResponse({ item: newItem, chat }, 201);
        }

        if (action === 'read' && method === 'PATCH') {
          if (!chatId) {
            return errorResponse(400, 'Invalid chat ID', 'INVALID_CHAT_ID');
          }
          const chat = chats.find((c) => c.id === chatId);
          if (!chat) {
            return errorResponse(404, 'Chat not found', 'CHAT_NOT_FOUND');
          }
          chat.isUnread = false;
          chat.hasBlueDot = false;
          await persistState();
          return jsonResponse({ chat });
        }

        if (action === 'mute' && method === 'PATCH') {
          if (!chatId) {
            return errorResponse(400, 'Invalid chat ID', 'INVALID_CHAT_ID');
          }
          const chat = chats.find((c) => c.id === chatId);
          if (!chat) {
            return errorResponse(404, 'Chat not found', 'CHAT_NOT_FOUND');
          }
          chat.isMuted = !chat.isMuted;
          await persistState();
          return jsonResponse({ chat });
        }
      }

      if (pathname === '/api/workspace/tasks') {
        if (method === 'GET') {
          return jsonResponse({ tasks });
        }
        if (method === 'POST') {
          const bodyRes = await readJsonBody(request);
          if (!bodyRes.ok) return bodyRes.response;
          const body = bodyRes.value;

          const title =
            typeof body.title === 'string' ? body.title.trim() : '';
          if (!title || title.length > 200) {
            return errorResponse(
              400,
              'Task title must be between 1 and 200 characters',
              'INVALID_TASK_TITLE'
            );
          }

          let linkedChatId: number | undefined;
          if (body.linkedChatId !== undefined && body.linkedChatId !== null) {
            const parsed = Number(body.linkedChatId);
            if (!Number.isSafeInteger(parsed) || parsed <= 0) {
              return errorResponse(
                400,
                'Invalid linkedChatId',
                'INVALID_LINKED_CHAT_ID'
              );
            }
            linkedChatId = parsed;
          }

          const nextId = tasks.reduce((max, t) => Math.max(max, t.id), 0) + 1;
          const created: WorkspaceTask = {
            id: nextId,
            title,
            linkedChatId,
            status: 'pending',
            priority: 'normal',
          };
          tasks.unshift(created);
          await persistState();
          return jsonResponse({ task: created }, 201);
        }
      }

      const taskMatch = pathname.match(/^\/api\/workspace\/tasks\/([^/]+)$/);
      if (taskMatch && method === 'PATCH') {
        const taskId = parsePositiveId(taskMatch[1]);
        if (!taskId) {
          return errorResponse(400, 'Invalid task ID', 'INVALID_TASK_ID');
        }
        const task = tasks.find((t) => t.id === taskId);
        if (!task) {
          return errorResponse(404, 'Task not found', 'TASK_NOT_FOUND');
        }
        task.status = NEXT_STATUS[task.status];
        await persistState();
        return jsonResponse({ task });
      }

      return errorResponse(404, 'API route not found', 'NOT_FOUND');
    } catch {
      return errorResponse(500, 'Internal server error', 'INTERNAL_ERROR');
    }
  }

  return { handleRequest };
}
