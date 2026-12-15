import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createDatabase } from 'db0';
import nodeSqlite from 'db0/connectors/node-sqlite';
import { ENTRY_PAGE_IDS, TRG_PAGE_IDS } from '../../App.Config';
import { createApiEngine } from '../apiEngine';
import {
  createNodeNeonHttpConnector,
  createPgPoolConnector,
  type NodeNeonHttpQueryFn,
  normalizeNodePgParams,
  type PgPoolLike,
} from './nodeDbAdapter';
import { SCHEMA_STATEMENTS } from './schema';
import { createSqlStateStore } from './sqlStateStore';

test('SCHEMA_STATEMENTS and sqlStateStore files contain zero node: imports', () => {
  const schemaSource = fs.readFileSync(
    path.resolve('src/core/db/schema.ts'),
    'utf8'
  );
  const storeSource = fs.readFileSync(
    path.resolve('src/core/db/sqlStateStore.ts'),
    'utf8'
  );

  assert.equal(SCHEMA_STATEMENTS.length, 7);
  assert.doesNotMatch(schemaSource, /['"]node:/);
  assert.doesNotMatch(storeSource, /['"]node:/);
  assert.doesNotMatch(storeSource, /db0\/connectors\//);
});

test('sqlStateStore persists App.Config pages, messages, and tasks across engine restarts on node:sqlite', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'db0-phase01-'));
  const dbPath = path.join(tempDir, 'state.sqlite');

  const db1 = createDatabase(nodeSqlite({ path: dbPath }));
  try {
    const store1 = createSqlStateStore(db1, { dialect: 'sqlite' });
    const engine1 = createApiEngine({
      runtimeLabel: 'express-node',
      storageLabel: 'sqlite',
      persistence: store1,
    });

    const healthRes = await engine1.handleRequest(
      new Request('http://localhost/api/admin/health')
    );
    assert.equal(healthRes.status, 200);
    const healthBody = (await healthRes.json()) as {
      storageMode: string;
    };
    assert.equal(healthBody.storageMode, 'sqlite');

    const patchRes = await engine1.handleRequest(
      new Request('http://localhost/api/admin/config', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          routing: { autoTrgRouting: true, autoTrgRoutingDelayMs: 2400 },
          pages: {
            [ENTRY_PAGE_IDS.chats]: {
              entryPopup: { brandTitle: 'SQLite Desk.' },
            },
            [TRG_PAGE_IDS.windowsLight]: {
              emptyState: { reopenLabel: 'Open Saved Desk' },
            },
          },
        }),
      })
    );
    assert.equal(patchRes.status, 200);

    const msgRes = await engine1.handleRequest(
      new Request('http://localhost/api/admin/chats/4/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: 'Saved inside SQLite via db0' }),
      })
    );
    assert.equal(msgRes.status, 201);

    const taskRes = await engine1.handleRequest(
      new Request('http://localhost/api/admin/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Verify persistent SQLite row',
          details: 'Support ticket details persisted in SQLite',
          linkedChatId: 4,
        }),
      })
    );
    assert.equal(taskRes.status, 201);
  } finally {
    await db1.dispose();
  }

  // Simulate fresh process / cold restart pointing to the exact same SQLite file
  const db2 = createDatabase(nodeSqlite({ path: dbPath }));
  try {
    const store2 = createSqlStateStore(db2, { dialect: 'sqlite' });
    const engine2 = createApiEngine({
      runtimeLabel: 'express-node',
      storageLabel: 'sqlite',
      persistence: store2,
    });

    const cfgRes = await engine2.handleRequest(
      new Request('http://localhost/api/config')
    );
    const cfgBody = (await cfgRes.json()) as {
      config: {
        routing: { autoTrgRouting: boolean; autoTrgRoutingDelayMs: number };
        pages: {
          [ENTRY_PAGE_IDS.chats]: { entryPopup: { brandTitle: string } };
          [TRG_PAGE_IDS.windowsLight]: { emptyState: { reopenLabel: string } };
        };
      };
    };
    assert.equal(cfgBody.config.routing.autoTrgRouting, true);
    assert.equal(cfgBody.config.routing.autoTrgRoutingDelayMs, 2400);
    assert.equal(
      cfgBody.config.pages[ENTRY_PAGE_IDS.chats].entryPopup.brandTitle,
      'SQLite Desk.'
    );
    assert.equal(
      cfgBody.config.pages[TRG_PAGE_IDS.windowsLight].emptyState.reopenLabel,
      'Open Saved Desk'
    );

    const pageGroupRows = await db2.sql`SELECT page_id, page_group FROM page_configs ORDER BY page_id ASC`;
    const groupMap = Object.fromEntries(
      (pageGroupRows.rows ?? []).map((r) => [String(r.page_id), String(r.page_group)])
    );
    assert.equal(groupMap[ENTRY_PAGE_IDS.chats], 'entry');
    assert.equal(groupMap[ENTRY_PAGE_IDS.instagram], 'entry');
    assert.equal(groupMap[TRG_PAGE_IDS.support], 'trg');
    assert.equal(groupMap[TRG_PAGE_IDS.windowsLight], 'trg');

    const chatsRes = await engine2.handleRequest(
      new Request('http://localhost/api/chats')
    );
    const chatsBody = (await chatsRes.json()) as {
      chats: Array<{ id: number; lastMsg: string }>;
      threadsByChatId: Record<number, Array<{ text?: string }>>;
    };
    const ahmed = chatsBody.chats.find((c) => c.id === 4);
    assert.equal(ahmed?.lastMsg, 'Saved inside SQLite via db0');
    assert.equal(
      chatsBody.threadsByChatId[4].some(
        (m) => m.text === 'Saved inside SQLite via db0'
      ),
      true
    );

    const tasksRes = await engine2.handleRequest(
      new Request('http://localhost/api/admin/tasks')
    );
    const tasksBody = (await tasksRes.json()) as {
      tasks: Array<{ title: string; details?: string }>;
    };
    assert.equal(tasksBody.tasks[0]?.title, 'Verify persistent SQLite row');
    assert.equal(
      tasksBody.tasks[0]?.details,
      'Support ticket details persisted in SQLite'
    );
  } finally {
    await db2.dispose();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('sqlStateStore handles corrupt JSON rows, future page_configs rows, unsupported schema_version, stale-row DELETEs, and propagates write errors', async () => {
  const db = createDatabase(nodeSqlite({ name: ':memory:' }));
  try {
    const store = createSqlStateStore(db);
    assert.equal(await store.ping?.(), true);
    // First load on empty DB bootstraps tables and returns null
    const initial = await store.load();
    assert.equal(initial, null);

    // Insert a corrupt row + an unsupported schema_version row + an unregistered future page row directly
    await db.sql`
      INSERT INTO app_config (key, schema_version, value_json, updated_at)
      VALUES ('site', 1, '{broken-json', '2026-12-03T00:00:00Z')
    `;
    await db.sql`
      INSERT INTO app_config (key, schema_version, value_json, updated_at)
      VALUES ('routing', 999, '{"defaultView":"support"}', '2026-12-03T00:00:00Z')
    `;
    await db.sql`
      INSERT INTO page_configs (page_id, page_group, schema_version, config_json, updated_at)
      VALUES ('future-promo-page', 'trg', 1, '{"title":"Future Promo"}', '2026-12-03T00:00:00Z')
    `;

    const hydrated = await store.load();
    assert.ok(hydrated?.appConfig);
    assert.equal(hydrated.appConfig.site.appName, 'Messenger Clone');
    // schema_version 999 row is safely ignored
    assert.equal(hydrated.appConfig.routing.defaultView, 'chats');

    // Verify stale-row DELETE reconciliation when tasks or messages shrink
    const baseConfig = (await import('../../App.Config')).GLOBAL_APP_CONFIG;
    await store.save({
      appConfig: baseConfig,
      chats: [
        {
          id: 4,
          name: 'Ahmed',
          avatar: '/a.jpg',
          lastMsg: 'Hi',
          time: '1m',
          isUnread: false,
          chatCategory: 'direct',
        },
      ],
      profileConfig: {
        mode: 'auto',
        scope: 'all',
        sourceUsed: 'builtin-local',
        seed: 1,
        updatedAt: '2026-12-03T00:00:00Z',
      },
      tasks: [
        { id: 1, title: 'Task 1', status: 'pending', priority: 'normal' },
        { id: 2, title: 'Task 2', status: 'done', priority: 'high' },
      ],
      messagesByChatId: {
        4: [
          { id: 1, kind: 'text', date: '12/3', time: '10:00 AM', text: 'First', sender: 'me' },
          { id: 2, kind: 'text', date: '12/3', time: '10:01 AM', text: 'Second', sender: 'them' },
        ],
      },
    });

    // Save again with Task 2 and Message 2 removed
    await store.save({
      appConfig: baseConfig,
      chats: [
        {
          id: 4,
          name: 'Ahmed',
          avatar: '/a.jpg',
          lastMsg: 'First',
          time: '1m',
          isUnread: false,
          chatCategory: 'direct',
        },
      ],
      profileConfig: {
        mode: 'auto',
        scope: 'all',
        sourceUsed: 'builtin-local',
        seed: 1,
        updatedAt: '2026-12-03T00:00:00Z',
      },
      tasks: [{ id: 1, title: 'Task 1', status: 'pending', priority: 'normal' }],
      messagesByChatId: {
        4: [{ id: 1, kind: 'text', date: '12/3', time: '10:00 AM', text: 'First', sender: 'me' }],
      },
    });

    const afterDelete = await store.load();
    assert.equal(afterDelete?.tasks?.length, 1);
    assert.equal(afterDelete?.tasks?.[0]?.id, 1);
    assert.equal(afterDelete?.messagesByChatId?.[4]?.length, 1);
    assert.equal(afterDelete?.messagesByChatId?.[4]?.[0]?.id, 1);
  } finally {
    await db.dispose();
  }

  // Verify ping() returns false, while load() and save() reject when underlying DB fails
  const brokenDb = {
    connector: 'node-sqlite' as const,
    dialect: 'sqlite' as const,
    capabilities: {
      json: true,
      booleans: false,
      arrays: false,
      dates: false,
      uuids: false,
      transactions: true,
    },
    disposed: false,
    getInstance: async () => {
      throw new Error('DB down');
    },
    exec: async () => {
      throw new Error('DB down');
    },
    prepare: () => {
      throw new Error('DB down');
    },
    sql: async () => {
      throw new Error('DB down');
    },
    dispose: async () => undefined,
    [Symbol.asyncDispose]: async () => undefined,
  };

  const brokenStore = createSqlStateStore(
    brokenDb as unknown as Parameters<typeof createSqlStateStore>[0]
  );
  assert.equal(await brokenStore.ping?.(), false);
  await assert.rejects(brokenStore.load(), /DB down/);
  await assert.rejects(
    brokenStore.save({
      appConfig: (await import('../../App.Config')).GLOBAL_APP_CONFIG,
      chats: [],
      profileConfig: {
        mode: 'auto',
        scope: 'all',
        sourceUsed: 'builtin-local',
        seed: 1,
        updatedAt: '2026-12-03T00:00:00Z',
      },
      tasks: [],
      messagesByChatId: {},
    }),
    /DB down/
  );
});

test('apiEngine caches read hydration across GETs and returns 503 on storage outage', async () => {
  let loadCalls = 0;
  let shouldFailWrite = false;
  let isHealthy = true;

  const customPersistence = {
    async ping() {
      return isHealthy;
    },
    async load() {
      loadCalls += 1;
      return null;
    },
    async save() {
      if (shouldFailWrite) {
        throw new Error('Disk write error');
      }
    },
  };

  const engine = createApiEngine({
    runtimeLabel: 'express-node',
    storageLabel: 'sqlite',
    persistence: customPersistence,
  });

  // Multiple GET calls only hydrate once
  await engine.handleRequest(new Request('http://localhost/api/config'));
  await engine.handleRequest(new Request('http://localhost/api/chats'));
  await engine.handleRequest(new Request('http://localhost/api/admin/tasks'));
  assert.equal(loadCalls, 1);

  // Failing write returns 503 STORAGE_WRITE_FAILED and rolls back in-memory mutation
  shouldFailWrite = true;
  const failedPatch = await engine.handleRequest(
    new Request('http://localhost/api/admin/config', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ routing: { autoTrgRouting: true } }),
    })
  );
  assert.equal(failedPatch.status, 503);
  const failedBody = (await failedPatch.json()) as { code: string };
  assert.equal(failedBody.code, 'STORAGE_WRITE_FAILED');

  // Verify config was rolled back
  const cfgAfterFail = await engine.handleRequest(
    new Request('http://localhost/api/config')
  );
  const cfgBody = (await cfgAfterFail.json()) as {
    config: { routing: { autoTrgRouting: boolean } };
  };
  assert.equal(cfgBody.config.routing.autoTrgRouting, false);

  // Healthcheck returns 503 when ping() reports false
  isHealthy = false;
  const unhealthyGet = await engine.handleRequest(
    new Request('http://localhost/api/admin/health')
  );
  assert.equal(unhealthyGet.status, 503);
  const unhealthyBody = (await unhealthyGet.json()) as {
    ok: boolean;
    storageHealthy: boolean;
    code?: string;
    error?: string;
  };
  assert.equal(unhealthyBody.ok, false);
  assert.equal(unhealthyBody.storageHealthy, false);
  assert.equal(unhealthyBody.code, 'STORAGE_UNHEALTHY');
  assert.match(unhealthyBody.error ?? '', /failed health check/i);

  const unhealthyHead = await engine.handleRequest(
    new Request('http://localhost/api/health', { method: 'HEAD' })
  );
  assert.equal(unhealthyHead.status, 503);
});

