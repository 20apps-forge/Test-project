import type { Database } from 'db0';
import {
  APP_CONFIG_SCHEMA_VERSION,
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
  ConfigHistoryEntry,
  ServerThreadItem,
} from '../apiEngine';
import type { WorkspaceTask, WorkspaceTaskStatus } from '../config';
import {
  INSTALLED_ENTRY_PAGE_IDS,
  PAGE_MANIFESTS,
} from '../../generated/pages.manifest.gen';
import {
  APP_CONFIG_SECTION_KEYS,
  SCHEMA_STATEMENTS,
  SqlDialect,
} from './schema';

const VALID_ENTRY_PAGE_ID_SET = new Set<string>([
  ...Object.values(ENTRY_PAGE_IDS),
  ...INSTALLED_ENTRY_PAGE_IDS,
]);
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

function isSupportedSchemaVersion(rawVersion: unknown): boolean {
  if (rawVersion === undefined || rawVersion === null) return true;
  const parsed = toSafePositiveInt(rawVersion);
  return parsed !== null && parsed <= APP_CONFIG_SCHEMA_VERSION;
}

function resolvePageGroup(pageId: string): 'entry' | 'trg' {
  if (VALID_ENTRY_PAGE_ID_SET.has(pageId)) {
    return 'entry';
  }
  return PAGE_MANIFESTS[pageId]?.group === 'entry' ? 'entry' : 'trg';
}

interface D1BatchCapableInstance {
  prepare: (sql: string) => {
    bind: (...values: unknown[]) => unknown;
  };
  batch: (statements: unknown[]) => Promise<unknown[]>;
}

