import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CHAT_LIST,
  ChatItem,
  THREAD_ITEMS_BY_CHAT_ID,
  ThreadItem,
} from './src/data/mockChats';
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
} from './src/data/profileGenerator';
import {
  INITIAL_WORKSPACE_TASKS,
  WorkspaceTask,
  WorkspaceTaskStatus,
} from './src/core/config';
import {
  GLOBAL_APP_CONFIG,
  GlobalAppConfig,
  PartialGlobalAppConfig,
  resolveGlobalAppConfig,
  validateAppConfigPatch,
} from './src/App.Config';

export type ServerThreadItem = ThreadItem;

export interface ApiErrorBody {
  error: string;
  code: string;
}

export interface CreateApiAppOptions {
  fetchRandomUsers?: (count: number) => Promise<unknown>;
  randomUserTimeoutMs?: number;
  initialAppConfig?: PartialGlobalAppConfig;
}

const VALID_PROFILE_MODES = new Set<ProfileMode>(['default', 'auto', 'builtin']);
const VALID_PROFILE_SCOPES = new Set<ProfileScope>(['direct', 'all']);

async function fetchRandomUserApi(
  count: number,
  timeoutMs: number
): Promise<unknown> {
  const safeCount = Math.max(1, Math.min(Math.trunc(count), 25));
  const url = `https://randomuser.me/api/?results=${safeCount}&gender=female&nat=us&inc=name,picture`;
  const response = await fetch(url, {
    signal: AbortSignal.timeout(timeoutMs),
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`randomuser.me responded with HTTP ${response.status}`);
  }
  return response.json();
}

const NEXT_STATUS: Record<WorkspaceTaskStatus, WorkspaceTaskStatus> = {
  pending: 'in_progress',
  in_progress: 'done',
  done: 'pending',
};

function parsePositiveId(raw: string | string[] | undefined): number | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value || !/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