test('apiEngine retries persistence hydration automatically after a transient initial load outage', async () => {
  let failRead = true;
  let loadAttempts = 0;

  const flakyPersistence = {
    async ping() {
      return !failRead;
    },
    async load() {
      loadAttempts += 1;
      if (failRead) {
        throw new Error('Transient DB startup outage');
      }
      return {
        tasks: [
          {
            id: 77,
            title: 'Recovered Persisted Task',
            status: 'in_progress' as const,
            priority: 'high' as const,
          },
        ],
      };
    },
    async save() {
      // no-op
    },
  };

  const engine = createApiEngine({
    runtimeLabel: 'express-node',
    storageLabel: 'sqlite',
    persistence: flakyPersistence,
  });

  // First GET during transient outage falls back gracefully to seeded defaults
  const firstRes = await engine.handleRequest(
    new Request('http://localhost/api/admin/tasks')
  );
  assert.equal(firstRes.status, 200);
  const firstBody = (await firstRes.json()) as { tasks: Array<{ id: number }> };
  assert.ok(!firstBody.tasks.some((t) => t.id === 77));
  assert.equal(loadAttempts, 1);

  // Storage recovers -> next GET retries load() and hydrates real persisted task
  failRead = false;
  const secondRes = await engine.handleRequest(
    new Request('http://localhost/api/admin/tasks')
  );
  assert.equal(secondRes.status, 200);
  const secondBody = (await secondRes.json()) as {
    tasks: Array<{ id: number; title: string }>;
  };
  assert.equal(secondBody.tasks.length, 1);
  assert.equal(secondBody.tasks[0]?.title, 'Recovered Persisted Task');
  assert.equal(loadAttempts, 2);

  // Subsequent GETs remain cached once hydration succeeded
  await engine.handleRequest(new Request('http://localhost/api/admin/tasks'));
  assert.equal(loadAttempts, 2);
});