function isD1BatchCapable(instance: unknown): instance is D1BatchCapableInstance {
  return (
    typeof instance === 'object' &&
    instance !== null &&
    typeof (instance as D1BatchCapableInstance).prepare === 'function' &&
    typeof (instance as D1BatchCapableInstance).batch === 'function'
  );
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
  const dialect: SqlDialect =
    options.dialect ?? (db.dialect === 'postgresql' ? 'postgresql' : 'sqlite');

  let schemaReadyPromise: Promise<void> | null = null;
  let writeQueue: Promise<void> = Promise.resolve();

  async function ensureWorkspaceTasksDetailsColumn(): Promise<void> {
    if (dialect === 'postgresql') {
      try {
        await db.exec(
          'ALTER TABLE workspace_tasks ADD COLUMN IF NOT EXISTS details TEXT'
        );
        return;
      } catch (pgErr) {
        // Fallback only for SQLite-backed unit-test mocks running with dialect='postgresql'
        const hasDetailsCol = await db.sql`SELECT details FROM workspace_tasks LIMIT 0`
          .then(() => true)
          .catch(() => false);
        if (!hasDetailsCol) {
          await db
            .exec('ALTER TABLE workspace_tasks ADD COLUMN details TEXT')
            .catch((alterErr) => {
              const msg =
                alterErr instanceof Error ? alterErr.message : String(alterErr);
              if (!/duplicate column/i.test(msg)) {
                throw pgErr;
              }
            });
        }
        return;
      }
    }

    const hasDetailsCol = await db.sql`SELECT details FROM workspace_tasks LIMIT 0`
      .then(() => true)
      .catch(() => false);
    if (!hasDetailsCol) {
      await db
        .exec('ALTER TABLE workspace_tasks ADD COLUMN details TEXT')
        .catch((alterErr) => {
          const msg =
            alterErr instanceof Error ? alterErr.message : String(alterErr);
          if (!/duplicate column/i.test(msg)) {
            throw alterErr;
          }
        });
    }
  }

  async function ensureSchema(): Promise<void> {
    if (!schemaReadyPromise) {
      schemaReadyPromise = (async () => {
        if (db.connector === 'cloudflare-d1') {
          const combinedSql =
            SCHEMA_STATEMENTS.map((stmt) =>
              stmt.replace(/\s+/g, ' ').trim()
            ).join('; ') + ';';
          await db.exec(combinedSql);
        } else {
          for (const statement of SCHEMA_STATEMENTS) {
            await db.exec(statement);
          }
        }
        // Dialect-safe migration for pre-Phase 04 databases created before details TEXT existed
        await ensureWorkspaceTasksDetailsColumn();
      })().catch((err) => {
        schemaReadyPromise = null;
        throw err;
      });
    }
    return schemaReadyPromise;
  }

  async function ping(): Promise<boolean> {
    try {
      await ensureSchema();
      const res = await db.sql`SELECT 1 AS ok`;
      return Array.isArray(res?.rows) ? res.rows.length > 0 : true;
    } catch {
      return false;
    }
  }

  async function load(): Promise<Partial<ApiEngineStateSnapshot> | null> {
    await ensureSchema();

      const [
        appConfigRes,
        pageConfigsRes,
        chatsRes,
        messagesRes,
        tasksRes,
        profileRes,
        historyRes,
      ] = await Promise.all([
        db.sql`SELECT key, schema_version, value_json FROM app_config`,
        db.sql`SELECT page_id, schema_version, config_json FROM page_configs`,
        db.sql`SELECT id, name, avatar, fallback_avatar, last_msg, time, has_blue_dot, is_unread, is_muted, is_missed_call, chat_category, is_active FROM chats ORDER BY sort_order ASC, id ASC`,
        db.sql`SELECT id, chat_id, kind, date, time, text, sender FROM chat_messages ORDER BY chat_id ASC, id ASC`,
        db.sql`SELECT id, title, details, linked_chat_id, status, priority FROM workspace_tasks ORDER BY sort_order ASC, id DESC`,
        db.sql`SELECT id, mode, scope, source_used, seed, updated_at FROM profile_state WHERE id = 1`,
        db.sql`SELECT id, saved_at, config_json FROM config_history ORDER BY sort_order ASC, saved_at DESC LIMIT 10`,
      ]);

      const appConfigRows = appConfigRes.rows ?? [];
      const pageConfigRows = pageConfigsRes.rows ?? [];
      const chatRows = chatsRes.rows ?? [];
      const messageRows = messagesRes.rows ?? [];
      const taskRows = tasksRes.rows ?? [];
      const profileRows = profileRes.rows ?? [];
      const historyRows = historyRes.rows ?? [];

      if (
        appConfigRows.length === 0 &&
        pageConfigRows.length === 0 &&
        chatRows.length === 0 &&
        messageRows.length === 0 &&
        taskRows.length === 0 &&
        profileRows.length === 0 &&
        historyRows.length === 0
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
          if (!isSupportedSchemaVersion(row.schema_version)) {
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
            if (!pageId || !(pageId in GLOBAL_APP_CONFIG.pages)) continue;
            if (!isSupportedSchemaVersion(row.schema_version)) {
              continue;
            }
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

      const hydratedHistory: ConfigHistoryEntry[] = [];
      for (const row of historyRows) {
        const id = typeof row.id === 'string' ? row.id.trim() : '';
        const savedAt =
          typeof row.saved_at === 'string' ? row.saved_at.trim() : '';
        const parsedConfig = safeJsonParseObject(row.config_json);
        if (!id || !savedAt || !parsedConfig) continue;
        hydratedHistory.push({
          id,
          savedAt,
          config: resolveGlobalAppConfig(
            parsedConfig as PartialGlobalAppConfig,
            GLOBAL_APP_CONFIG
          ),
        });
      }
      snapshot.configHistory = hydratedHistory.slice(0, 10);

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

      const hasSavedSnapshot = profileRows.length > 0 || chatRows.length > 0;

      if (messageRows.length > 0 || hasSavedSnapshot) {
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
        snapshot.messagesByChatId = byChat;
      }

      if (taskRows.length > 0 || hasSavedSnapshot) {
        const hydratedTasks: WorkspaceTask[] = [];
        for (const row of taskRows) {
          const id = toSafePositiveInt(row.id);
          if (!id || typeof row.title !== 'string') continue;
          const rawStatus =
            typeof row.status === 'string' ? row.status : 'pending';
          const rawPriority =
            typeof row.priority === 'string' ? row.priority : 'normal';
          const linkedChatId = toSafePositiveInt(row.linked_chat_id) ?? undefined;
          const details =
            typeof row.details === 'string' && row.details.trim()
              ? row.details
              : undefined;
          hydratedTasks.push({
            id,
            title: row.title,
            details,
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
  }

  async function executeSnapshotStatements(
    snapshot: ApiEngineStateSnapshot
  ): Promise<void> {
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
    const validPageIds: string[] = [];
    for (const [pageId, pageConfig] of Object.entries(pages)) {
      if (!pageConfig || typeof pageConfig !== 'object') continue;
      validPageIds.push(pageId);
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

    if (validPageIds.length === 0) {
      await db.exec('DELETE FROM page_configs');
    } else {
      const placeholders = validPageIds.map(() => '?').join(', ');
      await db
        .prepare(`DELETE FROM page_configs WHERE page_id NOT IN (${placeholders})`)
        .run(...validPageIds);
    }

    const historyEntries = (snapshot.configHistory ?? []).slice(0, 10);
    const validHistoryIds: string[] = [];
    for (let index = 0; index < historyEntries.length; index++) {
      const entry = historyEntries[index];
      const id = typeof entry.id === 'string' ? entry.id.trim() : '';
      const savedAt =
        typeof entry.savedAt === 'string' ? entry.savedAt.trim() : '';
      if (!id || !savedAt || !entry.config || typeof entry.config !== 'object') {
        continue;
      }
      validHistoryIds.push(id);
      const configJson = JSON.stringify(entry.config);
      await db.sql`
        INSERT INTO config_history (id, saved_at, config_json, sort_order)
        VALUES (${id}, ${savedAt}, ${configJson}, ${index})
        ON CONFLICT(id) DO UPDATE SET
          saved_at = excluded.saved_at,
          config_json = excluded.config_json,
          sort_order = excluded.sort_order
      `;
    }

    if (validHistoryIds.length === 0) {
      await db.exec('DELETE FROM config_history');
    } else {
      const placeholders = validHistoryIds.map(() => '?').join(', ');
      await db
        .prepare(`DELETE FROM config_history WHERE id NOT IN (${placeholders})`)
        .run(...validHistoryIds);
    }

    const validChatIds: number[] = [];
    for (let index = 0; index < snapshot.chats.length; index++) {
      const chat = snapshot.chats[index];
      const chatId = toSafePositiveInt(chat.id);
      if (!chatId) continue;
      validChatIds.push(chatId);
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
          ${chatId}, ${chat.name}, ${chat.avatar}, ${fallbackAvatar}, ${chat.lastMsg}, ${chat.time},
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

    if (validChatIds.length === 0) {
      await db.exec('DELETE FROM chats');
    } else {
      const placeholders = validChatIds.map(() => '?').join(', ');
      await db
        .prepare(`DELETE FROM chats WHERE id NOT IN (${placeholders})`)
        .run(...validChatIds);
    }

    const activeMessageChatIds: number[] = [];
    for (const [rawChatId, items] of Object.entries(snapshot.messagesByChatId)) {
      const chatId = toSafePositiveInt(Number(rawChatId));
      if (!chatId || !Array.isArray(items)) continue;
      activeMessageChatIds.push(chatId);

      const validItemIds: number[] = [];
      for (const item of items) {
        const itemId = toSafePositiveInt(item.id);
        if (!itemId) continue;
        validItemIds.push(itemId);
        const msgText = item.text ?? null;
        const msgSender = item.sender ?? null;
        await db.sql`
          INSERT INTO chat_messages (id, chat_id, kind, date, time, text, sender)
          VALUES (${itemId}, ${chatId}, ${item.kind}, ${item.date}, ${item.time}, ${msgText}, ${msgSender})
          ON CONFLICT(chat_id, id) DO UPDATE SET
            kind = excluded.kind,
            date = excluded.date,
            time = excluded.time,
            text = excluded.text,
            sender = excluded.sender
        `;
      }

      if (validItemIds.length === 0) {
        await db.sql`DELETE FROM chat_messages WHERE chat_id = ${chatId}`;
      } else {
        const placeholders = validItemIds.map(() => '?').join(', ');
        await db
          .prepare(
            `DELETE FROM chat_messages WHERE chat_id = ? AND id NOT IN (${placeholders})`
          )
          .run(chatId, ...validItemIds);
      }
    }

    if (activeMessageChatIds.length === 0) {
      await db.exec('DELETE FROM chat_messages');
    } else {
      const placeholders = activeMessageChatIds.map(() => '?').join(', ');
      await db
        .prepare(`DELETE FROM chat_messages WHERE chat_id NOT IN (${placeholders})`)
        .run(...activeMessageChatIds);
    }

    const validTaskIds: number[] = [];
    for (let index = 0; index < snapshot.tasks.length; index++) {
      const task = snapshot.tasks[index];
      const taskId = toSafePositiveInt(task.id);
      if (!taskId) continue;
      validTaskIds.push(taskId);
      const linkedChatId = task.linkedChatId ?? null;
      const details = task.details ?? null;
      await db.sql`
        INSERT INTO workspace_tasks (id, title, details, linked_chat_id, status, priority, sort_order)
        VALUES (${taskId}, ${task.title}, ${details}, ${linkedChatId}, ${task.status}, ${task.priority}, ${index})
        ON CONFLICT(id) DO UPDATE SET
          title = excluded.title,
          details = excluded.details,
          linked_chat_id = excluded.linked_chat_id,
          status = excluded.status,
          priority = excluded.priority,
          sort_order = excluded.sort_order
      `;
    }

    if (validTaskIds.length === 0) {
      await db.exec('DELETE FROM workspace_tasks');
    } else {
      const placeholders = validTaskIds.map(() => '?').join(', ');
      await db
        .prepare(`DELETE FROM workspace_tasks WHERE id NOT IN (${placeholders})`)
        .run(...validTaskIds);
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

  async function writeSnapshotWithD1Batch(
    d1: D1BatchCapableInstance,
    snapshot: ApiEngineStateSnapshot
  ): Promise<void> {
    const D1_MAX_PRUNE_BINDS = 90;
    const now = new Date().toISOString();
    const schemaVersion = snapshot.appConfig.schemaVersion ?? 1;
    const statements: unknown[] = [];

    for (const key of APP_CONFIG_SECTION_KEYS) {
      const valueJson = JSON.stringify(snapshot.appConfig[key]);
      statements.push(
        d1
          .prepare(
            `INSERT INTO app_config (key, schema_version, value_json, updated_at)
             VALUES (?, ?, ?, ?)
             ON CONFLICT(key) DO UPDATE SET
               schema_version = excluded.schema_version,
               value_json = excluded.value_json,
               updated_at = excluded.updated_at`
          )
          .bind(key, schemaVersion, valueJson, now)
      );
    }

    const pages = snapshot.appConfig.pages ?? {};
    const validPageEntries = Object.entries(pages).filter(
      ([, pageConfig]) => Boolean(pageConfig && typeof pageConfig === 'object')
    );
    const validPageIds = validPageEntries.map(([pageId]) => pageId);
    if (validPageIds.length === 0 || validPageIds.length > D1_MAX_PRUNE_BINDS) {
      statements.push(d1.prepare('DELETE FROM page_configs').bind());
    }
    for (const [pageId, pageConfig] of validPageEntries) {
      const pageGroup = resolvePageGroup(pageId);
      const configJson = JSON.stringify(pageConfig);
      statements.push(
        d1
          .prepare(
            `INSERT INTO page_configs (page_id, page_group, schema_version, config_json, updated_at)
             VALUES (?, ?, ?, ?, ?)
             ON CONFLICT(page_id) DO UPDATE SET
               page_group = excluded.page_group,
               schema_version = excluded.schema_version,
               config_json = excluded.config_json,
               updated_at = excluded.updated_at`
          )
          .bind(pageId, pageGroup, schemaVersion, configJson, now)
      );
    }
    if (validPageIds.length > 0 && validPageIds.length <= D1_MAX_PRUNE_BINDS) {
      const placeholders = validPageIds.map(() => '?').join(', ');
      statements.push(
        d1
          .prepare(`DELETE FROM page_configs WHERE page_id NOT IN (${placeholders})`)
          .bind(...validPageIds)
      );
    }

    const historyEntries = (snapshot.configHistory ?? []).slice(0, 10);
    const validHistoryRows: Array<{
      id: string;
      savedAt: string;
      configJson: string;
      sortOrder: number;
    }> = [];
    for (let index = 0; index < historyEntries.length; index++) {
      const entry = historyEntries[index];
      const id = typeof entry.id === 'string' ? entry.id.trim() : '';
      const savedAt =
        typeof entry.savedAt === 'string' ? entry.savedAt.trim() : '';
      if (!id || !savedAt || !entry.config || typeof entry.config !== 'object') {
        continue;
      }
      validHistoryRows.push({
        id,
        savedAt,
        configJson: JSON.stringify(entry.config),
        sortOrder: index,
      });
    }
    if (validHistoryRows.length === 0) {
      statements.push(d1.prepare('DELETE FROM config_history').bind());
    } else {
      for (const row of validHistoryRows) {
        statements.push(
          d1
            .prepare(
              `INSERT INTO config_history (id, saved_at, config_json, sort_order)
               VALUES (?, ?, ?, ?)
               ON CONFLICT(id) DO UPDATE SET
                 saved_at = excluded.saved_at,
                 config_json = excluded.config_json,
                 sort_order = excluded.sort_order`
            )
            .bind(row.id, row.savedAt, row.configJson, row.sortOrder)
        );
      }
      const validHistoryIds = validHistoryRows.map((row) => row.id);
      const placeholders = validHistoryIds.map(() => '?').join(', ');
      statements.push(
        d1
          .prepare(`DELETE FROM config_history WHERE id NOT IN (${placeholders})`)
          .bind(...validHistoryIds)
      );
    }

    const validChats: Array<{ chat: ChatItem; chatId: number; index: number }> = [];
    for (let index = 0; index < snapshot.chats.length; index++) {
      const chat = snapshot.chats[index];
      const chatId = toSafePositiveInt(chat.id);
      if (!chatId) continue;
      validChats.push({ chat, chatId, index });
    }
    const validChatIds = validChats.map((entry) => entry.chatId);
    if (validChatIds.length === 0 || validChatIds.length > D1_MAX_PRUNE_BINDS) {
      statements.push(d1.prepare('DELETE FROM chats').bind());
    }
    for (const { chat, chatId, index } of validChats) {
      statements.push(
        d1
          .prepare(
            `INSERT INTO chats (
               id, name, avatar, fallback_avatar, last_msg, time,
               has_blue_dot, is_unread, is_muted, is_missed_call,
               chat_category, is_active, sort_order
             )
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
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
               sort_order = excluded.sort_order`
          )
          .bind(
            chatId,
            chat.name,
            chat.avatar,
            chat.fallbackAvatar ?? null,
            chat.lastMsg,
            chat.time,
            toIntFlag(chat.hasBlueDot),
            toIntFlag(chat.isUnread),
            toIntFlag(chat.isMuted),
            toIntFlag(chat.isMissedCall),
            chat.chatCategory ?? 'direct',
            toIntFlag(chat.isActive),
            index
          )
      );
    }
    if (validChatIds.length > 0 && validChatIds.length <= D1_MAX_PRUNE_BINDS) {
      const placeholders = validChatIds.map(() => '?').join(', ');
      statements.push(
        d1
          .prepare(`DELETE FROM chats WHERE id NOT IN (${placeholders})`)
          .bind(...validChatIds)
      );
    }

    const activeMessageChatEntries: Array<{
      chatId: number;
      items: Array<{ item: ServerThreadItem; itemId: number }>;
    }> = [];
    for (const [rawChatId, items] of Object.entries(snapshot.messagesByChatId)) {
      const chatId = toSafePositiveInt(Number(rawChatId));
      if (!chatId || !Array.isArray(items)) continue;
      const validItems: Array<{ item: ServerThreadItem; itemId: number }> = [];
      for (const item of items) {
        const itemId = toSafePositiveInt(item.id);
        if (!itemId) continue;
        validItems.push({ item, itemId });
      }
      activeMessageChatEntries.push({ chatId, items: validItems });
    }
    const activeMessageChatIds = activeMessageChatEntries.map(
      (entry) => entry.chatId
    );
    if (
      activeMessageChatIds.length === 0 ||
      activeMessageChatIds.length > D1_MAX_PRUNE_BINDS
    ) {
      statements.push(d1.prepare('DELETE FROM chat_messages').bind());
    }
    for (const { chatId, items } of activeMessageChatEntries) {
      const validItemIds = items.map((entry) => entry.itemId);
      if (
        validItemIds.length === 0 ||
        (activeMessageChatIds.length <= D1_MAX_PRUNE_BINDS &&
          validItemIds.length > D1_MAX_PRUNE_BINDS)
      ) {
        statements.push(
          d1.prepare('DELETE FROM chat_messages WHERE chat_id = ?').bind(chatId)
        );
      }
      for (const { item, itemId } of items) {
        statements.push(
          d1
            .prepare(
              `INSERT INTO chat_messages (id, chat_id, kind, date, time, text, sender)
               VALUES (?, ?, ?, ?, ?, ?, ?)
               ON CONFLICT(chat_id, id) DO UPDATE SET
                 kind = excluded.kind,
                 date = excluded.date,
                 time = excluded.time,
                 text = excluded.text,
                 sender = excluded.sender`
            )
            .bind(
              itemId,
              chatId,
              item.kind,
              item.date,
              item.time,
              item.text ?? null,
              item.sender ?? null
            )
        );
      }
      if (validItemIds.length > 0 && validItemIds.length <= D1_MAX_PRUNE_BINDS) {
        const placeholders = validItemIds.map(() => '?').join(', ');
        statements.push(
          d1
            .prepare(
              `DELETE FROM chat_messages WHERE chat_id = ? AND id NOT IN (${placeholders})`
            )
            .bind(chatId, ...validItemIds)
        );
      }
    }
    if (
      activeMessageChatIds.length > 0 &&
      activeMessageChatIds.length <= D1_MAX_PRUNE_BINDS
    ) {
      const placeholders = activeMessageChatIds.map(() => '?').join(', ');
      statements.push(
        d1
          .prepare(
            `DELETE FROM chat_messages WHERE chat_id NOT IN (${placeholders})`
          )
          .bind(...activeMessageChatIds)
      );
    }

    const validTasks: Array<{ task: WorkspaceTask; taskId: number; index: number }> =
      [];
    for (let index = 0; index < snapshot.tasks.length; index++) {
      const task = snapshot.tasks[index];
      const taskId = toSafePositiveInt(task.id);
      if (!taskId) continue;
      validTasks.push({ task, taskId, index });
    }
    const validTaskIds = validTasks.map((entry) => entry.taskId);
    if (validTaskIds.length === 0 || validTaskIds.length > D1_MAX_PRUNE_BINDS) {
      statements.push(d1.prepare('DELETE FROM workspace_tasks').bind());
    }
    for (const { task, taskId, index } of validTasks) {
      statements.push(
        d1
          .prepare(
            `INSERT INTO workspace_tasks (id, title, details, linked_chat_id, status, priority, sort_order)
             VALUES (?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(id) DO UPDATE SET
               title = excluded.title,
               details = excluded.details,
               linked_chat_id = excluded.linked_chat_id,
               status = excluded.status,
               priority = excluded.priority,
               sort_order = excluded.sort_order`
          )
          .bind(
            taskId,
            task.title,
            task.details ?? null,
            task.linkedChatId ?? null,
            task.status,
            task.priority,
            index
          )
      );
    }
    if (validTaskIds.length > 0 && validTaskIds.length <= D1_MAX_PRUNE_BINDS) {
      const placeholders = validTaskIds.map(() => '?').join(', ');
      statements.push(
        d1
          .prepare(`DELETE FROM workspace_tasks WHERE id NOT IN (${placeholders})`)
          .bind(...validTaskIds)
      );
    }

    const profile = snapshot.profileConfig;
    statements.push(
      d1
        .prepare(
          `INSERT INTO profile_state (id, mode, scope, source_used, seed, updated_at)
           VALUES (1, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             mode = excluded.mode,
             scope = excluded.scope,
             source_used = excluded.source_used,
             seed = excluded.seed,
             updated_at = excluded.updated_at`
        )
        .bind(
          profile.mode,
          profile.scope,
          profile.sourceUsed,
          profile.seed,
          profile.updatedAt
        )
    );

    await d1.batch(statements);
  }

  async function writeSnapshot(snapshot: ApiEngineStateSnapshot): Promise<void> {
    await ensureSchema();

    const instance = await Promise.resolve(db.getInstance?.()).catch(() => null);
    if (isD1BatchCapable(instance)) {
      await writeSnapshotWithD1Batch(instance, snapshot);
      return;
    }

    const useSqlTransaction = db.capabilities?.transactions !== false;
    const beginStmt = dialect === 'sqlite' ? 'BEGIN IMMEDIATE' : 'BEGIN';

    if (useSqlTransaction) {
      await db.exec(beginStmt);
    }
    try {
      await executeSnapshotStatements(snapshot);
      if (useSqlTransaction) {
        await db.exec('COMMIT');
      }
    } catch (err) {
      if (useSqlTransaction) {
        await db.exec('ROLLBACK').catch(() => undefined);
      }
      throw err;
    }
  }

  async function save(snapshot: ApiEngineStateSnapshot): Promise<void> {
    const nextWrite = writeQueue.then(async () => {
      await writeSnapshot(snapshot);
    });
    writeQueue = nextWrite.catch(() => undefined);
    return nextWrite;
  }

  return { load, save, ping };
}