export function createApiApp(options: CreateApiAppOptions = {}) {
  const app = express();

  // In-memory state seeded deterministically from App.Config & baseline data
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
  const tasks: WorkspaceTask[] = INITIAL_WORKSPACE_TASKS.map((task) => ({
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

  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'messenger-clone-api',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/config', (_req: Request, res: Response) => {
    res.json({ config: appConfig });
  });

  app.patch('/api/config', (req: Request, res: Response) => {
    const validation = validateAppConfigPatch(req.body);
    if (!validation.ok) {
      res.status(400).json({
        error: validation.error,
        code: 'INVALID_APP_CONFIG',
      } satisfies ApiErrorBody);
      return;
    }
    appConfig = resolveGlobalAppConfig(validation.patch, appConfig);
    res.json({ config: appConfig });
  });

  app.get('/api/chats', (_req: Request, res: Response) => {
    const threadsByChatId: Record<number, ServerThreadItem[]> = {};
    for (const [id, items] of messagesByChatId.entries()) {
      threadsByChatId[id] = items;
    }
    res.json({ chats, threadsByChatId, profileConfig });
  });

  app.get('/api/chats/:id/messages', (req: Request, res: Response) => {
    const chatId = parsePositiveId(req.params.id);
    if (!chatId) {
      res.status(400).json({
        error: 'Invalid chat ID',
        code: 'INVALID_CHAT_ID',
      } satisfies ApiErrorBody);
      return;
    }

    const chat = chats.find((c) => c.id === chatId);
    if (!chat) {
      res.status(404).json({
        error: 'Chat not found',
        code: 'CHAT_NOT_FOUND',
      } satisfies ApiErrorBody);
      return;
    }

    res.json({
      chatId,
      items: messagesByChatId.get(chatId) ?? [],
    });
  });

  app.post('/api/chats/:id/messages', (req: Request, res: Response) => {
    const chatId = parsePositiveId(req.params.id);
    if (!chatId) {
      res.status(400).json({
        error: 'Invalid chat ID',
        code: 'INVALID_CHAT_ID',
      } satisfies ApiErrorBody);
      return;
    }

    const chat = chats.find((c) => c.id === chatId);
    if (!chat) {
      res.status(404).json({
        error: 'Chat not found',
        code: 'CHAT_NOT_FOUND',
      } satisfies ApiErrorBody);
      return;
    }

    const rawText =
      typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!rawText || rawText.length > 2000) {
      res.status(400).json({
        error: 'Message text must be between 1 and 2000 characters',
        code: 'INVALID_MESSAGE',
      } satisfies ApiErrorBody);
      return;
    }

    const existing = messagesByChatId.get(chatId) ?? [];
    const nextId = existing.reduce((max, item) => Math.max(max, item.id), 0) + 1;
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

    res.status(201).json({ item: newItem, chat });
  });

  app.patch('/api/chats/:id/read', (req: Request, res: Response) => {
    const chatId = parsePositiveId(req.params.id);
    if (!chatId) {
      res.status(400).json({
        error: 'Invalid chat ID',
        code: 'INVALID_CHAT_ID',
      } satisfies ApiErrorBody);
      return;
    }

    const chat = chats.find((c) => c.id === chatId);
    if (!chat) {
      res.status(404).json({
        error: 'Chat not found',
        code: 'CHAT_NOT_FOUND',
      } satisfies ApiErrorBody);
      return;
    }

    chat.isUnread = false;
    chat.hasBlueDot = false;
    res.json({ chat });
  });

  app.patch('/api/chats/:id/mute', (req: Request, res: Response) => {
    const chatId = parsePositiveId(req.params.id);
    if (!chatId) {
      res.status(400).json({
        error: 'Invalid chat ID',
        code: 'INVALID_CHAT_ID',
      } satisfies ApiErrorBody);
      return;
    }

    const chat = chats.find((c) => c.id === chatId);
    if (!chat) {
      res.status(404).json({
        error: 'Chat not found',
        code: 'CHAT_NOT_FOUND',
      } satisfies ApiErrorBody);
      return;
    }

    chat.isMuted = !chat.isMuted;
    res.json({ chat });
  });

  app.post('/api/chats/profiles', async (req: Request, res: Response) => {
    const rawMode = req.body?.mode;
    if (
      typeof rawMode !== 'string' ||
      !VALID_PROFILE_MODES.has(rawMode as ProfileMode)
    ) {
      res.status(400).json({
        error: 'Invalid profile mode. Expected default, auto, or builtin.',
        code: 'INVALID_PROFILE_MODE',
      } satisfies ApiErrorBody);
      return;
    }
    const mode = rawMode as ProfileMode;

    const rawScope = req.body?.scope ?? profileConfig.scope;
    if (
      typeof rawScope !== 'string' ||
      !VALID_PROFILE_SCOPES.has(rawScope as ProfileScope)
    ) {
      res.status(400).json({
        error: 'Invalid profile scope. Expected direct or all.',
        code: 'INVALID_PROFILE_SCOPE',
      } satisfies ApiErrorBody);
      return;
    }
    const scope = rawScope as ProfileScope;

    const hasExplicitSeed =
      typeof req.body?.seed === 'number' && Number.isFinite(req.body.seed);
    let resolvedSeed = hasExplicitSeed
      ? normalizeSeed(req.body.seed)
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
      res.json({ chats, profileConfig });
      return;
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
      res.json({ chats, profileConfig });
      return;
    }

    // Hybrid 'auto' mode: try live randomuser.me API first, seamlessly fall back to built-in generator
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
      // Handled gracefully by built-in fallback below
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
    res.json({ chats, profileConfig });
  });

  app.get('/api/workspace/tasks', (_req: Request, res: Response) => {
    res.json({ tasks });
  });

  app.post('/api/workspace/tasks', (req: Request, res: Response) => {
    const title =
      typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    if (!title || title.length > 200) {
      res.status(400).json({
        error: 'Task title must be between 1 and 200 characters',
        code: 'INVALID_TASK_TITLE',
      } satisfies ApiErrorBody);
      return;
    }

    let linkedChatId: number | undefined;
    if (req.body?.linkedChatId !== undefined && req.body.linkedChatId !== null) {
      const parsed = Number(req.body.linkedChatId);
      if (!Number.isSafeInteger(parsed) || parsed <= 0) {
        res.status(400).json({
          error: 'Invalid linkedChatId',
          code: 'INVALID_LINKED_CHAT_ID',
        } satisfies ApiErrorBody);
        return;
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
    res.status(201).json({ task: created });
  });

  app.patch('/api/workspace/tasks/:id', (req: Request, res: Response) => {
    const taskId = parsePositiveId(req.params.id);
    if (!taskId) {
      res.status(400).json({
        error: 'Invalid task ID',
        code: 'INVALID_TASK_ID',
      } satisfies ApiErrorBody);
      return;
    }

    const task = tasks.find((t) => t.id === taskId);
    if (!task) {
      res.status(404).json({
        error: 'Task not found',
        code: 'TASK_NOT_FOUND',
      } satisfies ApiErrorBody);
      return;
    }

    task.status = NEXT_STATUS[task.status];
    res.json({ task });
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({
      error: 'API route not found',
      code: 'NOT_FOUND',
    } satisfies ApiErrorBody);
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({
        error: 'Invalid JSON payload',
        code: 'INVALID_JSON',
      } satisfies ApiErrorBody);
      return;
    }
    res.status(500).json({
      error: 'Internal server error',
      code: 'INTERNAL_ERROR',
    } satisfies ApiErrorBody);
  });

  return app;
}

export async function startServer(port = Number(process.env.PORT) || 3000) {
  const app = createApiApp();
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const __dirname = path.dirname(fileURLToPath(import.meta.url));
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  return app.listen(port, '0.0.0.0', () => {
    console.log(`Messenger Clone server listening on http://0.0.0.0:${port}`);
  });
}

const isMainModule =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