test('createPgPoolConnector (pg.Pool) and createNodeNeonHttpConnector (neon HTTP) execute $1..$n SQL and transactions', async () => {
  assert.equal(
    normalizeNodePgParams("INSERT INTO t (a, b) VALUES (?, '?') AND c = ?"),
    "INSERT INTO t (a, b) VALUES ($1, '?') AND c = $2"
  );

  const builtinSqlite = (
    process as unknown as {
      getBuiltinModule?: (id: string) => {
        DatabaseSync: new (path: string) => {
          exec: (sql: string) => void;
          prepare: (sql: string) => {
            all: (...params: unknown[]) => unknown[];
            run: (...params: unknown[]) => unknown;
          };
          close: () => void;
        };
      };
    }
  ).getBuiltinModule?.('node:sqlite');
  assert.ok(builtinSqlite);

  // 1. Verify createPgPoolConnector pins client across BEGIN..COMMIT and drains via pool.end()
  const pgSqlite = new builtinSqlite.DatabaseSync(':memory:');
  let poolConnectCount = 0;
  let clientReleaseCount = 0;
  let poolEndCount = 0;
  let sawBeginOnClient = false;
  let sawCommitOnClient = false;
  let sawDollarParams = false;

  const execTranslated = (pgSql: string, params: unknown[] = []) => {
    if (/\$\d+/.test(pgSql)) {
      sawDollarParams = true;
    }
    const sqliteSql = pgSql.replace(/\$\d+/g, '?');
    const upper = sqliteSql.trim().toUpperCase();
    if (upper === 'BEGIN') {
      pgSqlite.exec('BEGIN IMMEDIATE');
      return { rows: [] };
    }
    if (upper === 'COMMIT' || upper === 'ROLLBACK') {
      pgSqlite.exec(upper);
      return { rows: [] };
    }
    if (/^SELECT\b/i.test(sqliteSql.trim())) {
      return { rows: pgSqlite.prepare(sqliteSql).all(...params) };
    }
    if (params.length === 0) {
      pgSqlite.exec(sqliteSql);
      return { rows: [] };
    }
    pgSqlite.prepare(sqliteSql).run(...params);
    return { rows: [] };
  };

  const mockPgPool: PgPoolLike = {
    async query(sql, params = []) {
      return execTranslated(sql, params);
    },
    async connect() {
      poolConnectCount += 1;
      return {
        async query(sql, params = []) {
          const upper = sql.trim().toUpperCase();
          if (upper === 'BEGIN') sawBeginOnClient = true;
          if (upper === 'COMMIT') sawCommitOnClient = true;
          return execTranslated(sql, params);
        },
        release() {
          clientReleaseCount += 1;
        },
      };
    },
    async end() {
      poolEndCount += 1;
    },
  };

  const pgDb = createDatabase(createPgPoolConnector({}, mockPgPool));
  const pgStore = createSqlStateStore(pgDb, { dialect: 'postgresql' });
  const pgEngine = createApiEngine({
    runtimeLabel: 'express-node',
    storageLabel: 'postgresql',
    persistence: pgStore,
  });

  try {
    assert.equal(await pgStore.ping?.(), true);
    const taskRes = await pgEngine.handleRequest(
      new Request('http://localhost/api/admin/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'PgPool Pooled Task', linkedChatId: 1 }),
      })
    );
    assert.equal(taskRes.status, 201);
    assert.equal(poolConnectCount, 1);
    assert.equal(sawBeginOnClient, true);
    assert.equal(sawCommitOnClient, true);
    assert.equal(clientReleaseCount, 1);
    assert.equal(sawDollarParams, true);

    const loaded = await pgStore.load();
    assert.equal(loaded?.tasks?.[0]?.title, 'PgPool Pooled Task');
  } finally {
    await pgDb.dispose();
    pgSqlite.close();
  }
  assert.equal(poolEndCount, 1);

  // 2. Verify createNodeNeonHttpConnector batches writes via sqlFn.transaction()
  const neonSqlite = new builtinSqlite.DatabaseSync(':memory:');
  let neonTxCount = 0;

  const execNeonTranslated = (pgSql: string, params: unknown[] = []) => {
    const sqliteSql = pgSql.replace(/\$\d+/g, '?');
    if (/^SELECT\b/i.test(sqliteSql.trim())) {
      return { rows: neonSqlite.prepare(sqliteSql).all(...params) };
    }
    if (params.length === 0) {
      neonSqlite.exec(sqliteSql);
      return { rows: [] };
    }
    neonSqlite.prepare(sqliteSql).run(...params);
    return { rows: [] };
  };

  const mockNeonFn: NodeNeonHttpQueryFn = {
    async query(sql, params = []) {
      return execNeonTranslated(sql, params);
    },
    async transaction(fn) {
      neonTxCount += 1;
      neonSqlite.exec('BEGIN IMMEDIATE');
      try {
        const ops = fn({
          query: (sql, params = []) => ({ sql, params }),
        }) as Array<{ sql: string; params: unknown[] }>;
        for (const op of ops) {
          execNeonTranslated(op.sql, op.params);
        }
        neonSqlite.exec('COMMIT');
        return [];
      } catch (err) {
        neonSqlite.exec('ROLLBACK');
        throw err;
      }
    },
  };

  const neonDb = createDatabase(
    createNodeNeonHttpConnector(
      'postgresql://user:pass@ep-node.us-east-2.aws.neon.tech/neondb',
      mockNeonFn
    )
  );
  const neonStore = createSqlStateStore(neonDb, { dialect: 'postgresql' });
  const neonEngine = createApiEngine({
    runtimeLabel: 'express-node',
    storageLabel: 'postgresql',
    persistence: neonStore,
  });

  try {
    assert.equal(await neonStore.ping?.(), true);
    const patchRes = await neonEngine.handleRequest(
      new Request('http://localhost/api/admin/config', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ popup: { continueLabel: 'Neon HTTP Node' } }),
      })
    );
    assert.equal(patchRes.status, 200);
    assert.equal(neonTxCount, 1);

    const loaded = await neonStore.load();
    assert.equal(loaded?.appConfig?.popup.continueLabel, 'Neon HTTP Node');
  } finally {
    await neonDb.dispose();
    neonSqlite.close();
  }
});

