import type { Database } from 'db0';
import {
  ENTRY_PAGE_IDS,
  GLOBAL_APP_CONFIG,
  PartialAppPagesConfig,
  PartialGlobalAppConfig,
  resolveGlobalAppConfig,
} from '../../App.Config';
import type { ChatCategory, ChatItem, ThreadItem } from '../../data/mockChats';
import type {
  ProfileConfig,
  ProfileMode,
  ProfileScope,
  ProfileSourceUsed,
} from '../../data/profileGenerator';
import type {
  ApiEngineStateSnapshot,
  ApiStatePersistence,
} from '../apiEngine';
import type { WorkspaceTask, WorkspaceTaskStatus } from '../config';
import {
  APP_CONFIG_SECTION_KEYS,
  SCHEMA_STATEMENTS,
  SqlDialect,
} from './schema';

const VALID_ENTRY_PAGE_ID_SET = new Set<string>(Object.values(ENTRY_PAGE_IDS));
const VALID_CHAT_CATEGORIES = new Set<ChatCategory>([
  'direct',
  'group',
  'community',
]);
const VALID_TASK_STATUSES = new Set<WorkspaceTaskStatus>([
  'pending',
  'in_progress',
  'done',
]);
const VALID_TASK_PRIORITIES = new Set<WorkspaceTask['priority']>([
  'high',
  'normal',
]);
const VALID_PROFILE_MODES = new Set<ProfileMode>(['default', 'auto', 'builtin']);
const VALID_PROFILE_SCOPES = new Set<ProfileScope>(['direct', 'all']);
const VALID_PROFILE_SOURCES = new Set<ProfileSourceUsed>([
  'baseline-default',
  'randomuser-api',
  'builtin-local',
  'builtin-fallback',
]);

function safeJsonParseObject(raw: unknown): Record<string, unknown> | null {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return null;
    }
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}

function toBoolFlag(value: unknown): boolean {
  return value === 1 || value === true || value === '1' || value === 'true';
}

function toIntFlag(value: boolean | undefined): number {
  return value ? 1 : 0;
}

