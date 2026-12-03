import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { createDatabase } from 'db0';
import nodeSqlite from 'db0/connectors/node-sqlite';
import { ENTRY_PAGE_IDS, TRG_PAGE_IDS } from '../../App.Config';
import { createApiEngine } from '../apiEngine';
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

  assert.equal(SCHEMA_STATEMENTS.length, 6);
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
      new Request('http://localhost/api/health')
    );
    assert.equal(healthRes.status, 200);
    const healthBody = (await healthRes.json()) as {
      storageMode: string;
    };
    assert.equal(healthBody.storageMode, 'sqlite');

    const patchRes = await engine1.handleRequest(
      new Request('http://localhost/api/config', {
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
      new Request('http://localhost/api/chats/4/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: 'Saved inside SQLite via db0' }),
      })
    );
    assert.equal(msgRes.status, 201);

    const taskRes = await engine1.handleRequest(
      new Request('http://localhost/api/workspace/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Verify persistent SQLite row',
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
      new Request('http://localhost/api/workspace/tasks')
    );
    const tasksBody = (await tasksRes.json()) as {
      tasks: Array<{ title: string }>;
    };
    assert.equal(tasksBody.tasks[0]?.title, 'Verify persistent SQLite row');
  } finally {
    await db2.dispose();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('sqlStateStore handles corrupt JSON rows, future page_configs rows, and DB failures without crashing', async () => {
  const db = createDatabase(nodeSqlite({ name: ':memory:' }));
  try {
    const store = createSqlStateStore(db);
    // First load on empty DB bootstraps tables and returns null
    const initial = await store.load();
    assert.equal(initial, null);

    // Insert a corrupt row + an unregistered future page row directly
    await db.sql`
      INSERT INTO app_config (key, schema_version, value_json, updated_at)
      VALUES ('site', 1, '{broken-json', '2026-12-03T00:00:00Z')
    `;
    await db.sql`
      INSERT INTO page_configs (page_id, page_group, schema_version, config_json, updated_at)
      VALUES ('future-promo-page', 'trg', 1, '{"title":"Future Promo"}', '2026-12-03T00:00:00Z')
    `;

    const hydrated = await store.load();
    assert.ok(hydrated?.appConfig);
    assert.equal(hydrated.appConfig.site.appName, 'Messenger Clone');
  } finally {
    await db.dispose();
  }

  // Verify load() and save() never throw even when underlying DB fails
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
  assert.equal(await brokenStore.load(), null);
  await assert.doesNotReject(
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
    })
  );
});