test('Phase 01 (PROD-02): PATCH /api/admin/tasks/:id validates atomically without partial mutation and rejects unknown keys', async () => {
  const engine = createApiEngine({ runtimeLabel: 'express-node' });

  const initialRes = await engine.handleRequest(
    new Request('http://localhost/api/admin/tasks')
  );
  const initialData = (await initialRes.json()) as {
    tasks: Array<{ id: number; title: string; status: string; priority: string }>;
  };
  const target = initialData.tasks[0];
  assert.ok(target);

  // Valid title + invalid status -> must return 400 AND leave task.title completely untouched
  const badStatusRes = await engine.handleRequest(
    new Request(`http://localhost/api/admin/tasks/${target.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Should Not Persist', status: 'bogus_status' }),
    })
  );
  assert.equal(badStatusRes.status, 400);
  const badStatusBody = (await badStatusRes.json()) as { code: string };
  assert.equal(badStatusBody.code, 'INVALID_TASK_STATUS');

  // Verify zero partial mutation occurred in memory
  const afterBadRes = await engine.handleRequest(
    new Request('http://localhost/api/admin/tasks')
  );
  const afterBadData = (await afterBadRes.json()) as {
    tasks: Array<{ id: number; title: string; status: string }>;
  };
  const unchanged = afterBadData.tasks.find((t) => t.id === target.id);
  assert.equal(unchanged?.title, target.title);
  assert.equal(unchanged?.status, target.status);

  // Unknown key -> must return 400 INVALID_TASK_PATCH
  const unknownKeyRes = await engine.handleRequest(
    new Request(`http://localhost/api/admin/tasks/${target.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Valid Title', unknownField: true }),
    })
  );
  assert.equal(unknownKeyRes.status, 400);
  const unknownKeyBody = (await unknownKeyRes.json()) as { code: string };
  assert.equal(unknownKeyBody.code, 'INVALID_TASK_PATCH');
});