function toSafeNumber(value: unknown, fallback = 0): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function toSafePositiveInt(value: unknown): number | null {
  const n = toSafeNumber(value, 0);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

function toOptionalString(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

function resolvePageGroup(pageId: string): 'entry' | 'trg' {
  return VALID_ENTRY_PAGE_ID_SET.has(pageId) ? 'entry' : 'trg';
}

export interface SqlStateStoreOptions {
  dialect?: SqlDialect;
}

/**
 * Shared `db0` multi-database persistence store implementing `ApiStatePersistence`.
 * Pure runtime-agnostic SQL (zero `node:` imports): works identically over
 * Node.js (`node:sqlite`, `pg`, `neon`) and Cloudflare Edge (`D1`, `neon`).
 */
export function createSqlStateStore(
  db: Database,
  options: SqlStateStoreOptions = {}
): ApiStatePersistence {
  const _dialect: SqlDialect =
    options.dialect ?? (db.dialect === 'postgresql' ? 'postgresql' : 'sqlite');
  void _dialect;

  let schemaReadyPromise: Promise<void> | null = null;
  let writeQueue: Promise<void> = Promise.resolve();

  async function ensureSchema(): Promise<void> {
    if (!schemaReadyPromise) {
      schemaReadyPromise = (async () => {
        for (const statement of SCHEMA_STATEMENTS) {
          await db.exec(statement);
        }
      })().catch((err) => {
        schemaReadyPromise = null;
        throw err;
      });
    }
    return schemaReadyPromise;
  }

  async function load(): Promise<Partial<ApiEngineStateSnapshot> | null> {
    try {
      await ensureSchema();

      const [
        appConfigRes,
        pageConfigsRes,
        chatsRes,
        messagesRes,
        tasksRes,
        profileRes,
      ] = await Promise.all([
        db.sql`SELECT key, schema_version, value_json FROM app_config`,
        db.sql`SELECT page_id, schema_version, config_json FROM page_configs`,
        db.sql`SELECT id, name, avatar, fallback_avatar, last_msg, time, has_blue_dot, is_unread, is_muted, is_missed_call, chat_category, is_active FROM chats ORDER BY sort_order ASC, id ASC`,
        db.sql`SELECT id, chat_id, kind, date, time, text, sender FROM chat_messages ORDER BY chat_id ASC, id ASC`,
        db.sql`SELECT id, title, linked_chat_id, status, priority FROM workspace_tasks ORDER BY sort_order ASC, id DESC`,
        db.sql`SELECT id, mode, scope, source_used, seed, updated_at FROM profile_state WHERE id = 1`,
      ]);

      const appConfigRows = appConfigRes.rows ?? [];
      const pageConfigRows = pageConfigsRes.rows ?? [];
      const chatRows = chatsRes.rows ?? [];
      const messageRows = messagesRes.rows ?? [];
      const taskRows = tasksRes.rows ?? [];
      const profileRows = profileRes.rows ?? [];

      if (
        appConfigRows.length === 0 &&
        pageConfigRows.length === 0 &&
        chatRows.length === 0 &&
        messageRows.length === 0 &&
        taskRows.length === 0 &&
        profileRows.length === 0
      ) {
        return null;
      }

      const snapshot: Partial<ApiEngineStateSnapshot> = {};

      if (appConfigRows.length > 0 || pageConfigRows.length > 0) {
        const partialConfig: Record<string, unknown> = {};
        for (const row of appConfigRows) {
          const key = typeof row.key === 'string' ? row.key : '';
          if (
            !APP_CONFIG_SECTION_KEYS.includes(
              key as (typeof APP_CONFIG_SECTION_KEYS)[number]
            )
          ) {
            continue;
          }
          const parsed = safeJsonParseObject(row.value_json);
          if (parsed) {
            partialConfig[key] = parsed;
          }
        }

        if (pageConfigRows.length > 0) {
          const pagesPatch: Record<string, unknown> = {};
          for (const row of pageConfigRows) {
            const pageId = typeof row.page_id === 'string' ? row.page_id : '';
            if (!pageId) continue;
            const parsed = safeJsonParseObject(row.config_json);
            if (parsed) {
              pagesPatch[pageId] = parsed;
            }
          }
          if (Object.keys(pagesPatch).length > 0) {
            partialConfig.pages = pagesPatch as PartialAppPagesConfig;
          }
        }

        snapshot.appConfig = resolveGlobalAppConfig(
          partialConfig as PartialGlobalAppConfig,
          GLOBAL_APP_CONFIG
        );
      }

      if (chatRows.length > 0) {
        const hydratedChats: ChatItem[] = [];
        for (const row of chatRows) {
          const id = toSafePositiveInt(row.id);
          if (!id || typeof row.name !== 'string') continue;
          const rawCategory =
            typeof row.chat_category === 'string' ? row.chat_category : 'direct';
          const chatCategory: ChatCategory = VALID_CHAT_CATEGORIES.has(
            rawCategory as ChatCategory
          )
            ? (rawCategory as ChatCategory)
            : 'direct';

          hydratedChats.push({
            id,
            name: row.name,
            avatar: typeof row.avatar === 'string' ? row.avatar : '',
            fallbackAvatar: toOptionalString(row.fallback_avatar),
            lastMsg: typeof row.last_msg === 'string' ? row.last_msg : '',
            time: typeof row.time === 'string' ? row.time : '',
            isUnread: toBoolFlag(row.is_unread),
            chatCategory,
            isActive: toBoolFlag(row.is_active) || undefined,
            isMissedCall: toBoolFlag(row.is_missed_call) || undefined,
            hasBlueDot: toBoolFlag(row.has_blue_dot) || undefined,
            isMuted: toBoolFlag(row.is_muted) || undefined,
          });
        }
        if (hydratedChats.length > 0) {
          snapshot.chats = hydratedChats;
        }
      }

      if (messageRows.length > 0) {
        const byChat: Record<number, ThreadItem[]> = {};
        for (const row of messageRows) {
          const id = toSafePositiveInt(row.id);
          const chatId = toSafePositiveInt(row.chat_id);
          if (!id || !chatId) continue;
          const kind: ThreadItem['kind'] = row.kind === 'call' ? 'call' : 'text';
          const sender =
            row.sender === 'me' || row.sender === 'them'
              ? row.sender
              : undefined;
          const item: ThreadItem = {
            id,
            kind,
            date: typeof row.date === 'string' ? row.date : '',
            time: typeof row.time === 'string' ? row.time : '',
            text: toOptionalString(row.text),
            sender,
          };
          if (!byChat[chatId]) byChat[chatId] = [];
          byChat[chatId].push(item);
        }
        if (Object.keys(byChat).length > 0) {
          snapshot.messagesByChatId = byChat;
        }
      }

      if (taskRows.length > 0) {
        const hydratedTasks: WorkspaceTask[] = [];
        for (const row of taskRows) {
          const id = toSafePositiveInt(row.id);
          if (!id || typeof row.title !== 'string') continue;
          const rawStatus =
            typeof row.status === 'string' ? row.status : 'pending';
          const rawPriority =
            typeof row.priority === 'string' ? row.priority : 'normal';
          const linkedChatId = toSafePositiveInt(row.linked_chat_id) ?? undefined;
          hydratedTasks.push({
            id,
            title: row.title,
            linkedChatId,
            status: VALID_TASK_STATUSES.has(rawStatus as WorkspaceTaskStatus)
              ? (rawStatus as WorkspaceTaskStatus)
              : 'pending',
            priority: VALID_TASK_PRIORITIES.has(
              rawPriority as WorkspaceTask['priority']
            )
              ? (rawPriority as WorkspaceTask['priority'])
              : 'normal',
          });
        }
        snapshot.tasks = hydratedTasks;
      }

      if (profileRows.length > 0) {
        const row = profileRows[0];
        const mode = typeof row.mode === 'string' ? row.mode : '';
        const scope = typeof row.scope === 'string' ? row.scope : '';
        const sourceUsed =
          typeof row.source_used === 'string' ? row.source_used : '';
        if (
          VALID_PROFILE_MODES.has(mode as ProfileMode) &&
          VALID_PROFILE_SCOPES.has(scope as ProfileScope) &&
          VALID_PROFILE_SOURCES.has(sourceUsed as ProfileSourceUsed)
        ) {
          const parsedProfile: ProfileConfig = {
            mode: mode as ProfileMode,
            scope: scope as ProfileScope,
            sourceUsed: sourceUsed as ProfileSourceUsed,
            seed: Math.max(0, Math.trunc(toSafeNumber(row.seed, 1))),
            updatedAt:
              typeof row.updated_at === 'string'
                ? row.updated_at
                : new Date().toISOString(),
          };
          snapshot.profileConfig = parsedProfile;
        }
      }

      return snapshot;
    } catch {
      return null;
    }
  }

  async function writeSnapshot(snapshot: ApiEngineStateSnapshot): Promise<void> {
    await ensureSchema();
    const now = new Date().toISOString();
    const schemaVersion = snapshot.appConfig.schemaVersion ?? 1;

    for (const key of APP_CONFIG_SECTION_KEYS) {
      const valueJson = JSON.stringify(snapshot.appConfig[key]);
      await db.sql`
        INSERT INTO app_config (key, schema_version, value_json, updated_at)
        VALUES (${key}, ${schemaVersion}, ${valueJson}, ${now})
        ON CONFLICT(key) DO UPDATE SET
          schema_version = excluded.schema_version,
          value_json = excluded.value_json,
          updated_at = excluded.updated_at
      `;
    }

    const pages = snapshot.appConfig.pages ?? {};
    for (const [pageId, pageConfig] of Object.entries(pages)) {
      if (!pageConfig || typeof pageConfig !== 'object') continue;
      const pageGroup = resolvePageGroup(pageId);
      const configJson = JSON.stringify(pageConfig);
      await db.sql`
        INSERT INTO page_configs (page_id, page_group, schema_version, config_json, updated_at)
        VALUES (${pageId}, ${pageGroup}, ${schemaVersion}, ${configJson}, ${now})
        ON CONFLICT(page_id) DO UPDATE SET
          page_group = excluded.page_group,
          schema_version = excluded.schema_version,
          config_json = excluded.config_json,
          updated_at = excluded.updated_at
      `;
    }

    for (let index = 0; index < snapshot.chats.length; index++) {
      const chat = snapshot.chats[index];
      const fallbackAvatar = chat.fallbackAvatar ?? null;
      const hasBlueDot = toIntFlag(chat.hasBlueDot);
      const isUnread = toIntFlag(chat.isUnread);
      const isMuted = toIntFlag(chat.isMuted);
      const isMissedCall = toIntFlag(chat.isMissedCall);
      const isActive = toIntFlag(chat.isActive);
      const chatCategory = chat.chatCategory ?? 'direct';
      await db.sql`
        INSERT INTO chats (
          id, name, avatar, fallback_avatar, last_msg, time,
          has_blue_dot, is_unread, is_muted, is_missed_call,
          chat_category, is_active, sort_order
        )
        VALUES (
          ${chat.id}, ${chat.name}, ${chat.avatar}, ${fallbackAvatar}, ${chat.lastMsg}, ${chat.time},
          ${hasBlueDot}, ${isUnread}, ${isMuted}, ${isMissedCall},
          ${chatCategory}, ${isActive}, ${index}
        )
        ON CONFLICT(id) DO UPDATE SET
          name = excluded.name,
          avatar = excluded.avatar,
          fallback_avatar = excluded.fallback_avatar,
          last_msg = excluded.last_msg,
          time = excluded.time,
          has_blue_dot = excluded.has_blue_dot,
          is_unread = excluded.is_unread,
          is_muted = excluded.is_muted,
          is_missed_call = excluded.is_missed_call,
          chat_category = excluded.chat_category,
          is_active = excluded.is_active,
          sort_order = excluded.sort_order
      `;
    }

    for (const [rawChatId, items] of Object.entries(snapshot.messagesByChatId)) {
      const chatId = toSafePositiveInt(Number(rawChatId));
      if (!chatId || !Array.isArray(items)) continue;
      for (const item of items) {
        const msgText = item.text ?? null;
        const msgSender = item.sender ?? null;
        await db.sql`
          INSERT INTO chat_messages (id, chat_id, kind, date, time, text, sender)
          VALUES (${item.id}, ${chatId}, ${item.kind}, ${item.date}, ${item.time}, ${msgText}, ${msgSender})
          ON CONFLICT(chat_id, id) DO UPDATE SET
            kind = excluded.kind,
            date = excluded.date,
            time = excluded.time,
            text = excluded.text,
            sender = excluded.sender
        `;
      }
    }

    for (let index = 0; index < snapshot.tasks.length; index++) {
      const task = snapshot.tasks[index];
      const linkedChatId = task.linkedChatId ?? null;
      await db.sql`
        INSERT INTO workspace_tasks (id, title, linked_chat_id, status, priority, sort_order)
        VALUES (${task.id}, ${task.title}, ${linkedChatId}, ${task.status}, ${task.priority}, ${index})
        ON CONFLICT(id) DO UPDATE SET
          title = excluded.title,
          linked_chat_id = excluded.linked_chat_id,
          status = excluded.status,
          priority = excluded.priority,
          sort_order = excluded.sort_order
      `;
    }

    const profile = snapshot.profileConfig;
    await db.sql`
      INSERT INTO profile_state (id, mode, scope, source_used, seed, updated_at)
      VALUES (1, ${profile.mode}, ${profile.scope}, ${profile.sourceUsed}, ${profile.seed}, ${profile.updatedAt})
      ON CONFLICT(id) DO UPDATE SET
        mode = excluded.mode,
        scope = excluded.scope,
        source_used = excluded.source_used,
        seed = excluded.seed,
        updated_at = excluded.updated_at
    `;
  }

  async function save(snapshot: ApiEngineStateSnapshot): Promise<void> {
    const nextWrite = writeQueue.then(async () => {
      try {
        await writeSnapshot(snapshot);
      } catch {
        // Preserve successful API response if storage write temporarily fails
      }
    });
    writeQueue = nextWrite.catch(() => undefined);
    return nextWrite;
  }

  return { load, save };
}