test('Phase 01 (PROD-03 & PROD-06): deleting all workspace tasks persists empty list across reload and rejects nested transactions', async () => {
  const db = createDatabase(nodeSqlite({ name: ':memory:' }));
  const store = createSqlStateStore(db, { dialect: 'sqlite' });

  try {
    const engine1 = createApiEngine({
      runtimeLabel: 'express-node',
      storageLabel: 'sqlite',
      persistence: store,
    });

    const listRes = await engine1.handleRequest(
      new Request('http://localhost/api/admin/tasks')
    );
    const { tasks: seeded } = (await listRes.json()) as {
      tasks: Array<{ id: number }>;
    };
    assert.ok(seeded.length > 0);

    // Delete EVERY task
    for (const t of seeded) {
      const delRes = await engine1.handleRequest(
        new Request(`http://localhost/api/admin/tasks/${t.id}`, {
          method: 'DELETE',
        })
      );
      assert.equal(delRes.status, 200);
    }

    // Boot a brand-new engine against the SAME SQLite database -> tasks MUST remain []
    const engine2 = createApiEngine({
      runtimeLabel: 'express-node',
      storageLabel: 'sqlite',
      persistence: store,
      forceSyncOnRead: true,
    });
    const afterReloadRes = await engine2.handleRequest(
      new Request('http://localhost/api/admin/tasks')
    );
    assert.equal(afterReloadRes.status, 200);
    const afterReloadData = (await afterReloadRes.json()) as {
      tasks: Array<{ id: number }>;
    };
    assert.deepEqual(afterReloadData.tasks, []);

    // Verify nested BEGIN is rejected explicitly on Neon HTTP connector (PROD-06)
    const mockNeon: NodeNeonHttpQueryFn = {
      async query() {
        return { rows: [] };
      },
    };
    const neonConn = createNodeNeonHttpConnector(
      'postgresql://user:pass@localhost/neondb',
      mockNeon
    );
    await neonConn.exec('BEGIN');
    await assert.rejects(
      async () => {
        await neonConn.exec('BEGIN');
      },
      /Nested transaction is not supported/
    );
    await neonConn.exec('ROLLBACK');
  } finally {
    await db.dispose();
  }
});

test('Phase 01 (AUDIT-01): sqlStateStore persists configHistory snapshots (max 10) across SQLite reloads and skips corrupt rows', async () => {
  const db = createDatabase(nodeSqlite({ name: ':memory:' }));
  const store = createSqlStateStore(db, { dialect: 'sqlite' });

  try {
    const baseConfig = (await import('../../App.Config')).GLOBAL_APP_CONFIG;
    const history = Array.from({ length: 11 }, (_, i) => ({
      id: `cfg-${i + 1}`,
      savedAt: `2026-12-04T00:00:${String(i).padStart(2, '0')}Z`,
      config: {
        ...baseConfig,
        site: { ...baseConfig.site, appName: `Snapshot ${i + 1}` },
      },
    }));

    await store.save({
      appConfig: baseConfig,
      configHistory: history,
      chats: [],
      profileConfig: {
        mode: 'auto',
        scope: 'all',
        sourceUsed: 'builtin-local',
        seed: 1,
        updatedAt: '2026-12-04T00:00:00Z',
      },
      tasks: [],
      messagesByChatId: {},
    });

    const loaded = await store.load();
    assert.equal(loaded?.configHistory?.length, 10);
    assert.equal(loaded?.configHistory?.[0]?.id, 'cfg-1');
    assert.equal(loaded?.configHistory?.[0]?.config.site.appName, 'Snapshot 1');
    assert.equal(loaded?.configHistory?.[9]?.id, 'cfg-10');

    // Insert a corrupt config_history row and confirm load() skips it safely
    await db.sql`
      INSERT INTO config_history (id, saved_at, config_json, sort_order)
      VALUES ('cfg-corrupt', '2026-12-04T01:00:00Z', '{not-json', 99)
    `;
    const afterCorrupt = await store.load();
    assert.equal(afterCorrupt?.configHistory?.length, 10);
    assert.ok(!afterCorrupt?.configHistory?.some((e) => e.id === 'cfg-corrupt'));
  } finally {
    await db.dispose();
  }
});

test('Phase 02 (AUDIT25-17): sqlStateStore returns explicit configHistory: [] when config_history is emptied so warm isolates clear stale history', async () => {
  const db = createDatabase(nodeSqlite({ name: ':memory:' }));
  const store = createSqlStateStore(db, { dialect: 'sqlite' });

  try {
    const warmEngine = createApiEngine({
      runtimeLabel: 'express-node',
      storageLabel: 'sqlite',
      persistence: store,
      forceSyncOnRead: true,
    });

    // Mutate config so 1 config_history entry exists in SQL and in warmEngine memory
    const patchRes = await warmEngine.handleRequest(
      new Request('http://localhost/api/admin/config', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ site: { appName: 'History Sync Test' } }),
      })
    );
    assert.equal(patchRes.status, 200);

    const histBefore = (await (
      await warmEngine.handleRequest(
        new Request('http://localhost/api/admin/config/history')
      )
    ).json()) as { history: unknown[] };
    assert.equal(histBefore.history.length, 1);

    // Clear config_history table directly (simulating another isolate clearing history)
    await db.exec('DELETE FROM config_history');

    // load() must explicitly return configHistory: [] (not undefined)
    const snapshot = await store.load();
    assert.ok(snapshot !== null);
    assert.deepEqual(snapshot.configHistory, []);

    // Warm isolate with forceSyncOnRead=true must clear its stale in-memory history
    const histAfter = (await (
      await warmEngine.handleRequest(
        new Request('http://localhost/api/admin/config/history')
      )
    ).json()) as { history: unknown[] };
    assert.deepEqual(histAfter.history, []);
  } finally {
    await db.dispose();
  }
});

test('Phase 01 (AUDIT26-02): deleting all messages across all chats persists empty threads across cold restart and warm forceSyncOnRead without resurrecting seeded messages', async () => {
  const db = createDatabase(nodeSqlite({ name: ':memory:' }));
  const store = createSqlStateStore(db, { dialect: 'sqlite' });

  try {
    const engine1 = createApiEngine({
      runtimeLabel: 'express-node',
      storageLabel: 'sqlite',
      persistence: store,
    });

    // Fetch all chats and their initial seeded threads
    const initialChatsRes = await engine1.handleRequest(
      new Request('http://localhost/api/chats')
    );
    assert.equal(initialChatsRes.status, 200);
    const initialData = (await initialChatsRes.json()) as {
      chats: Array<{ id: number }>;
      threadsByChatId: Record<string, Array<{ id: number }>>;
    };

    let totalDeleted = 0;
    for (const [chatId, items] of Object.entries(initialData.threadsByChatId)) {
      for (const item of items) {
        const delRes = await engine1.handleRequest(
          new Request(
            `http://localhost/api/admin/chats/${chatId}/messages/${item.id}`,
            { method: 'DELETE' }
          )
        );
        assert.equal(delRes.status, 200);
        totalDeleted += 1;
      }
    }
    assert.ok(totalDeleted > 0, 'Expected seeded messages to exist before deletion');

    // Direct store.load() must return explicit messagesByChatId: {} (not undefined)
    const loadedSnapshot = await store.load();
    assert.ok(loadedSnapshot !== null);
    assert.deepEqual(loadedSnapshot.messagesByChatId, {});

    // Cold engine restart against same SQLite DB must stay empty (no seeded resurrection)
    const coldEngine = createApiEngine({
      runtimeLabel: 'express-node',
      storageLabel: 'sqlite',
      persistence: store,
      forceSyncOnRead: true,
    });
    const coldChatsRes = await coldEngine.handleRequest(
      new Request('http://localhost/api/chats')
    );
    assert.equal(coldChatsRes.status, 200);
    const coldData = (await coldChatsRes.json()) as {
      threadsByChatId: Record<string, unknown[]>;
    };
    assert.deepEqual(coldData.threadsByChatId, {});

    const coldChat4Res = await coldEngine.handleRequest(
      new Request('http://localhost/api/chats/4/messages')
    );
    assert.equal(coldChat4Res.status, 200);
    assert.deepEqual(
      ((await coldChat4Res.json()) as { items: unknown[] }).items,
      []
    );
  } finally {
    await db.dispose();
  }
});

test('Phase 02 + Phase 03 (BUG-09, AUDIT26-14): health ping() runs non-blocking during slow save(), pg tx reads use pinned client, Neon HTTP times out cleanly, and ensureSchema() migrates cleanly', async () => {
  // 1) BUG-09: Concurrent GET /api/admin/health must NOT stall behind an active slow save()
  let inFlightSave = false;
  let pingSawConcurrentSave = false;
  let pingCalls = 0;
  let markSaveStarted: (() => void) | null = null;
  const saveStarted = new Promise<void>((resolve) => {
    markSaveStarted = resolve;
  });

  const lockingPersistence = {
    async load() {
      return null;
    },
    async save() {
      inFlightSave = true;
      markSaveStarted?.();
      await new Promise((resolve) => setTimeout(resolve, 45));
      inFlightSave = false;
    },
    async ping() {
      pingCalls += 1;
      if (inFlightSave) {
        pingSawConcurrentSave = true;
      }
      return true;
    },
  };

  const engine = createApiEngine({
    runtimeLabel: 'express-node',
    storageLabel: 'custom',
    persistence: lockingPersistence,
  });

  const savePromise = engine.handleRequest(
    new Request('http://localhost/api/admin/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Non-Blocking Health Task' }),
    })
  );
  await saveStarted;
  const [healthRes, headRes, saveRes] = await Promise.all([
    engine.handleRequest(new Request('http://localhost/api/admin/health')),
    engine.handleRequest(
      new Request('http://localhost/api/admin/health', { method: 'HEAD' })
    ),
    savePromise,
  ]);
  assert.equal(saveRes.status, 201);
  assert.equal(healthRes.status, 200);
  assert.equal(headRes.status, 200);
  assert.equal(pingCalls, 2);
  assert.equal(
    pingSawConcurrentSave,
    true,
    '/api/admin/health ping() must execute non-blocking even while save() is in flight'
  );

  // 2) BUG-09: pg pool .all() and .get() inside BEGIN..COMMIT use pinned txClient instead of pool.query()
  const { createPgPoolConnector, createNodeNeonHttpConnector } = await import(
    './nodeDbAdapter'
  );
  const poolQueries: string[] = [];
  const clientQueries: string[] = [];
  let clientReleased = false;
  const fakePool = {
    async query(sql: string) {
      poolQueries.push(sql);
      return { rows: [{ ok: 'pool' }] };
    },
    async connect() {
      return {
        async query(sql: string) {
          clientQueries.push(sql);
          return { rows: [{ ok: 'tx-client' }] };
        },
        release() {
          clientReleased = true;
        },
      };
    },
    async end() {},
  };
  const pgConnector = createPgPoolConnector({}, fakePool);
  await pgConnector.exec('BEGIN');
  const allRows = await pgConnector.prepare('SELECT ok FROM t WHERE id = ?').bind(1).all();
  const oneRow = await pgConnector.prepare('SELECT ok FROM t WHERE id = ?').bind(1).get();
  await pgConnector.exec('COMMIT');
  assert.deepEqual(allRows, [{ ok: 'tx-client' }]);
  assert.deepEqual(oneRow, { ok: 'tx-client' });
  assert.equal(poolQueries.length, 0);
  assert.ok(clientQueries.includes('BEGIN'));
  assert.ok(clientQueries.includes('COMMIT'));
  assert.equal(clientReleased, true);

  // 3) BUG-09: Node Neon HTTP connector rejects hung queries after configured timeoutMs
  const hungNodeNeon = createNodeNeonHttpConnector(
    'postgresql://user:pass@ep-timeout.us-east-2.aws.neon.tech/neondb',
    {
      query: () => new Promise(() => {}),
    },
    { timeoutMs: 25 }
  );
  await assert.rejects(
    () => hungNodeNeon.prepare('SELECT 1').all(),
    /Neon HTTP query timed out after 25ms/
  );

  // 4) AUDIT26-14: Fresh SQLite DB skips ALTER TABLE completely, while legacy DB without details column migrates cleanly
  const freshDb = createDatabase(nodeSqlite({ name: ':memory:' }));
  const execCalls: string[] = [];
  const origExec = freshDb.exec.bind(freshDb);
  freshDb.exec = async (sql: string) => {
    execCalls.push(sql);
    return origExec(sql);
  };
  try {
    const freshStore = createSqlStateStore(freshDb, { dialect: 'sqlite' });
    assert.equal(await freshStore.ping?.(), true);
    assert.equal(
      execCalls.some((s) => /ALTER TABLE/i.test(s)),
      false,
      'Fresh SQLite schema must not run spurious ALTER TABLE statements'
    );
  } finally {
    await freshDb.dispose();
  }

  // Legacy pre-Phase 04 SQLite schema missing workspace_tasks.details
  const legacyDb = createDatabase(nodeSqlite({ name: ':memory:' }));
  try {
    await legacyDb.exec(`
      CREATE TABLE workspace_tasks (
        id INTEGER PRIMARY KEY,
        title TEXT NOT NULL,
        linked_chat_id INTEGER,
        status TEXT NOT NULL,
        priority TEXT NOT NULL,
        sort_order INTEGER NOT NULL DEFAULT 0
      )
    `);
    const legacyStore = createSqlStateStore(legacyDb, { dialect: 'sqlite' });
    assert.equal(await legacyStore.ping?.(), true);
    const cols =
      await legacyDb.sql`SELECT name FROM pragma_table_info('workspace_tasks')`;
    assert.equal(
      (cols.rows ?? []).some((r) => (r as Record<string, unknown>).name === 'details'),
      true,
      'Legacy SQLite workspace_tasks table must receive details TEXT migration'
    );
  } finally {
    await legacyDb.dispose();
  }

  // PostgreSQL dialect uses ADD COLUMN IF NOT EXISTS directly with zero errors
  const pgExecLog: string[] = [];
  const pgMockDb = {
    connector: 'postgresql' as const,
    dialect: 'postgresql' as const,
    capabilities: {
      json: true,
      booleans: true,
      arrays: true,
      dates: true,
      uuids: true,
      transactions: true,
    },
    disposed: false,
    exec: async (sql: string) => {
      pgExecLog.push(sql);
      return {};
    },
    sql: async () => ({ rows: [{ ok: 1 }] }),
    prepare: () => {
      throw new Error('unused');
    },
    dispose: async () => undefined,
    [Symbol.asyncDispose]: async () => undefined,
  };
  const pgStore = createSqlStateStore(
    pgMockDb as unknown as Parameters<typeof createSqlStateStore>[0],
    { dialect: 'postgresql' }
  );
  assert.equal(await pgStore.ping?.(), true);
  assert.equal(
    pgExecLog.includes(
      'ALTER TABLE workspace_tasks ADD COLUMN IF NOT EXISTS details TEXT'
    ),
    true
  );
});




