import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createDatabase } from 'db0';
import nodeSqlite from 'db0/connectors/node-sqlite';
import { createSqlStateStore } from '../../src/core/db/sqlStateStore';
import {
  CloudflarePagesEnv,
  createPagesApiHandler,
  onRequest,
} from './[[path]]';
import { createNeonPersistence, type D1DatabaseLike } from './edgeDbAdapter';

function invokePagesFunction(
  handler: PagesFunction<CloudflarePagesEnv>,
  path: string,
  init?: RequestInit,
  env: CloudflarePagesEnv = {}
): Promise<Response> {
  const request = new Request(`https://example.pages.dev${path}`, init);
  const context = {
    request,
    functionPath: path,
    waitUntil: () => {},
    passThroughOnException: () => {},
    next: async () => new Response('Not Found', { status: 404 }),
    env,
    params: {},
    data: {},
  } as unknown as Parameters<PagesFunction<CloudflarePagesEnv>>[0];

  return Promise.resolve(handler(context)) as unknown as Promise<Response>;
}

function createMockKvNamespace(initialStore: Record<string, string> = {}): KVNamespace {
  const store = new Map<string, string>(Object.entries(initialStore));
  return {
    async get(key: string, type?: string) {
      const value = store.get(key) ?? null;
      if (value !== null && type === 'json') {
        return JSON.parse(value);
      }
      return value;
    },
    async put(key: string, value: string) {
      store.set(key, value);
    },
  } as unknown as KVNamespace;
}

test('Cloudflare Pages Function default onRequest handles /api/health, HEAD, OPTIONS, and /api/chats', async () => {
  const optionsRes = await invokePagesFunction(onRequest, '/api/config', {
    method: 'OPTIONS',
  });
  assert.equal(optionsRes.status, 204);
  assert.match(optionsRes.headers.get('allow') ?? '', /PATCH/);

  const headRes = await invokePagesFunction(onRequest, '/api/health', {
    method: 'HEAD',
  });
  assert.equal(headRes.status, 200);
  assert.equal(await headRes.text(), '');

  const healthRes = await invokePagesFunction(onRequest, '/api/health');
  assert.equal(healthRes.status, 200);
  assert.equal(healthRes.headers.get('cache-control'), 'no-store');
  const health = (await healthRes.json()) as Record<string, unknown>;
  assert.equal(health.ok, true);
  assert.equal(health.service, 'messenger-clone-api');
  assert.equal('runtime' in health, false);
  assert.equal('storageMode' in health, false);
  assert.equal('storageHealthy' in health, false);

  const defaultBlockedAdminRes = await invokePagesFunction(
    onRequest,
    '/api/admin/health'
  );
  assert.equal(defaultBlockedAdminRes.status, 503);
  assert.equal(
    ((await defaultBlockedAdminRes.json()) as { code: string }).code,
    'ADMIN_AUTH_NOT_CONFIGURED'
  );

  const adminHealthRes = await invokePagesFunction(
    onRequest,
    '/api/admin/health',
    undefined,
    { ALLOW_UNAUTHENTICATED_ADMIN: 'true' }
  );
  assert.equal(adminHealthRes.status, 200);
  const adminHealth = (await adminHealthRes.json()) as {
    ok: boolean;
    service: string;
    runtime: string;
    storageMode: string;
    storageHealthy: boolean;
  };
  assert.equal(adminHealth.ok, true);
  assert.equal(adminHealth.service, 'messenger-clone-api');
  assert.equal(adminHealth.runtime, 'cloudflare-pages-functions');
  assert.equal(adminHealth.storageMode, 'memory');
  assert.equal(adminHealth.storageHealthy, true);

  const chatsRes = await invokePagesFunction(onRequest, '/api/chats');
  assert.equal(chatsRes.status, 200);
  const chatsPayload = (await chatsRes.json()) as {
    chats: unknown[];
    threadsByChatId: Record<string, unknown[]>;
  };
  assert.equal(chatsPayload.chats.length, 9);
  assert.equal(chatsPayload.threadsByChatId['4']?.length, 6);
});

test('Cloudflare Pages Function handles config, chat messages, read/mute, tasks, and profile modes', async () => {
  const handler = createPagesApiHandler({
    requireAdminAuth: false,
    fetchRandomUsers: async () => {
      throw new Error('Simulated edge fetch error');
    },
  });

  // PATCH /api/admin/config
  const patchConfigRes = await invokePagesFunction(handler, '/api/admin/config', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      routing: { autoTrgRouting: true, autoTrgRoutingDelayMs: 2200 },
    }),
  });
  assert.equal(patchConfigRes.status, 200);
  const patchedConfig = (await patchConfigRes.json()) as {
    config: { routing: { autoTrgRouting: boolean; autoTrgRoutingDelayMs: number } };
  };
  assert.equal(patchedConfig.config.routing.autoTrgRouting, true);
  assert.equal(patchedConfig.config.routing.autoTrgRoutingDelayMs, 2200);

  // POST /api/admin/chats/:id/messages + PATCH read/mute
  const msgRes = await invokePagesFunction(handler, '/api/admin/chats/4/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'Edge Worker message' }),
  });
  assert.equal(msgRes.status, 201);
  const msgJson = (await msgRes.json()) as { item: { text: string } };
  assert.equal(msgJson.item.text, 'Edge Worker message');

  const muteRes = await invokePagesFunction(handler, '/api/admin/chats/4/mute', {
    method: 'PATCH',
  });
  assert.equal(muteRes.status, 200);
  assert.equal(((await muteRes.json()) as { chat: { isMuted: boolean } }).chat.isMuted, true);

  const readRes = await invokePagesFunction(handler, '/api/admin/chats/5/read', {
    method: 'PATCH',
  });
  assert.equal(readRes.status, 200);
  assert.equal(((await readRes.json()) as { chat: { isUnread: boolean } }).chat.isUnread, false);

  // POST /api/chats/profiles auto fallback
  const profileRes = await invokePagesFunction(handler, '/api/admin/chats/profiles', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode: 'auto', scope: 'direct', seed: 404 }),
  });
  assert.equal(profileRes.status, 200);
  const profileJson = (await profileRes.json()) as {
    profileConfig: { sourceUsed: string };
  };
  assert.equal(profileJson.profileConfig.sourceUsed, 'builtin-fallback');

  // POST + PATCH /api/workspace/tasks
  const taskCreateRes = await invokePagesFunction(handler, '/api/admin/tasks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Cloudflare Edge Task', linkedChatId: 4 }),
  });
  assert.equal(taskCreateRes.status, 201);
  const createdTask = (await taskCreateRes.json()) as {
    task: { id: number; status: string };
  };
  assert.equal(createdTask.task.status, 'pending');

  const taskCycleRes = await invokePagesFunction(
    handler,
    `/api/admin/tasks/${createdTask.task.id}`,
    { method: 'PATCH' }
  );
  assert.equal(taskCycleRes.status, 200);
  assert.equal(
    ((await taskCycleRes.json()) as { task: { status: string } }).task.status,
    'in_progress'
  );
});

test('Cloudflare Pages Function persists state across isolates via APP_STATE_KV and survives corrupt KV data', async () => {
  const sharedKv = createMockKvNamespace();
  const isolateA = createPagesApiHandler();
  const isolateB = createPagesApiHandler();

  const kvEnv: CloudflarePagesEnv = {
    APP_STATE_KV: sharedKv,
    ALLOW_UNAUTHENTICATED_ADMIN: 'true',
  };

  const kvHealthRes = await invokePagesFunction(
    isolateA,
    '/api/admin/health',
    undefined,
    kvEnv
  );
  assert.equal(kvHealthRes.status, 200);
  assert.equal(
    ((await kvHealthRes.json()) as { storageMode: string }).storageMode,
    'cloudflare-kv'
  );

  // Mutate in isolate A (including per-page config overrides)
  const patchRes = await invokePagesFunction(
    isolateA,
    '/api/admin/config',
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        routing: { autoTrgRouting: true, autoTrgRoutingDelayMs: 1500 },
        pages: {
          'windows-light-page': {
            mainDialogPopup: { headline: 'KV Custom Headline' },
          },
          'support-center': {
            header: { sectionPrefix: 'Help KV' },
          },
        },
      }),
    },
    kvEnv
  );
  assert.equal(patchRes.status, 200);

  const badPagePatchRes = await invokePagesFunction(
    isolateA,
    '/api/admin/config',
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pages: { unknown: { a: 'b' } } }),
    },
    kvEnv
  );
  assert.equal(badPagePatchRes.status, 400);
  assert.equal(((await badPagePatchRes.json()) as { code: string }).code, 'INVALID_APP_CONFIG');

  const taskRes = await invokePagesFunction(
    isolateA,
    '/api/admin/tasks',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'KV Cross-Isolate Task' }),
    },
    kvEnv
  );
  assert.equal(taskRes.status, 201);

  // Read back from separate isolate B using same KV namespace
  const cfgBRes = await invokePagesFunction(
    isolateB,
    '/api/config',
    undefined,
    { APP_STATE_KV: sharedKv }
  );
  const cfgB = (await cfgBRes.json()) as {
    config: {
      routing: { autoTrgRouting: boolean; autoTrgRoutingDelayMs: number };
      pages: {
        'windows-light-page': { mainDialogPopup: { headline: string; confirmLabel: string } };
        'support-center': { header: { sectionPrefix: string } };
      };
    };
  };
  assert.equal(cfgB.config.routing.autoTrgRouting, true);
  assert.equal(cfgB.config.routing.autoTrgRoutingDelayMs, 1500);
  assert.equal(
    cfgB.config.pages['windows-light-page'].mainDialogPopup.headline,
    'KV Custom Headline'
  );
  assert.equal(cfgB.config.pages['windows-light-page'].mainDialogPopup.confirmLabel, 'Confirm');
  assert.equal(
    cfgB.config.pages['support-center'].header.sectionPrefix,
    'Help KV'
  );

  const tasksBRes = await invokePagesFunction(
    isolateB,
    '/api/admin/tasks',
    undefined,
    kvEnv
  );
  const tasksB = (await tasksBRes.json()) as { tasks: Array<{ title: string }> };
  assert.equal(tasksB.tasks[0]?.title, 'KV Cross-Isolate Task');

  // Failing / throwing KV still serves read-only GETs safely and returns 503 on writes/health
  const brokenKv = {
    async get() {
      throw new Error('KV read outage');
    },
    async put() {
      throw new Error('KV write outage');
    },
  } as unknown as KVNamespace;

  const brokenKvHandler = createPagesApiHandler();
  const brokenKvAdminEnv: CloudflarePagesEnv = {
    APP_STATE_KV: brokenKv,
    ALLOW_UNAUTHENTICATED_ADMIN: 'true',
  };
  const fallbackRes = await invokePagesFunction(
    brokenKvHandler,
    '/api/chats',
    undefined,
    { APP_STATE_KV: brokenKv }
  );
  assert.equal(fallbackRes.status, 200);

  const brokenKvHealth = await invokePagesFunction(
    brokenKvHandler,
    '/api/admin/health',
    undefined,
    brokenKvAdminEnv
  );
  assert.equal(brokenKvHealth.status, 503);
  const brokenKvHealthJson = (await brokenKvHealth.json()) as {
    ok: boolean;
    storageHealthy: boolean;
  };
  assert.equal(brokenKvHealthJson.ok, false);
  assert.equal(brokenKvHealthJson.storageHealthy, false);

  const brokenKvWrite = await invokePagesFunction(
    brokenKvHandler,
    '/api/admin/tasks',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Should fail on KV outage' }),
    },
    brokenKvAdminEnv
  );
  assert.equal(brokenKvWrite.status, 503);
  assert.equal(
    ((await brokenKvWrite.json()) as { code: string }).code,
    'STORAGE_WRITE_FAILED'
  );
});

test('Cloudflare Pages Function guards malformed JSON, oversized payloads, invalid IDs, and unknown routes', async () => {
  const handler = createPagesApiHandler({ requireAdminAuth: false });

  const badJsonRes = await invokePagesFunction(handler, '/api/admin/config', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: '{invalid-json',
  });
  assert.equal(badJsonRes.status, 400);
  assert.equal(((await badJsonRes.json()) as { code: string }).code, 'INVALID_JSON');

  const tooLargeRes = await invokePagesFunction(handler, '/api/admin/chats/4/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'a'.repeat(110_000) }),
  });
  assert.equal(tooLargeRes.status, 413);
  assert.equal(
    ((await tooLargeRes.json()) as { code: string }).code,
    'PAYLOAD_TOO_LARGE'
  );

  const badIdRes = await invokePagesFunction(handler, '/api/chats/xyz/messages');
  assert.equal(badIdRes.status, 400);
  assert.equal(((await badIdRes.json()) as { code: string }).code, 'INVALID_CHAT_ID');

  const notFoundRes = await invokePagesFunction(handler, '/api/does-not-exist');
  assert.equal(notFoundRes.status, 404);
  assert.equal(((await notFoundRes.json()) as { code: string }).code, 'NOT_FOUND');
});

function createMockD1Database(): {
  d1: D1Database;
  getBatchCallCount: () => number;
  close: () => void;
} {
  const builtinSqlite = (
    process as unknown as {
      getBuiltinModule?: (id: string) => {
        DatabaseSync: new (path: string) => {
          exec: (sql: string) => void;
          prepare: (sql: string) => {
            all: (...params: unknown[]) => unknown[];
            run: (...params: unknown[]) => unknown;
            get: (...params: unknown[]) => unknown;
          };
          close: () => void;
        };
      };
    }
  ).getBuiltinModule?.('node:sqlite');

  if (!builtinSqlite) {
    throw new Error('node:sqlite built-in required for D1 unit test');
  }

  const sqlite = new builtinSqlite.DatabaseSync(':memory:');
  let batchCallCount = 0;

  const d1Like: D1DatabaseLike = {
    async exec(query: string) {
      sqlite.exec(query);
      return { count: 1, duration: 0 };
    },
    prepare(query: string) {
      const stmt = sqlite.prepare(query);
      return {
        bind(...values: unknown[]) {
          return {
            async all() {
              return { results: stmt.all(...values) };
            },
            async run() {
              stmt.run(...values);
              return { success: true };
            },
            async first() {
              return stmt.get(...values) ?? null;
            },
          };
        },
      };
    },
    async batch(statements) {
      batchCallCount += 1;
      sqlite.exec('BEGIN IMMEDIATE');
      try {
        const results: unknown[] = [];
        for (const stmt of statements) {
          results.push(await stmt.run());
        }
        sqlite.exec('COMMIT');
        return results;
      } catch (err) {
        sqlite.exec('ROLLBACK');
        throw err;
      }
    },
  };

  return {
    d1: d1Like as unknown as D1Database,
    getBatchCallCount: () => batchCallCount,
    close: () => sqlite.close(),
  };
}

test('Cloudflare Pages edge files contain zero node: imports and reject invalid Neon URLs', () => {
  const adapterSource = fs.readFileSync(
    path.resolve(process.cwd(), 'functions/api/edgeDbAdapter.ts'),
    'utf8'
  );
  const handlerSource = fs.readFileSync(
    path.resolve(process.cwd(), 'functions/api/[[path]].ts'),
    'utf8'
  );
  assert.doesNotMatch(adapterSource, /from\s+['"]node:|getBuiltinModule/);
  assert.doesNotMatch(handlerSource, /from\s+['"]node:|getBuiltinModule/);

  assert.throws(
    () => createNeonPersistence('mysql://user:pass@host/db'),
    /Invalid DATABASE_URL/
  );
  const realNeonStore = createNeonPersistence(
    'postgresql://user:pass@ep-cool.us-east-2.aws.neon.tech/neondb'
  );
  assert.equal(typeof realNeonStore.load, 'function');
  assert.equal(typeof realNeonStore.save, 'function');
});

test('Cloudflare Pages Function persists state across isolates via D1 DB binding using D1 batch()', async () => {
  const { d1, getBatchCallCount, close } = createMockD1Database();
  try {
    const isolateA = createPagesApiHandler();
    const isolateB = createPagesApiHandler();
    const d1AdminEnv: CloudflarePagesEnv = {
      DB: d1,
      ALLOW_UNAUTHENTICATED_ADMIN: 'true',
    };

    const healthA = await invokePagesFunction(isolateA, '/api/admin/health', undefined, d1AdminEnv);
    assert.equal(healthA.status, 200);
    const healthJson = (await healthA.json()) as {
      storageMode: string;
      storageHealthy: boolean;
    };
    assert.equal(healthJson.storageMode, 'cloudflare-d1');
    assert.equal(healthJson.storageHealthy, true);

    const patchRes = await invokePagesFunction(
      isolateA,
      '/api/admin/config',
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          routing: { activeEntryPageId: 'instagram-direct' },
          pages: {
            'facebook-messenger': {
              entryPopup: { brandTitle: 'Messenger D1' },
            },
            'windows-light-page': {
              mainDialogPopup: { headline: 'D1 Headline' },
            },
          },
        }),
      },
      d1AdminEnv
    );
    assert.equal(patchRes.status, 200);

    const msgRes = await invokePagesFunction(
      isolateA,
      '/api/admin/chats/4/messages',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: 'Persisted in Cloudflare D1' }),
      },
      d1AdminEnv
    );
    assert.equal(msgRes.status, 201);

    const taskRes = await invokePagesFunction(
      isolateA,
      '/api/admin/tasks',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'D1 Edge Task', linkedChatId: 4 }),
      },
      d1AdminEnv
    );
    assert.equal(taskRes.status, 201);
    assert.equal(getBatchCallCount(), 3);

    // Separate Worker isolate B reads from same D1 database
    const configBRes = await invokePagesFunction(isolateB, '/api/config', undefined, {
      DB: d1,
    });
    const configB = (await configBRes.json()) as {
      config: {
        routing: { activeEntryPageId: string };
        pages: {
          'facebook-messenger': { entryPopup: { brandTitle: string } };
          'windows-light-page': { mainDialogPopup: { headline: string } };
        };
      };
    };
    assert.equal(configB.config.routing.activeEntryPageId, 'instagram-direct');
    assert.equal(
      configB.config.pages['facebook-messenger'].entryPopup.brandTitle,
      'Messenger D1'
    );
    assert.equal(
      configB.config.pages['windows-light-page'].mainDialogPopup.headline,
      'D1 Headline'
    );

    const msgsBRes = await invokePagesFunction(
      isolateB,
      '/api/chats/4/messages',
      undefined,
      { DB: d1 }
    );
    const msgsB = (await msgsBRes.json()) as { items: Array<{ text?: string }> };
    assert.equal(
      msgsB.items[msgsB.items.length - 1]?.text,
      'Persisted in Cloudflare D1'
    );

    const tasksBRes = await invokePagesFunction(
      isolateB,
      '/api/admin/tasks',
      undefined,
      d1AdminEnv
    );
    const tasksB = (await tasksBRes.json()) as { tasks: Array<{ title: string }> };
    assert.equal(tasksB.tasks[0]?.title, 'D1 Edge Task');
  } finally {
    close();
  }
});

test('Cloudflare Pages Function enforces DB -> DATABASE_URL -> APP_STATE_KV -> memory precedence and reports 503 on D1 write/health outage', async () => {
  const { d1, close } = createMockD1Database();
  const backingNeonDb = createDatabase(nodeSqlite({ name: ':memory:' }));
  const neonStore = createSqlStateStore(backingNeonDb, { dialect: 'postgresql' });
  const sharedKv = createMockKvNamespace();

  try {
    const handler = createPagesApiHandler({
      createNeonPersistenceOverride: () => neonStore,
    });
    const neonUrl = 'postgresql://user:pass@ep-demo.us-east-2.aws.neon.tech/neondb';

    // 1. DB + DATABASE_URL + APP_STATE_KV present -> D1 wins
    const d1First = await invokePagesFunction(handler, '/api/admin/health', undefined, {
      DB: d1,
      DATABASE_URL: neonUrl,
      APP_STATE_KV: sharedKv,
      ALLOW_UNAUTHENTICATED_ADMIN: 'true',
    });
    assert.equal(((await d1First.json()) as { storageMode: string }).storageMode, 'cloudflare-d1');

    // 2. DATABASE_URL + APP_STATE_KV present (no D1) -> Neon Postgres wins
    const neonSecond = await invokePagesFunction(handler, '/api/admin/health', undefined, {
      DATABASE_URL: neonUrl,
      APP_STATE_KV: sharedKv,
      ALLOW_UNAUTHENTICATED_ADMIN: 'true',
    });
    assert.equal(((await neonSecond.json()) as { storageMode: string }).storageMode, 'postgresql');

    const neonSaveRes = await invokePagesFunction(
      handler,
      '/api/admin/config',
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ popup: { continueLabel: 'Continue Neon' } }),
      },
      { DATABASE_URL: neonUrl, ALLOW_UNAUTHENTICATED_ADMIN: 'true' }
    );
    assert.equal(neonSaveRes.status, 200);

    const neonIsolateB = createPagesApiHandler({
      createNeonPersistenceOverride: () => neonStore,
    });
    const neonReloadRes = await invokePagesFunction(
      neonIsolateB,
      '/api/config',
      undefined,
      { DATABASE_URL: neonUrl }
    );
    const neonReloadJson = (await neonReloadRes.json()) as {
      config: { popup: { continueLabel: string } };
    };
    assert.equal(neonReloadJson.config.popup.continueLabel, 'Continue Neon');

    // 3. Invalid DATABASE_URL falls through cleanly to APP_STATE_KV -> memory
    const kvFallback = await invokePagesFunction(handler, '/api/admin/health', undefined, {
      DATABASE_URL: 'invalid://url',
      APP_STATE_KV: sharedKv,
      ALLOW_UNAUTHENTICATED_ADMIN: 'true',
    });
    assert.equal(((await kvFallback.json()) as { storageMode: string }).storageMode, 'cloudflare-kv');

    // 4. Failing D1 binding still serves read-only GETs cleanly, reports 503 on /api/health, and returns 503 STORAGE_WRITE_FAILED on writes
    const brokenD1 = {
      async exec() {
        throw new Error('D1 exec outage');
      },
      prepare() {
        throw new Error('D1 prepare outage');
      },
    } as unknown as D1Database;

    const brokenD1Handler = createPagesApiHandler();
    const outageHealthRes = await invokePagesFunction(
      brokenD1Handler,
      '/api/health',
      undefined,
      { DB: brokenD1 }
    );
    assert.equal(outageHealthRes.status, 503);

    const outageChatsRes = await invokePagesFunction(
      brokenD1Handler,
      '/api/chats',
      undefined,
      { DB: brokenD1 }
    );
    assert.equal(outageChatsRes.status, 200);

    const outageMsgRes = await invokePagesFunction(
      brokenD1Handler,
      '/api/admin/chats/4/messages',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: 'Rejected during D1 outage' }),
      },
      { DB: brokenD1, ALLOW_UNAUTHENTICATED_ADMIN: 'true' }
    );
    assert.equal(outageMsgRes.status, 503);
    assert.equal(
      ((await outageMsgRes.json()) as { code: string }).code,
      'STORAGE_WRITE_FAILED'
    );
  } finally {
    close();
    await backingNeonDb.dispose();
  }
});

test('Edge createNeonPersistence executes stateless HTTP $1..$n queries and atomic transaction() batches without WebSockets', async () => {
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
  const sqlite = new builtinSqlite.DatabaseSync(':memory:');
  let httpTransactionCalls = 0;
  let sawDollarPlaceholders = false;

  const runTranslatedSql = (pgSql: string, params: unknown[] = []) => {
    if (/\$\d+/.test(pgSql)) {
      sawDollarPlaceholders = true;
    }
    const sqliteSql = pgSql.replace(/\$\d+/g, '?');
    const trimmed = sqliteSql.trim();
    if (/^select\b/i.test(trimmed)) {
      return { rows: sqlite.prepare(sqliteSql).all(...params) };
    }
    if (params.length === 0) {
      sqlite.exec(sqliteSql);
      return { rows: [] };
    }
    sqlite.prepare(sqliteSql).run(...params);
    return { rows: [] };
  };

  try {
    const neonPersistence = createNeonPersistence(
      'postgresql://user:pass@ep-edge.us-east-2.aws.neon.tech/neondb',
      {
        async query(sql, params = []) {
          return runTranslatedSql(sql, params);
        },
        async transaction(fn) {
          httpTransactionCalls += 1;
          sqlite.exec('BEGIN IMMEDIATE');
          try {
            const ops = fn({
              query: (sql, params = []) => ({ sql, params }),
            }) as Array<{ sql: string; params: unknown[] }>;
            const out: unknown[] = [];
            for (const op of ops) {
              out.push(runTranslatedSql(op.sql, op.params));
            }
            sqlite.exec('COMMIT');
            return out;
          } catch (err) {
            sqlite.exec('ROLLBACK');
            throw err;
          }
        },
      }
    );

    const handler = createPagesApiHandler({
      createNeonPersistenceOverride: () => neonPersistence,
    });
    const neonEnv: CloudflarePagesEnv = {
      DATABASE_URL:
        'postgresql://user:pass@ep-edge.us-east-2.aws.neon.tech/neondb',
      ALLOW_UNAUTHENTICATED_ADMIN: 'true',
    };

    const healthRes = await invokePagesFunction(
      handler,
      '/api/admin/health',
      undefined,
      neonEnv
    );
    assert.equal(healthRes.status, 200);
    assert.equal(
      ((await healthRes.json()) as { storageHealthy: boolean }).storageHealthy,
      true
    );

    const taskRes = await invokePagesFunction(
      handler,
      '/api/admin/tasks',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Neon HTTP Edge Task', linkedChatId: 2 }),
      },
      neonEnv
    );
    assert.equal(taskRes.status, 201);
    assert.equal(httpTransactionCalls, 1);
    assert.equal(sawDollarPlaceholders, true);

    const isolate2 = createPagesApiHandler({
      createNeonPersistenceOverride: () => neonPersistence,
    });
    const listRes = await invokePagesFunction(
      isolate2,
      '/api/admin/tasks',
      undefined,
      neonEnv
    );
    const listJson = (await listRes.json()) as {
      tasks: Array<{ title: string }>;
    };
    assert.equal(listJson.tasks[0]?.title, 'Neon HTTP Edge Task');
  } finally {
    sqlite.close();
  }
});

test('Cloudflare Pages Function enforces API_AUTH_TOKEN, CORS_ALLOWED_ORIGIN, Content-Type 415, and RATE_LIMIT_MAX_MUTATING_PER_MIN from env', async () => {
  const handler = createPagesApiHandler();
  const secEnv: CloudflarePagesEnv = {
    API_AUTH_TOKEN: 'edge-token-xyz',
    CORS_ALLOWED_ORIGIN: 'https://edge.example.com',
    RATE_LIMIT_MAX_MUTATING_PER_MIN: '1',
  };

  const optRes = await invokePagesFunction(
    handler,
    '/api/config',
    { method: 'OPTIONS' },
    secEnv
  );
  assert.equal(optRes.status, 204);
  assert.equal(
    optRes.headers.get('access-control-allow-origin'),
    'https://edge.example.com'
  );

  // Unauthenticated mutation -> 401
  const unauthRes = await invokePagesFunction(
    handler,
    '/api/admin/chats/4/mute',
    { method: 'PATCH' },
    secEnv
  );
  assert.equal(unauthRes.status, 401);
  assert.equal(
    ((await unauthRes.json()) as { code: string }).code,
    'UNAUTHORIZED'
  );

  // Wrong Content-Type on body -> 415
  const badContentType = await invokePagesFunction(
    handler,
    '/api/admin/tasks',
    {
      method: 'POST',
      headers: {
        Authorization: 'Bearer edge-token-xyz',
        'Content-Type': 'text/plain',
      },
      body: JSON.stringify({ title: 'Edge Task' }),
    },
    secEnv
  );
  assert.equal(badContentType.status, 415);

  // Valid authenticated mutation #1 -> 201
  const okMutation = await invokePagesFunction(
    handler,
    '/api/admin/tasks',
    {
      method: 'POST',
      headers: {
        Authorization: 'Bearer edge-token-xyz',
        'Content-Type': 'application/json',
        'CF-Connecting-IP': '198.51.100.7',
      },
      body: JSON.stringify({ title: 'Edge Protected Task' }),
    },
    secEnv
  );
  assert.equal(okMutation.status, 201);

  // Mutation #2 from same IP exceeds RATE_LIMIT_MAX_MUTATING_PER_MIN=1 -> 429
  const rateLimited = await invokePagesFunction(
    handler,
    '/api/admin/tasks',
    {
      method: 'POST',
      headers: {
        Authorization: 'Bearer edge-token-xyz',
        'Content-Type': 'application/json',
        'CF-Connecting-IP': '198.51.100.7',
      },
      body: JSON.stringify({ title: 'Edge Rate Limited Task' }),
    },
    secEnv
  );
  assert.equal(rateLimited.status, 429);
  assert.equal(
    ((await rateLimited.json()) as { code: string }).code,
    'RATE_LIMITED'
  );
});

test('Cloudflare Pages Function keys D1 and KV engine caches by env security options on shared bindings', async () => {
  const { d1, close } = createMockD1Database();
  const { kv } = createMockKvNamespace();
  const handler = createPagesApiHandler();

  try {
    // Same D1 binding without auth -> 200 on GET /api/config
    const d1Public = await invokePagesFunction(handler, '/api/config', undefined, {
      DB: d1,
    });
    assert.equal(d1Public.status, 200);

    // Same D1 binding WITH API_AUTH_TOKEN + REQUIRE_AUTH_FOR_READS -> must NOT reuse cached unauthenticated engine
    const d1ProtectedUnauth = await invokePagesFunction(
      handler,
      '/api/config',
      undefined,
      {
        DB: d1,
        API_AUTH_TOKEN: 'd1-secret-token',
        REQUIRE_AUTH_FOR_READS: 'true',
      }
    );
    assert.equal(d1ProtectedUnauth.status, 401);

    const d1ProtectedAuth = await invokePagesFunction(
      handler,
      '/api/config',
      { headers: { Authorization: 'Bearer d1-secret-token' } },
      {
        DB: d1,
        API_AUTH_TOKEN: 'd1-secret-token',
        REQUIRE_AUTH_FOR_READS: 'true',
      }
    );
    assert.equal(d1ProtectedAuth.status, 200);

    // Same KV binding without auth -> 200, then with auth -> 401 when unauthenticated
    const kvPublic = await invokePagesFunction(handler, '/api/config', undefined, {
      APP_STATE_KV: kv,
    });
    assert.equal(kvPublic.status, 200);

    const kvProtectedUnauth = await invokePagesFunction(
      handler,
      '/api/config',
      undefined,
      {
        APP_STATE_KV: kv,
        API_AUTH_TOKEN: 'kv-secret-token',
        REQUIRE_AUTH_FOR_READS: 'true',
      }
    );
    assert.equal(kvProtectedUnauth.status, 401);
  } finally {
    close();
  }
});

test('Phase 02 (PROD-05): Cloudflare Pages Function enforces context.env security flags even when custom options.persistence is provided', async () => {
  let savedSnapshot: unknown = null;
  const handler = createPagesApiHandler({
    persistence: {
      async load() {
        return savedSnapshot as null;
      },
      async save(snapshot) {
        savedSnapshot = snapshot;
      },
    },
  });

  const env: CloudflarePagesEnv = {
    API_AUTH_TOKEN: 'custom-persistence-secret',
    REQUIRE_AUTH_FOR_READS: 'true',
    CORS_ALLOWED_ORIGIN: 'https://custom.example.com',
  };

  const unauthRead = await invokePagesFunction(handler, '/api/config', undefined, env);
  assert.equal(unauthRead.status, 401);

  const authRead = await invokePagesFunction(
    handler,
    '/api/config',
    { headers: { Authorization: 'Bearer custom-persistence-secret' } },
    env
  );
  assert.equal(authRead.status, 200);
  assert.equal(
    authRead.headers.get('access-control-allow-origin'),
    'https://custom.example.com'
  );
});

test('Phase 01 (AUDIT20-02, AUDIT20-03): fail-closed load outage blocks stale overwrite and D1 batch obeys 100-param SQL cap beyond 105 messages/tasks', async () => {
  // 1) AUDIT20-02: If persistence.load() fails before a mutating request, engine returns 503 and NEVER calls save()
  let saveCalls = 0;
  const failReadHandler = createPagesApiHandler({
    requireAdminAuth: false,
    persistence: {
      async load() {
        throw new Error('Transient read outage');
      },
      async save() {
        saveCalls += 1;
      },
    },
  });
  const blockedWrite = await invokePagesFunction(
    failReadHandler,
    '/api/admin/tasks',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Must Not Overwrite Live DB' }),
    }
  );
  assert.equal(blockedWrite.status, 503);
  assert.equal(
    ((await blockedWrite.json()) as { code: string }).code,
    'STORAGE_WRITE_FAILED'
  );
  assert.equal(saveCalls, 0, 'save() must not run when pre-mutation load() fails');

  // 2) AUDIT20-03: Enforce Cloudflare D1 hard 100-parameter cap per statement and save >105 messages & >105 tasks
  const { d1: baseD1, close } = createMockD1Database();
  const strictD1 = {
    exec: baseD1.exec.bind(baseD1),
    batch: baseD1.batch.bind(baseD1),
    prepare(query: string) {
      const stmt = baseD1.prepare(query);
      return {
        bind(...values: unknown[]) {
          if (values.length > 100) {
            throw new Error(
              `D1_ERROR: too many SQL variables (${values.length} > 100)`
            );
          }
          return stmt.bind(...values);
        },
      };
    },
  } as unknown as D1Database;

  try {
    const handler = createPagesApiHandler({ rateLimitMaxMutatingPerMinute: 500 });
    const strictD1AdminEnv: CloudflarePagesEnv = {
      DB: strictD1,
      ALLOW_UNAUTHENTICATED_ADMIN: 'true',
    };
    for (let i = 1; i <= 105; i += 1) {
      const msgRes = await invokePagesFunction(
        handler,
        '/api/admin/chats/1/messages',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: `D1 Stress Message #${i}` }),
        },
        strictD1AdminEnv
      );
      assert.equal(msgRes.status, 201);
    }
    for (let i = 1; i <= 105; i += 1) {
      const taskRes = await invokePagesFunction(
        handler,
        '/api/admin/tasks',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: `D1 Stress Task #${i}`, linkedChatId: 1 }),
        },
        strictD1AdminEnv
      );
      assert.equal(taskRes.status, 201);
    }

    // Verify a cold isolate reads back all persisted rows cleanly
    const coldIsolate = createPagesApiHandler();
    const msgsRes = await invokePagesFunction(
      coldIsolate,
      '/api/chats/1/messages',
      undefined,
      { DB: strictD1 }
    );
    const msgsJson = (await msgsRes.json()) as { items: Array<{ text?: string }> };
    assert.ok(msgsJson.items.length >= 106);
    assert.equal(
      msgsJson.items[msgsJson.items.length - 1]?.text,
      'D1 Stress Message #105'
    );

    const tasksRes = await invokePagesFunction(
      coldIsolate,
      '/api/admin/tasks',
      undefined,
      strictD1AdminEnv
    );
    const tasksJson = (await tasksRes.json()) as { tasks: Array<{ title: string }> };
    assert.ok(tasksJson.tasks.length >= 105);
    assert.equal(tasksJson.tasks[0]?.title, 'D1 Stress Task #105');
  } finally {
    close();
  }
});

test('Phase 01 (ADMIN-01, ADMIN-02, ADMIN-05): Cloudflare Pages Function enforces admin read auth and handles /api/admin/schema + config reset', async () => {
  const handler = createPagesApiHandler();
  const env: CloudflarePagesEnv = {
    API_AUTH_TOKEN: 'cf-admin-secret',
    REQUIRE_AUTH_FOR_READS: 'false',
  };

  // Public read succeeds, /api/admin/schema requires token
  const publicConfig = await invokePagesFunction(handler, '/api/config', undefined, env);
  assert.equal(publicConfig.status, 200);

  const unauthAdminSchema = await invokePagesFunction(
    handler,
    '/api/admin/schema',
    undefined,
    env
  );
  assert.equal(unauthAdminSchema.status, 401);

  const authAdminSchema = await invokePagesFunction(
    handler,
    '/api/admin/schema',
    { headers: { Authorization: 'Bearer cf-admin-secret' } },
    env
  );
  assert.equal(authAdminSchema.status, 200);
  const schemaData = (await authAdminSchema.json()) as { entryPageIds: string[] };
  assert.ok(schemaData.entryPageIds.includes('facebook-messenger'));

  const resetRes = await invokePagesFunction(
    handler,
    '/api/admin/config/reset',
    {
      method: 'POST',
      headers: { Authorization: 'Bearer cf-admin-secret' },
    },
    env
  );
  assert.equal(resetRes.status, 200);
});

test('Phase 01 (PUBLIC-READONLY-ADMIN-V2): Edge blocks public writes with 403 ADMIN_ONLY, serves ETag/304 on /api/config, and supports config rollback', async () => {
  const handler = createPagesApiHandler({ requireAdminAuth: false });

  const pubPatch = await invokePagesFunction(handler, '/api/config', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ site: { appName: 'Blocked' } }),
  });
  assert.equal(pubPatch.status, 403);
  assert.equal(((await pubPatch.json()) as { code: string }).code, 'ADMIN_ONLY');

  const pubTask = await invokePagesFunction(handler, '/api/workspace/tasks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Blocked' }),
  });
  assert.equal(pubTask.status, 403);

  const cfgRes = await invokePagesFunction(handler, '/api/config');
  assert.equal(cfgRes.status, 200);
  const etag = cfgRes.headers.get('etag');
  assert.ok(etag && etag.startsWith('"cfg-'));
  assert.equal(
    cfgRes.headers.get('cache-control'),
    'public, max-age=0, must-revalidate'
  );
  assert.equal(cfgRes.headers.get('vary'), 'Origin');

  const notModified = await invokePagesFunction(handler, '/api/config', {
    headers: { 'If-None-Match': etag },
  });
  assert.equal(notModified.status, 304);

  const patchRes = await invokePagesFunction(handler, '/api/admin/config', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ site: { appName: 'Edge V2 App' } }),
  });
  assert.equal(patchRes.status, 200);

  const historyRes = await invokePagesFunction(handler, '/api/admin/config/history');
  assert.equal(historyRes.status, 200);
  const historyJson = (await historyRes.json()) as {
    history: Array<{ id: string; config: { site: { appName: string } } }>;
  };
  assert.equal(historyJson.history.length, 1);

  const rollbackRes = await invokePagesFunction(handler, '/api/admin/config/rollback', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: historyJson.history[0]?.id }),
  });
  assert.equal(rollbackRes.status, 200);
  const rollbackJson = (await rollbackRes.json()) as {
    config: { site: { appName: string } };
  };
  assert.notEqual(rollbackJson.config.site.appName, 'Edge V2 App');
});

test('Phase 02 (AUDIT25-03, 04, 16): Edge enforces REQUIRE_ADMIN_AUTH fail-closed 503, private auth /api/config cache, and multi-origin CORS allowlist', async () => {
  const handler = createPagesApiHandler();

  // 1) REQUIRE_ADMIN_AUTH=true without API_AUTH_TOKEN blocks /api/admin/* with 503 ADMIN_AUTH_NOT_CONFIGURED
  const failClosedRes = await invokePagesFunction(
    handler,
    '/api/admin/health',
    undefined,
    { REQUIRE_ADMIN_AUTH: 'true' }
  );
  assert.equal(failClosedRes.status, 503);
  assert.equal(
    ((await failClosedRes.json()) as { code: string }).code,
    'ADMIN_AUTH_NOT_CONFIGURED'
  );

  // Public /api/config remains readable even when admin API fails closed
  const pubRead = await invokePagesFunction(
    handler,
    '/api/config',
    undefined,
    { REQUIRE_ADMIN_AUTH: 'true' }
  );
  assert.equal(pubRead.status, 200);

  // 2) Auth-protected /api/config sends private, no-store + Vary
  const authEnv: CloudflarePagesEnv = {
    API_AUTH_TOKEN: 'edge-phase02-token',
    REQUIRE_AUTH_FOR_READS: 'true',
    CORS_ALLOWED_ORIGIN: 'https://admin.edge.test, https://studio.edge.test',
  };
  const authCfg = await invokePagesFunction(
    handler,
    '/api/config',
    {
      headers: {
        Authorization: 'Bearer edge-phase02-token',
        Origin: 'https://studio.edge.test',
      },
    },
    authEnv
  );
  assert.equal(authCfg.status, 200);
  assert.equal(authCfg.headers.get('cache-control'), 'private, no-store');
  assert.equal(authCfg.headers.get('vary'), 'Origin, Authorization, X-Api-Key');
  assert.equal(
    authCfg.headers.get('access-control-allow-origin'),
    'https://studio.edge.test'
  );

  // 3) Disallowed origin gets no Access-Control-Allow-Origin
  const disallowed = await invokePagesFunction(
    handler,
    '/api/health',
    { headers: { Origin: 'https://untrusted.edge.test' } },
    authEnv
  );
  assert.equal(disallowed.status, 200);
  assert.equal(disallowed.headers.get('access-control-allow-origin'), null);
  assert.equal(disallowed.headers.get('vary'), 'Origin');
});

test('Phase 01 (AUDIT26-01, 03, 04): Edge fails closed on /api/admin/* with persistent bindings, returns 503 STORAGE_INIT_FAILED on Neon init error, and strips wildcard CORS with auth token', async () => {
  const { d1, close } = createMockD1Database();
  const sharedKv = createMockKvNamespace();
  const neonUrl = 'postgresql://user:pass@ep-prod.us-east-2.aws.neon.tech/neondb';

  try {
    const handler = createPagesApiHandler();

    // 1) AUDIT26-01: Persistent bindings WITHOUT NODE_ENV=production or API_AUTH_TOKEN fail closed (503) on /api/admin/*
    for (const boundEnv of [
      { DB: d1 },
      { APP_STATE_KV: sharedKv },
      { DATABASE_URL: neonUrl },
    ] as CloudflarePagesEnv[]) {
      const adminBlocked = await invokePagesFunction(
        handler,
        '/api/admin/health',
        undefined,
        boundEnv
      );
      assert.equal(adminBlocked.status, 503);
      assert.equal(
        ((await adminBlocked.json()) as { code: string }).code,
        'ADMIN_AUTH_NOT_CONFIGURED'
      );

      // Public read routes still succeed when admin fails closed (skip live network Neon URL by checking D1 & KV)
      if (!boundEnv.DATABASE_URL) {
        const publicConfig = await invokePagesFunction(
          handler,
          '/api/config',
          undefined,
          boundEnv
        );
        assert.equal(publicConfig.status, 200);
      }
    }

    // With API_AUTH_TOKEN configured, D1 binding enforces 401 without token and 200 with token
    const d1Unauth = await invokePagesFunction(
      handler,
      '/api/admin/health',
      undefined,
      { DB: d1, API_AUTH_TOKEN: 'edge-bound-secret' }
    );
    assert.equal(d1Unauth.status, 401);

    const d1Auth = await invokePagesFunction(
      handler,
      '/api/admin/health',
      { headers: { Authorization: 'Bearer edge-bound-secret' } },
      { DB: d1, API_AUTH_TOKEN: 'edge-bound-secret' }
    );
    assert.equal(d1Auth.status, 200);

    // 2) AUDIT26-03: Neon initialization failure returns 503 STORAGE_INIT_FAILED instead of falling through to KV/memory
    const failingNeonHandler = createPagesApiHandler({
      createNeonPersistenceOverride: () => {
        throw new Error('Simulated Neon client boot failure');
      },
    });
    const neonInitErr = await invokePagesFunction(
      failingNeonHandler,
      '/api/config',
      { headers: { Origin: 'https://admin.edge.test' } },
      {
        DATABASE_URL: neonUrl,
        APP_STATE_KV: sharedKv,
        API_AUTH_TOKEN: 'edge-neon-secret',
        CORS_ALLOWED_ORIGIN: '*, https://admin.edge.test',
      }
    );
    assert.equal(neonInitErr.status, 503);
    assert.equal(neonInitErr.headers.get('cache-control'), 'no-store');
    assert.equal(
      neonInitErr.headers.get('access-control-allow-origin'),
      'https://admin.edge.test'
    );
    assert.equal(
      ((await neonInitErr.json()) as { code: string }).code,
      'STORAGE_INIT_FAILED'
    );

    // 3) AUDIT26-04: Explicit CORS_ALLOWED_ORIGIN=* is ignored when API_AUTH_TOKEN is set
    const wildcardAuthRes = await invokePagesFunction(
      handler,
      '/api/health',
      { headers: { Origin: 'https://evil.example.com' } },
      { API_AUTH_TOKEN: 'edge-cors-secret', CORS_ALLOWED_ORIGIN: '*' }
    );
    assert.equal(wildcardAuthRes.status, 200);
    assert.equal(wildcardAuthRes.headers.get('access-control-allow-origin'), null);

    // Mixed allowlist strips '*' while retaining explicit trusted origins
    const mixedAllowed = await invokePagesFunction(
      handler,
      '/api/health',
      { headers: { Origin: 'https://admin.edge.test' } },
      {
        API_AUTH_TOKEN: 'edge-cors-secret',
        CORS_ALLOWED_ORIGIN: '*, https://admin.edge.test',
      }
    );
    assert.equal(
      mixedAllowed.headers.get('access-control-allow-origin'),
      'https://admin.edge.test'
    );

    const mixedDisallowed = await invokePagesFunction(
      handler,
      '/api/health',
      { headers: { Origin: 'https://evil.edge.test' } },
      {
        API_AUTH_TOKEN: 'edge-cors-secret',
        CORS_ALLOWED_ORIGIN: '*, https://admin.edge.test',
      }
    );
    assert.equal(mixedDisallowed.headers.get('access-control-allow-origin'), null);
  } finally {
    close();
  }
});

test('Phase 03 (BUG-05, BUG-09, BUG-13): D1 differential pruning avoids full-table deletes, Neon HTTP enforces timeout, KV detects stale revisions, and chat reads emit ETag/304', async () => {
  const { createKvStateStore, KvRevisionConflictError } = await import(
    './kvStateStore'
  );
  const { d1: baseD1, close } = createMockD1Database();
  const preparedSqlLog: string[] = [];
  const loggingD1 = {
    exec: baseD1.exec.bind(baseD1),
    batch: baseD1.batch.bind(baseD1),
    prepare(query: string) {
      preparedSqlLog.push(query.trim());
      return baseD1.prepare(query);
    },
  } as unknown as D1Database;

  try {
    const handler = createPagesApiHandler();
    const d1AdminEnv: CloudflarePagesEnv = {
      DB: loggingD1,
      ALLOW_UNAUTHENTICATED_ADMIN: 'true',
    };

    // 1) D1 differential write/prune avoids unconditional DELETE FROM when <= 90 rows exist
    const taskRes = await invokePagesFunction(
      handler,
      '/api/admin/tasks',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Differential D1 Task', linkedChatId: 1 }),
      },
      d1AdminEnv
    );
    assert.equal(taskRes.status, 201);

    const unconditionalDeletes = preparedSqlLog.filter((sql) =>
      /^DELETE FROM (page_configs|chats|chat_messages|workspace_tasks)$/i.test(sql)
    );
    assert.deepEqual(
      unconditionalDeletes,
      [],
      'D1 batch save must use NOT IN differential pruning instead of unconditional full-table DELETEs'
    );
    assert.ok(
      preparedSqlLog.some((sql) => /DELETE FROM workspace_tasks WHERE id NOT IN/i.test(sql))
    );

    // 2) Chat read ETag & 304 Not Modified on /api/chats and /api/chats/:id/messages
    const chats1 = await invokePagesFunction(handler, '/api/chats', undefined, {
      DB: loggingD1,
    });
    assert.equal(chats1.status, 200);
    const chatsEtag = chats1.headers.get('etag');
    assert.ok(chatsEtag && chatsEtag.startsWith('"chats-'));
    assert.equal(
      chats1.headers.get('cache-control'),
      'public, max-age=0, must-revalidate'
    );
    assert.equal(chats1.headers.get('vary'), 'Origin');

    const chats304 = await invokePagesFunction(
      handler,
      '/api/chats',
      { headers: { 'If-None-Match': chatsEtag } },
      { DB: loggingD1 }
    );
    assert.equal(chats304.status, 304);

    const msgs1 = await invokePagesFunction(
      handler,
      '/api/chats/4/messages',
      undefined,
      { DB: loggingD1 }
    );
    assert.equal(msgs1.status, 200);
    const msgsEtag = msgs1.headers.get('etag');
    assert.ok(msgsEtag && msgsEtag.startsWith('"msgs-4-'));

    const msgs304 = await invokePagesFunction(
      handler,
      '/api/chats/4/messages',
      { headers: { 'If-None-Match': msgsEtag } },
      { DB: loggingD1 }
    );
    assert.equal(msgs304.status, 304);

    // 3) KV stale-revision conflict guard blocks concurrent blind overwrite
    const sharedKv = createMockKvNamespace();
    const storeA = createKvStateStore(sharedKv);
    const storeB = createKvStateStore(sharedKv);

    assert.equal(await storeA.load(), null);
    assert.equal(await storeB.load(), null);

    const dummySnapshot = {
      appConfig: ((await (await invokePagesFunction(handler, '/api/config')).json()) as {
        config: Parameters<typeof storeA.save>[0]['appConfig'];
      }).config,
      configHistory: [],
      chats: [],
      messagesByChatId: {},
      tasks: [],
      profileConfig: {
        mode: 'default' as const,
        scope: 'direct' as const,
        sourceUsed: 'baseline-default' as const,
        seed: 0,
        updatedAt: new Date().toISOString(),
      },
    };
    await storeB.save(dummySnapshot);
    await assert.rejects(
      () => storeA.save(dummySnapshot),
      (err: unknown) => err instanceof KvRevisionConflictError
    );
    const reloaded = await storeA.load();
    assert.ok(reloaded !== null);
    assert.equal('_kvRev' in (reloaded as Record<string, unknown>), false);

    // 4) Edge Neon HTTP bounded timeout guard rejects hung queries cleanly
    const hangingNeon = createNeonPersistence(
      'postgresql://user:pass@ep-timeout.us-east-2.aws.neon.tech/neondb',
      {
        query: () => new Promise(() => {}),
      },
      { timeoutMs: 25 }
    );
    await assert.rejects(
      () => hangingNeon.load(),
      /Neon HTTP query timed out after 25ms/
    );
  } finally {
    close();
  }
});

test('CLOUDFLARE-DEPLOY Phase 01 (CF-01, CF-02, CF-04a): public/_headers no-store + build-time ADMIN_FRAME_ANCESTORS CSP transform, HTTP 409 KV_REVISION_CONFLICT response, and migrations/0001_initial.sql D1 schema parity', async () => {
  const { SCHEMA_STATEMENTS } = await import('../../src/core/db/schema');
  const { applyFrameAncestorsToHeaders, parseBuildFrameAncestors } =
    await import('../../vite.config');

  // 1) CF-01: public/_headers & SPA fallback check + build-time ADMIN_FRAME_ANCESTORS transform
  const publicHeadersPath = path.resolve(process.cwd(), 'public/_headers');
  const rawPublicHeaders = fs.readFileSync(publicHeadersPath, 'utf8');
  assert.match(rawPublicHeaders, /^\/\s*\n\s*Cache-Control:\s*no-store/m);
  assert.match(
    rawPublicHeaders,
    /^\/index\.html\s*\n\s*Cache-Control:\s*no-store/m
  );
  assert.match(
    rawPublicHeaders,
    /^\/src\/assets\/\*\s*\n\s*Cache-Control:\s*public,\s*max-age=86400/m
  );
  assert.match(rawPublicHeaders, /X-Frame-Options:\s*SAMEORIGIN/);
  assert.equal(
    fs.existsSync(path.resolve(process.cwd(), 'public/404.html')),
    false,
    'public/ must not contain 404.html so Cloudflare Pages serves SPA index.html fallback'
  );

  // Default (unset or invalid ADMIN_FRAME_ANCESTORS) preserves X-Frame-Options: SAMEORIGIN
  assert.deepEqual(parseBuildFrameAncestors(undefined), []);
  assert.deepEqual(parseBuildFrameAncestors('   , javascript:alert(1) '), []);
  assert.equal(
    applyFrameAncestorsToHeaders(rawPublicHeaders, undefined),
    rawPublicHeaders
  );

  // Valid ADMIN_FRAME_ANCESTORS swaps X-Frame-Options: SAMEORIGIN for CSP frame-ancestors
  const transformedHeaders = applyFrameAncestorsToHeaders(
    rawPublicHeaders,
    'https://messenger-clone-admin.pages.dev, https://page-manager.pages.dev/path'
  );
  assert.doesNotMatch(transformedHeaders, /^(\s*)X-Frame-Options:\s*SAMEORIGIN\s*$/m);
  assert.match(
    transformedHeaders,
    /Content-Security-Policy:\s*frame-ancestors 'self' https:\/\/messenger-clone-admin\.pages\.dev https:\/\/page-manager\.pages\.dev/
  );

  // 2) CF-02: Concurrent KV revision conflict maps to HTTP 409 KV_REVISION_CONFLICT (not 503)
  // Simulate interleaved isolate write: pre-mutation load() observes _kvRev = 1,
  // and another isolate commits _kvRev = 2 right before save() checks remote revision.
  let getCallCount = 0;
  const conflictKv: KVNamespace = {
    async get() {
      getCallCount += 1;
      const rev = getCallCount === 1 ? 1 : 2;
      return JSON.stringify({ _kvRev: rev });
    },
    async put() {
      throw new Error('Should not reach put() on revision conflict');
    },
  } as unknown as KVNamespace;

  const conflictIsolate = createPagesApiHandler();
  const conflictEnv: CloudflarePagesEnv = {
    APP_STATE_KV: conflictKv,
    ALLOW_UNAUTHENTICATED_ADMIN: 'true',
  };

  const conflictPatchRes = await invokePagesFunction(
    conflictIsolate,
    '/api/admin/config',
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ popup: { continueLabel: 'Stale KV Write' } }),
    },
    conflictEnv
  );
  assert.equal(conflictPatchRes.status, 409);
  const conflictBody = (await conflictPatchRes.json()) as {
    error: string;
    code: string;
  };
  assert.equal(conflictBody.code, 'KV_REVISION_CONFLICT');
  assert.match(conflictBody.error, /KV state revision conflict/i);

  // 3) CF-04a: migrations/0001_initial.sql matches SCHEMA_STATEMENTS 1:1 and initializes SQLite/D1 cleanly
  const migrationPath = path.resolve(
    process.cwd(),
    'migrations/0001_initial.sql'
  );
  assert.equal(fs.existsSync(migrationPath), true);
  const migrationSql = fs.readFileSync(migrationPath, 'utf8');
  const normalizeSql = (sql: string) =>
    sql
      .replace(/--.*$/gm, '')
      .replace(/\s+/g, ' ')
      .trim();

  const fileStatements = migrationSql
    .split(';')
    .map(normalizeSql)
    .filter(Boolean);
  const schemaStatements = SCHEMA_STATEMENTS.map(normalizeSql);
  assert.deepEqual(fileStatements, schemaStatements);

  const testDb = createDatabase(nodeSqlite({ name: ':memory:' }));
  for (const stmt of fileStatements) {
    await testDb.exec(stmt);
  }
  const migratedStore = createSqlStateStore(testDb, { dialect: 'sqlite' });
  assert.equal(await migratedStore.load(), null);
});

test('CLOUDFLARE-AUTO-D1-R2-PROVISION Phases 01-04 (CF-AUTO-01..07): untracked wrangler.toml + tracked wrangler.template.toml, CF_PAGES_URL project auto-detection, token/account sanitization & 10000 auth error auto-discovery recovery, idempotent 1st-build D1+R2 create vs 2nd-build reuse, secret_text/plain_text env_vars sync, cloudflare-d1+r2 backup mirror/cold recovery, and standalone cloudflare-r2 409 conflict', async () => {
  const os = await import('node:os');
  const {
    AUTO_PROVISION_BEGIN_MARKER,
    AUTO_PROVISION_END_MARKER,
    resolvePagesProjectName,
    sanitizeCloudflareToken,
    sanitizeCloudflareAccountId,
    runCloudflareAutoProvision,
  } = await import('../../scripts/cf-auto-provision');
  const { CLOUDFLARE_R2_STATE_KEY, R2BucketLike } = await import(
    './r2StateStore'
  );

  // 0) Verify r2StateStore.ts has zero node: imports and repo tracks wrangler.template.toml (not wrangler.toml)
  const r2StoreSource = fs.readFileSync(
    path.resolve(process.cwd(), 'functions/api/r2StateStore.ts'),
    'utf8'
  );
  assert.doesNotMatch(r2StoreSource, /from\s+['"]node:|getBuiltinModule/);
  assert.equal(
    fs.existsSync(path.resolve(process.cwd(), 'wrangler.toml')),
    false,
    'Root wrangler.toml must not exist in clean repo so Cloudflare Pages Pre-build does not wipe setup-wizard ENV vars'
  );
  const templateWranglerPath = path.resolve(
    process.cwd(),
    'wrangler.template.toml'
  );
  assert.equal(fs.existsSync(templateWranglerPath), true);

  // Verify resolvePagesProjectName auto-detection from CF_PAGES_URL
  assert.equal(
    resolvePagesProjectName({
      CF_PAGES_URL: 'https://501e2800.public-bsd.pages.dev',
    }),
    'public-bsd'
  );
  assert.equal(
    resolvePagesProjectName({
      CF_PAGES_PROJECT_NAME: 'explicit-project',
      CF_PAGES_URL: 'https://501e2800.public-bsd.pages.dev',
    }),
    'explicit-project'
  );
  assert.equal(resolvePagesProjectName({}), 'messenger-clone');

  // Verify CF-AUTO-07 token and account ID sanitization
  assert.equal(
    sanitizeCloudflareToken('  "Bearer   cf-test-token-secret" # comment\r\n'),
    'cf-test-token-secret'
  );
  assert.equal(
    sanitizeCloudflareToken("'Authorization: Bearer cf-test-token-secret'"),
    'cf-test-token-secret'
  );
  assert.equal(
    sanitizeCloudflareAccountId(
      '"https://dash.cloudflare.com/dca50997f526ba237c7377e4ee7f3ba1/pages/view/public-bsd"'
    ),
    'dca50997f526ba237c7377e4ee7f3ba1'
  );

  const tmpDir = fs.mkdtempSync(
    path.join(os.tmpdir(), 'cf-auto-provision-test-')
  );
  const tempWranglerPath = path.join(tmpDir, 'wrangler.toml');

  try {
    // 1) Missing credentials -> skips cleanly with zero network requests and does NOT create wrangler.toml
    let networkCalls = 0;
    const skipRes = await runCloudflareAutoProvision({
      env: {},
      wranglerTomlPath: tempWranglerPath,
      wranglerTemplatePath: templateWranglerPath,
      logger: () => {},
      fetchFn: async () => {
        networkCalls += 1;
        throw new Error('Should not call fetch when credentials are missing');
      },
    });
    assert.equal(skipRes.status, 'skipped');
    assert.equal(skipRes.reason, 'missing-credentials');
    assert.equal(networkCalls, 0);
    assert.equal(fs.existsSync(tempWranglerPath), false);

    // 2) Simulated Cloudflare REST API v4 state across 1st build (create) and 2nd build (reuse),
    // including automatic recovery from 10000: Authentication error when CLOUDFLARE_ACCOUNT_ID has a wrong ID/Zone ID
    const authorizedAccountId = 'dca50997f526ba237c7377e4ee7f3ba1';
    const cloudflareState = {
      d1Databases: [] as Array<{ uuid: string; name: string }>,
      r2Buckets: new Set<string>(),
      d1CreateCalls: 0,
      d1QueryCalls: 0,
      r2CreateCalls: 0,
      pagesPatchCalls: 0,
      accountsLookupCalls: 0,
      lastPatchedPagesUrl: '',
      lastPatchedPagesConfig: null as unknown,
    };

    const mockCloudflareFetch: typeof fetch = async (input, init) => {
      const url = String(input);
      const method = (init?.method ?? 'GET').toUpperCase();
      const headers = (init?.headers ?? {}) as Record<string, string>;

      assert.equal(headers.Authorization, 'Bearer cf-test-token-secret');
      if (method === 'GET') {
        assert.equal(headers['Content-Type'], undefined);
      }

      // Account auto-discovery: GET /client/v4/accounts
      if (url === 'https://api.cloudflare.com/client/v4/accounts' && method === 'GET') {
        cloudflareState.accountsLookupCalls += 1;
        return new Response(
          JSON.stringify({
            success: true,
            result: [{ id: authorizedAccountId, name: 'Default account' }],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      // Simulate Cloudflare returning 10000: Authentication error when accountId in URL is not authorizedAccountId
      if (
        url.includes('/client/v4/accounts/') &&
        !url.includes(`/client/v4/accounts/${authorizedAccountId}/`)
      ) {
        return new Response(
          JSON.stringify({
            success: false,
            errors: [{ code: 10000, message: 'Authentication error' }],
          }),
          { status: 403, headers: { 'Content-Type': 'application/json' } }
        );
      }

      // D1 list lookup: GET /accounts/:id/d1/database?name=...
      if (url.includes('/d1/database?name=') && method === 'GET') {
        return new Response(
          JSON.stringify({
            success: true,
            result: [...cloudflareState.d1Databases],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      // D1 create: POST /accounts/:id/d1/database
      if (url.endsWith('/d1/database') && method === 'POST') {
        cloudflareState.d1CreateCalls += 1;
        const body = JSON.parse(String(init?.body ?? '{}')) as { name: string };
        const record = {
          uuid: 'd1-auto-uuid-0001',
          name: body.name,
        };
        cloudflareState.d1Databases.push(record);
        return new Response(
          JSON.stringify({
            success: true,
            result: record,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      // D1 SQL migration query: POST /accounts/:id/d1/database/:uuid/query
      if (url.includes('/d1/database/d1-auto-uuid-0001/query') && method === 'POST') {
        cloudflareState.d1QueryCalls += 1;
        const body = JSON.parse(String(init?.body ?? '{}')) as { sql: string };
        assert.match(body.sql, /CREATE TABLE IF NOT EXISTS app_config/);
        return new Response(
          JSON.stringify({
            success: true,
            result: [],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      // R2 lookup: GET /accounts/:id/r2/buckets/:name
      if (url.includes('/r2/buckets/') && method === 'GET') {
        const bucketName = decodeURIComponent(
          url.split('/r2/buckets/')[1] ?? ''
        );
        if (cloudflareState.r2Buckets.has(bucketName)) {
          return new Response(
            JSON.stringify({
              success: true,
              result: { name: bucketName },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response(
          JSON.stringify({
            success: false,
            errors: [{ code: 10006, message: 'Bucket not found' }],
          }),
          { status: 404, headers: { 'Content-Type': 'application/json' } }
        );
      }

      // R2 create: POST /accounts/:id/r2/buckets (CF-AUDIT-01 official Cloudflare REST API v4)
      if (url.endsWith('/r2/buckets') && method === 'POST') {
        cloudflareState.r2CreateCalls += 1;
        const body = JSON.parse(String(init?.body ?? '{}')) as { name?: string };
        const bucketName = String(body.name ?? '').trim();
        cloudflareState.r2Buckets.add(bucketName);
        return new Response(
          JSON.stringify({
            success: true,
            result: { name: bucketName },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      // Pages project lookup & patch: /accounts/:id/pages/projects/:project
      if (url.includes('/pages/projects/') && method === 'GET') {
        return new Response(
          JSON.stringify({
            success: true,
            result: {
              name: 'public-bsd',
              deployment_configs: {
                production: {
                  d1_databases: {
                    LEGACY_DB: { id: 'legacy-d1-uuid' },
                  },
                  r2_buckets: {
                    ASSETS_R2: { name: 'legacy-assets-r2' },
                  },
                  kv_namespaces: {
                    APP_STATE_KV: { namespace_id: 'kv-existing-001' },
                  },
                  env_vars: {
                    NODE_VERSION: { type: 'plain_text', value: '22' },
                    DATABASE_URL: { type: 'secret_text', value: '' },
                  },
                },
                preview: {
                  env_vars: {
                    NODE_VERSION: { type: 'plain_text', value: '22' },
                  },
                },
              },
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/pages/projects/') && method === 'PATCH') {
        cloudflareState.pagesPatchCalls += 1;
        cloudflareState.lastPatchedPagesUrl = url;
        cloudflareState.lastPatchedPagesConfig = JSON.parse(
          String(init?.body ?? '{}')
        );
        return new Response(
          JSON.stringify({
            success: true,
            result: { name: 'public-bsd' },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      throw new Error(`Unexpected fetch in test: ${method} ${url}`);
    };

    // Provide a quoted "Bearer ..." token and a mismatched/typo'd CLOUDFLARE_ACCOUNT_ID to verify 10000 auto-recovery
    const buildEnv = {
      CLOUDFLARE_API_TOKEN: '"Bearer cf-test-token-secret"',
      CLOUDFLARE_ACCOUNT_ID: '"00000000000000000000000000000000"',
      API_AUTH_TOKEN: 'admin-bearer-secret-999',
      DATABASE_URL: 'postgresql://user:pass@ep-demo.neon.tech/neondb',
      CORS_ALLOWED_ORIGIN: 'https://admin-bsd.pages.dev',
      CF_PAGES_URL: 'https://501e2800.public-bsd.pages.dev',
    };

    // First build: encounters 10000 on wrong accountId, auto-discovers authorizedAccountId via GET /client/v4/accounts,
    // creates D1, runs 0001_initial.sql, creates R2 via POST /r2/buckets, Get-Modify-Patch merges Pages project, and generates wrangler.toml
    const firstBuild = await runCloudflareAutoProvision({
      env: buildEnv,
      fetchFn: mockCloudflareFetch,
      wranglerTomlPath: tempWranglerPath,
      wranglerTemplatePath: templateWranglerPath,
      logger: () => {},
    });

    assert.equal(firstBuild.status, 'provisioned');
    assert.equal(firstBuild.accountId, authorizedAccountId);
    assert.equal(firstBuild.d1DatabaseName, 'messenger-db');
    assert.equal(firstBuild.d1DatabaseId, 'd1-auto-uuid-0001');
    assert.equal(firstBuild.d1Created, true);
    assert.equal(firstBuild.d1Migrated, true);
    assert.equal(firstBuild.r2BucketName, 'messenger-clone-r2');
    assert.equal(firstBuild.r2Created, true);
    assert.equal(firstBuild.pagesProjectName, 'public-bsd');
    assert.equal(firstBuild.pagesProjectPatched, true);
    assert.equal(firstBuild.wranglerTomlUpdated, true);
    assert.equal(cloudflareState.accountsLookupCalls, 1);
    assert.equal(cloudflareState.d1CreateCalls, 1);
    assert.equal(cloudflareState.d1QueryCalls, 1);
    assert.equal(cloudflareState.r2CreateCalls, 1);
    assert.equal(cloudflareState.pagesPatchCalls, 1);
    assert.match(cloudflareState.lastPatchedPagesUrl, /\/pages\/projects\/public-bsd$/);

    const patchedProd = (
      cloudflareState.lastPatchedPagesConfig as {
        deployment_configs: {
          production: {
            d1_databases: Record<string, { id: string }>;
            r2_buckets: Record<string, { name: string }>;
            kv_namespaces?: Record<string, { namespace_id: string }>;
            env_vars: Record<string, { type: string; value: string }>;
          };
        };
      }
    ).deployment_configs.production;
    // CF-AUDIT-02: Existing bindings, plain_text vars, and live secret_text vars survive PATCH merge
    assert.deepEqual(patchedProd.d1_databases.LEGACY_DB, {
      id: 'legacy-d1-uuid',
    });
    assert.deepEqual(patchedProd.d1_databases.DB, {
      id: 'd1-auto-uuid-0001',
    });
    assert.deepEqual(patchedProd.r2_buckets.ASSETS_R2, {
      name: 'legacy-assets-r2',
    });
    assert.deepEqual(patchedProd.r2_buckets.APP_R2, {
      name: 'messenger-clone-r2',
    });
    assert.deepEqual(patchedProd.kv_namespaces?.APP_STATE_KV, {
      namespace_id: 'kv-existing-001',
    });
    assert.deepEqual(patchedProd.env_vars.NODE_VERSION, {
      type: 'plain_text',
      value: '22',
    });
    assert.deepEqual(patchedProd.env_vars.DATABASE_URL, {
      type: 'secret_text',
      value: 'postgresql://user:pass@ep-demo.neon.tech/neondb',
    });
    assert.deepEqual(patchedProd.env_vars.CLOUDFLARE_API_TOKEN, {
      type: 'secret_text',
      value: 'cf-test-token-secret',
    });
    assert.deepEqual(patchedProd.env_vars.API_AUTH_TOKEN, {
      type: 'secret_text',
      value: 'admin-bearer-secret-999',
    });
    assert.deepEqual(patchedProd.env_vars.CLOUDFLARE_ACCOUNT_ID, {
      type: 'plain_text',
      value: authorizedAccountId,
    });
    assert.deepEqual(patchedProd.env_vars.CORS_ALLOWED_ORIGIN, {
      type: 'plain_text',
      value: 'https://admin-bsd.pages.dev',
    });

    const updatedToml = fs.readFileSync(tempWranglerPath, 'utf8');
    assert.match(updatedToml, /^name = "public-bsd"/m);
    assert.ok(updatedToml.includes(AUTO_PROVISION_BEGIN_MARKER));
    assert.ok(updatedToml.includes(AUTO_PROVISION_END_MARKER));
    assert.match(
      updatedToml,
      /\[\[d1_databases\]\]\nbinding = "DB"\ndatabase_name = "messenger-db"\ndatabase_id = "d1-auto-uuid-0001"/
    );
    assert.match(
      updatedToml,
      /\[\[r2_buckets\]\]\nbinding = "APP_R2"\nbucket_name = "messenger-clone-r2"/
    );
    assert.match(
      updatedToml,
      new RegExp(`\\[vars\\]\\nCLOUDFLARE_ACCOUNT_ID = "${authorizedAccountId}"`)
    );
    assert.match(
      updatedToml,
      /CORS_ALLOWED_ORIGIN = "https:\/\/admin-bsd\.pages\.dev"/
    );
    assert.doesNotMatch(updatedToml, /cf-test-token-secret|admin-bearer-secret-999/);

    // Second build (rebuild/redeploy): reuses existing D1 & R2 with ZERO new creation calls
    const secondBuild = await runCloudflareAutoProvision({
      env: {
        ...buildEnv,
        CLOUDFLARE_ACCOUNT_ID: authorizedAccountId,
      },
      fetchFn: mockCloudflareFetch,
      wranglerTomlPath: tempWranglerPath,
      wranglerTemplatePath: templateWranglerPath,
      logger: () => {},
    });

    assert.equal(secondBuild.status, 'provisioned');
    assert.equal(secondBuild.d1DatabaseId, 'd1-auto-uuid-0001');
    assert.equal(secondBuild.d1Created, false);
    assert.equal(secondBuild.d1Migrated, false);
    assert.equal(secondBuild.r2Created, false);
    assert.equal(secondBuild.wranglerTomlUpdated, false);
    // Creation counts remain strictly at 1 (no duplicate D1 or R2 created on rebuild)
    assert.equal(cloudflareState.d1CreateCalls, 1);
    assert.equal(cloudflareState.d1QueryCalls, 1);
    assert.equal(cloudflareState.r2CreateCalls, 1);
    assert.equal(fs.readFileSync(tempWranglerPath, 'utf8'), updatedToml);

    // CF-AUDIT-08: Non-fatal diagnostic warning logged when Pages project lookup returns 403/404
    const warningLogs: string[] = [];
    const pagesDeniedFetch: typeof fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/pages/projects/')) {
        return new Response(
          JSON.stringify({
            success: false,
            errors: [{ code: 8000007, message: 'Project not found' }],
          }),
          { status: 404, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return mockCloudflareFetch(input, init);
    };
    const warnBuild = await runCloudflareAutoProvision({
      env: {
        ...buildEnv,
        CLOUDFLARE_ACCOUNT_ID: authorizedAccountId,
        CF_PAGES_PROJECT_NAME: 'missing-pages-project',
      },
      fetchFn: pagesDeniedFetch,
      wranglerTomlPath: tempWranglerPath,
      wranglerTemplatePath: templateWranglerPath,
      logger: (msg) => warningLogs.push(msg),
    });
    assert.equal(warnBuild.status, 'provisioned');
    assert.equal(warnBuild.pagesProjectPatched, false);
    assert.ok(
      warningLogs.some(
        (line) =>
          line.startsWith('[cf-provision] Warning: Pages project lookup') &&
          !line.includes('[cf-provision] Warning: [cf-provision]') &&
          line.includes('missing-pages-project') &&
          line.includes('Cloudflare Pages: Edit')
      ),
      `Expected explicit warning log on Pages 404, got: ${JSON.stringify(warningLogs)}`
    );

    const patchDeniedLogs: string[] = [];
    const pagesPatchDeniedFetch: typeof fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString();
      const method = (init?.method ?? 'GET').toUpperCase();
      if (url.includes('/pages/projects/') && method === 'PATCH') {
        return new Response(
          JSON.stringify({
            success: false,
            errors: [{ code: 10000, message: 'Authentication error' }],
          }),
          { status: 403, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return mockCloudflareFetch(input, init);
    };
    const patchWarnBuild = await runCloudflareAutoProvision({
      env: {
        ...buildEnv,
        CLOUDFLARE_ACCOUNT_ID: authorizedAccountId,
      },
      fetchFn: pagesPatchDeniedFetch,
      wranglerTomlPath: tempWranglerPath,
      wranglerTemplatePath: templateWranglerPath,
      logger: (msg) => patchDeniedLogs.push(msg),
    });
    assert.equal(patchWarnBuild.status, 'provisioned');
    assert.equal(patchWarnBuild.pagesProjectPatched, false);
    assert.ok(
      patchDeniedLogs.some(
        (line) =>
          line.startsWith('[cf-provision] Warning: Pages project sync') &&
          !line.includes('[cf-provision] Warning: [cf-provision]') &&
          line.includes('Cloudflare Pages: Edit')
      ),
      `Expected explicit warning log on Pages PATCH 403, got: ${JSON.stringify(patchDeniedLogs)}`
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  // 3) Runtime DB + APP_R2 dual mode ('cloudflare-d1+r2') mirrors backup to R2 and recovers cold empty D1 from R2
  const primaryD1 = createMockD1Database();
  const coldEmptyD1 = createMockD1Database();
  const r2Objects = new Map<string, string>();
  const mockR2: R2BucketLike = {
    async get(key: string) {
      const val = r2Objects.get(key);
      if (val === undefined) return null;
      return {
        async text() {
          return val;
        },
      };
    },
    async put(key: string, value: string) {
      r2Objects.set(key, value);
    },
  };

  try {
    const dualIsolate = createPagesApiHandler();
    const dualEnv: CloudflarePagesEnv = {
      DB: primaryD1.d1,
      APP_R2: mockR2,
      ALLOW_UNAUTHENTICATED_ADMIN: 'true',
    };

    const dualHealthRes = await invokePagesFunction(
      dualIsolate,
      '/api/admin/health',
      undefined,
      dualEnv
    );
    assert.equal(dualHealthRes.status, 200);
    const dualHealth = (await dualHealthRes.json()) as {
      storageMode: string;
      storageHealthy: boolean;
    };
    assert.equal(dualHealth.storageMode, 'cloudflare-d1+r2');
    assert.equal(dualHealth.storageHealthy, true);

    const dualPatchRes = await invokePagesFunction(
      dualIsolate,
      '/api/admin/config',
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          popup: { continueLabel: 'D1+R2 Mirrored Brand' },
        }),
      },
      dualEnv
    );
    assert.equal(dualPatchRes.status, 200);
    assert.equal(r2Objects.has(CLOUDFLARE_R2_STATE_KEY), true);

    // Cold empty D1 bound alongside the R2 backup bucket transparently recovers state from R2
    const recoveryIsolate = createPagesApiHandler();
    const recoveredConfigRes = await invokePagesFunction(
      recoveryIsolate,
      '/api/config',
      undefined,
      {
        DB: coldEmptyD1.d1,
        APP_R2: mockR2,
      }
    );
    assert.equal(recoveredConfigRes.status, 200);
    const recoveredConfig = (await recoveredConfigRes.json()) as {
      config: { popup: { continueLabel: string } };
    };
    assert.equal(
      recoveredConfig.config.popup.continueLabel,
      'D1+R2 Mirrored Brand'
    );

    // 4) Standalone APP_R2 mode ('cloudflare-r2') and HTTP 409 revision conflict
    const r2OnlyIsolate = createPagesApiHandler();
    const r2OnlyHealthRes = await invokePagesFunction(
      r2OnlyIsolate,
      '/api/admin/health',
      undefined,
      {
        APP_R2: mockR2,
        ALLOW_UNAUTHENTICATED_ADMIN: 'true',
      }
    );
    assert.equal(
      ((await r2OnlyHealthRes.json()) as { storageMode: string }).storageMode,
      'cloudflare-r2'
    );

    let r2ConflictCalls = 0;
    const conflictR2: R2BucketLike = {
      async get() {
        r2ConflictCalls += 1;
        const rev = r2ConflictCalls === 1 ? 1 : 2;
        return {
          async text() {
            return JSON.stringify({ _r2Rev: rev });
          },
        };
      },
      async put() {
        throw new Error('Should not reach R2 put() on revision conflict');
      },
    };

    const r2ConflictIsolate = createPagesApiHandler();
    const r2ConflictRes = await invokePagesFunction(
      r2ConflictIsolate,
      '/api/admin/config',
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ popup: { continueLabel: 'Stale R2 Write' } }),
      },
      {
        APP_R2: conflictR2,
        ALLOW_UNAUTHENTICATED_ADMIN: 'true',
      }
    );
    assert.equal(r2ConflictRes.status, 409);
    const r2ConflictBody = (await r2ConflictRes.json()) as {
      code: string;
      error: string;
    };
    assert.equal(r2ConflictBody.code, 'KV_REVISION_CONFLICT');
    assert.match(r2ConflictBody.error, /R2 state revision conflict/i);
  } finally {
    primaryD1.close();
    coldEmptyD1.close();
  }
});

test('CLOUDFLARE-BUILD-READINESS Phase 02 (CF-AUDIT-03, CF-AUDIT-05, CF-AUDIT-06): local D1 init plan, nested (d1, r2) WeakMap cache, and .env quote sanitization', async () => {
  const { resolveLocalD1InitPlan } = await import('../../scripts/cf-d1-init');
  const { sanitizeEnvString } = await import('./[[path]]');
  const { parseBuildFrameAncestors, applyFrameAncestorsToHeaders } =
    await import('../../vite.config');
  const { CLOUDFLARE_R2_STATE_KEY } = await import('./r2StateStore');
  const os = await import('node:os');

  // 1) CF-AUDIT-03: resolveLocalD1InitPlan works with and without root wrangler.toml + package.json wiring
  const pkgJson = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf8')
  ) as { scripts: Record<string, string> };
  assert.equal(pkgJson.scripts['cf:d1:init'], 'tsx scripts/cf-d1-init.ts');
  assert.match(
    pkgJson.scripts['cf:deploy'] ?? '',
    /--project-name\s+messenger-clone/
  );

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cf-d1-init-test-'));
  try {
    fs.writeFileSync(
      path.join(tmpDir, 'wrangler.template.toml'),
      'name = "messenger-clone"\ncompatibility_date = "2026-11-29"\n',
      'utf8'
    );
    const planNoToml = resolveLocalD1InitPlan(tmpDir, {
      CF_D1_DATABASE_NAME: '"custom-local-db"',
    });
    assert.equal(planNoToml.databaseName, 'custom-local-db');
    assert.ok(planNoToml.configPath.endsWith(path.join('.wrangler', 'local-d1-init.toml')));
    assert.match(planNoToml.tempConfigContent ?? '', /\[\[d1_databases\]\]/);
    assert.match(
      planNoToml.tempConfigContent ?? '',
      /database_name = "custom-local-db"/
    );

    fs.writeFileSync(
      path.join(tmpDir, 'wrangler.toml'),
      'name = "messenger-clone"\n[[d1_databases]]\nbinding = "DB"\ndatabase_name = "messenger-db"\ndatabase_id = "abc-123"\n',
      'utf8'
    );
    const planWithToml = resolveLocalD1InitPlan(tmpDir, {});
    assert.equal(planWithToml.configPath, path.join(tmpDir, 'wrangler.toml'));
    assert.equal(planWithToml.tempConfigContent, undefined);

    assert.throws(
      () => resolveLocalD1InitPlan(tmpDir, { CF_D1_DATABASE_NAME: 'bad; rm -rf /' }),
      /Invalid CF_D1_DATABASE_NAME/
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  // 2) CF-AUDIT-05: nested (d1, r2) WeakMap switches cleanly when same D1 binding is paired with a new R2 bucket
  const sharedD1 = createMockD1Database();
  const r2StoreA = new Map<string, string>();
  const r2StoreB = new Map<string, string>();
  const makeR2 = (store: Map<string, string>) => ({
    async get(key: string) {
      const val = store.get(key);
      if (val === undefined) return null;
      return { async text() { return val; } };
    },
    async put(key: string, value: string) {
      store.set(key, value);
    },
  });
  const r2A = makeR2(r2StoreA);
  const r2B = makeR2(r2StoreB);

  try {
    const dualHandler = createPagesApiHandler();
    const resA = await invokePagesFunction(
      dualHandler,
      '/api/admin/config',
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ popup: { continueLabel: 'Bucket A Label' } }),
      },
      { DB: sharedD1.d1, APP_R2: r2A, ALLOW_UNAUTHENTICATED_ADMIN: 'true' }
    );
    assert.equal(resA.status, 200);
    assert.match(r2StoreA.get(CLOUDFLARE_R2_STATE_KEY) ?? '', /Bucket A Label/);
    assert.equal(r2StoreB.has(CLOUDFLARE_R2_STATE_KEY), false);

    // Same handler + same D1 binding + DIFFERENT R2 binding -> must mirror to r2B (not stale r2A)
    const resB = await invokePagesFunction(
      dualHandler,
      '/api/admin/config',
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ popup: { continueLabel: 'Bucket B Label' } }),
      },
      { DB: sharedD1.d1, APP_R2: r2B, ALLOW_UNAUTHENTICATED_ADMIN: 'true' }
    );
    assert.equal(resB.status, 200);
    assert.match(r2StoreB.get(CLOUDFLARE_R2_STATE_KEY) ?? '', /Bucket B Label/);
    assert.doesNotMatch(r2StoreA.get(CLOUDFLARE_R2_STATE_KEY) ?? '', /Bucket B Label/);
  } finally {
    sharedD1.close();
  }

  // 3) CF-AUDIT-06: sanitizeEnvString + quoted Cloudflare Pages env vars + quoted ADMIN_FRAME_ANCESTORS
  assert.equal(sanitizeEnvString('"quoted-secret"'), 'quoted-secret');
  assert.equal(sanitizeEnvString("'single-quoted'"), 'single-quoted');
  assert.equal(sanitizeEnvString('  ""  '), undefined);

  const backingNeonDb = createDatabase(nodeSqlite({ name: ':memory:' }));
  const neonStore = createSqlStateStore(backingNeonDb, { dialect: 'postgresql' });
  try {
    const quotedHandler = createPagesApiHandler({
      createNeonPersistenceOverride: () => neonStore,
    });
    const quotedEnv: CloudflarePagesEnv = {
      API_AUTH_TOKEN: '"quoted-edge-token"',
      CORS_ALLOWED_ORIGIN: '"https://quoted-admin.example.com"',
      REQUIRE_AUTH_FOR_READS: '"true"',
      RATE_LIMIT_MAX_MUTATING_PER_MIN: "'1'",
      DATABASE_URL:
        '"postgresql://user:pass@ep-quoted.us-east-2.aws.neon.tech/neondb"',
    };

    const unauthQuoted = await invokePagesFunction(
      quotedHandler,
      '/api/config',
      undefined,
      quotedEnv
    );
    assert.equal(unauthQuoted.status, 401);

    const authQuoted = await invokePagesFunction(
      quotedHandler,
      '/api/admin/health',
      { headers: { Authorization: 'Bearer quoted-edge-token' } },
      quotedEnv
    );
    assert.equal(authQuoted.status, 200);
    assert.equal(
      authQuoted.headers.get('access-control-allow-origin'),
      'https://quoted-admin.example.com'
    );
    assert.equal(
      ((await authQuoted.json()) as { storageMode: string }).storageMode,
      'postgresql'
    );

    const mut1 = await invokePagesFunction(
      quotedHandler,
      '/api/admin/tasks',
      {
        method: 'POST',
        headers: {
          Authorization: 'Bearer quoted-edge-token',
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '203.0.113.42',
        },
        body: JSON.stringify({ title: 'Quoted Env Task 1' }),
      },
      quotedEnv
    );
    assert.equal(mut1.status, 201);

    const mut2 = await invokePagesFunction(
      quotedHandler,
      '/api/admin/tasks',
      {
        method: 'POST',
        headers: {
          Authorization: 'Bearer quoted-edge-token',
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '203.0.113.42',
        },
        body: JSON.stringify({ title: 'Quoted Env Task 2' }),
      },
      quotedEnv
    );
    assert.equal(mut2.status, 429);
  } finally {
    await backingNeonDb.dispose();
  }

  assert.deepEqual(parseBuildFrameAncestors('"https://admin.example.com"'), [
    'https://admin.example.com',
  ]);
  assert.deepEqual(
    parseBuildFrameAncestors(
      '"https://a.example.com" \'https://b.example.com\''
    ),
    ['https://a.example.com', 'https://b.example.com']
  );
  const rewrittenHeaders = applyFrameAncestorsToHeaders(
    '/*\n  X-Frame-Options: SAMEORIGIN\n',
    '"https://admin.example.com"'
  );
  assert.match(
    rewrittenHeaders,
    /Content-Security-Policy: frame-ancestors 'self' https:\/\/admin\.example\.com/
  );
});

test('CLOUDFLARE-D1-HEALTH-FIX: Strict Cloudflare D1 runtime rejects pragma_table_info and multi-line exec(), yet D1+R2 /api/health, /api/admin/health, and writes succeed cleanly', async () => {
  const { d1, close } = createMockD1Database();
  const r2Store = new Map<string, string>();
  const mockR2 = {
    async get(key: string) {
      const value = r2Store.get(key);
      if (value === undefined) return null;
      return {
        async text() {
          return value;
        },
      };
    },
    async put(key: string, value: string) {
      r2Store.set(key, value);
      return {};
    },
  } as unknown as R2Bucket;

  let execCount = 0;
  const strictD1 = {
    async exec(query: string) {
      execCount += 1;
      if (/pragma/i.test(query)) {
        throw new Error('D1_ERROR: SQLITE_AUTH: not authorized');
      }
      if (/[\r\n]/.test(query)) {
        throw new Error('D1_EXEC_ERROR: Error in line 1: incomplete input');
      }
      return (d1 as unknown as D1DatabaseLike).exec(query);
    },
    prepare(query: string) {
      if (/pragma_table_info|pragma/i.test(query)) {
        throw new Error('D1_ERROR: SQLITE_AUTH: not authorized');
      }
      return (d1 as unknown as D1DatabaseLike).prepare(query);
    },
    async batch(statements: unknown[]) {
      return (d1 as unknown as { batch: (s: unknown[]) => Promise<unknown[]> }).batch(
        statements
      );
    },
  } as unknown as D1Database;

  try {
    const handler = createPagesApiHandler();
    const env: CloudflarePagesEnv = {
      DB: strictD1,
      APP_R2: mockR2 as unknown as CloudflarePagesEnv['APP_R2'],
      API_AUTH_TOKEN: 'strict-d1-token',
      CORS_ALLOWED_ORIGIN: 'https://admin.mxflow.shop',
    };

    const healthRes = await invokePagesFunction(handler, '/api/health', undefined, env);
    assert.equal(healthRes.status, 200);
    const healthJson = (await healthRes.json()) as { ok: boolean };
    assert.equal(healthJson.ok, true);
    assert.equal(execCount, 1, 'ensureSchema() must initialize all 7 D1 tables in 1 single-line exec() call');

    const adminHealthRes = await invokePagesFunction(
      handler,
      '/api/admin/health',
      { headers: { Authorization: 'Bearer strict-d1-token' } },
      env
    );
    assert.equal(adminHealthRes.status, 200);
    const adminHealthJson = (await adminHealthRes.json()) as {
      ok: boolean;
      storageMode: string;
      storageHealthy: boolean;
    };
    assert.equal(adminHealthJson.ok, true);
    assert.equal(adminHealthJson.storageMode, 'cloudflare-d1+r2');
    assert.equal(adminHealthJson.storageHealthy, true);

    const patchRes = await invokePagesFunction(
      handler,
      '/api/admin/config',
      {
        method: 'PATCH',
        headers: {
          Authorization: 'Bearer strict-d1-token',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ site: { appName: 'MXFlow Strict D1' } }),
      },
      env
    );
    assert.equal(patchRes.status, 200);

    const freshHandler = createPagesApiHandler();
    const reloadRes = await invokePagesFunction(
      freshHandler,
      '/api/config',
      undefined,
      env
    );
    assert.equal(reloadRes.status, 200);
    const reloadJson = (await reloadRes.json()) as {
      config: { site: { appName: string } };
    };
    assert.equal(reloadJson.config.site.appName, 'MXFlow Strict D1');
  } finally {
    close();
  }
});

test('MANAGE-AND-PLATFORM-HARDENING Phase 05 (INFRA-02): cf-auto-provision isolates production/preview PATCHes and preserves unrecoverable masked secret_text vars', async () => {
  const { resolvePagesTargetEnvironments, runCloudflareAutoProvision } =
    await import('../../scripts/cf-auto-provision');
  const os = await import('node:os');

  assert.deepEqual(resolvePagesTargetEnvironments({}, 'main'), ['production']);
  assert.deepEqual(
    resolvePagesTargetEnvironments({ CF_PAGES_BRANCH: 'main' }, 'main'),
    ['production']
  );
  assert.deepEqual(
    resolvePagesTargetEnvironments(
      { CF_PAGES_BRANCH: 'feature/admin-polish' },
      'main'
    ),
    ['preview']
  );
  assert.deepEqual(
    resolvePagesTargetEnvironments({ CF_PAGES_BRANCH: 'release' }, 'release'),
    ['production']
  );
  assert.deepEqual(
    resolvePagesTargetEnvironments({ CF_PAGES_BRANCH: 'main' }, 'release'),
    ['preview']
  );

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cf-infra02-'));
  const wranglerTomlPath = path.join(tmpDir, 'wrangler.toml');
  const wranglerTemplatePath = path.join(tmpDir, 'wrangler.template.toml');
  fs.writeFileSync(
    wranglerTemplatePath,
    'name = "messenger-clone"\ncompatibility_date = "2026-11-29"\n',
    'utf8'
  );

  const patchedPayloads: Array<{
    deployment_configs: Record<
      string,
      {
        d1_databases?: Record<string, { id: string }>;
        r2_buckets?: Record<string, { name: string }>;
        env_vars?: Record<string, { type: string; value: string }>;
      }
    >;
  }> = [];

  const mockFetch: typeof fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input.toString();
    const method = (init?.method ?? 'GET').toUpperCase();

    if (url.endsWith('/user/tokens/verify')) {
      return new Response(
        JSON.stringify({ success: true, result: { id: 'tok-1', status: 'active' } }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    if (url.includes('/d1/database?')) {
      return new Response(
        JSON.stringify({
          success: true,
          result: [{ uuid: 'd1-uuid-infra02', name: 'messenger-db' }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    if (url.endsWith('/r2/buckets/messenger-clone-r2') && method === 'GET') {
      return new Response(
        JSON.stringify({ success: true, result: { name: 'messenger-clone-r2' } }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    if (url.includes('/pages/projects/') && method === 'GET') {
      return new Response(
        JSON.stringify({
          success: true,
          result: {
            name: 'messenger-clone',
            production_branch: 'main',
            deployment_configs: {
              production: {
                env_vars: {
                  API_AUTH_TOKEN: { type: 'secret_text', value: '' },
                  DASHBOARD_ONLY_SECRET: { type: 'secret_text', value: '' },
                  NODE_VERSION: { type: 'plain_text', value: '22' },
                },
              },
              preview: {
                env_vars: {
                  PREVIEW_TOKEN: { type: 'secret_text', value: '' },
                  NODE_VERSION: { type: 'plain_text', value: '22' },
                },
              },
            },
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }
    if (url.includes('/pages/projects/') && method === 'PATCH') {
      patchedPayloads.push(JSON.parse(String(init?.body ?? '{}')));
      return new Response(
        JSON.stringify({ success: true, result: { name: 'messenger-clone' } }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    throw new Error(`Unexpected fetch in INFRA-02 test: ${method} ${url}`);
  };

  try {
    // 1) Preview branch build: must PATCH ONLY preview and preserve PREVIEW_TOKEN when present in env,
    // without touching deployment_configs.production secrets at all.
    const previewRes = await runCloudflareAutoProvision({
      env: {
        CLOUDFLARE_API_TOKEN: 'cf-infra02-token',
        CLOUDFLARE_ACCOUNT_ID: '0123456789abcdef0123456789abcdef',
        CF_PAGES_PROJECT_NAME: 'messenger-clone',
        CF_PAGES_BRANCH: 'feature/preview-isolation',
        PREVIEW_TOKEN: 'preview-secret-value',
      },
      fetchFn: mockFetch,
      wranglerTomlPath,
      wranglerTemplatePath,
      logger: () => {},
    });
    assert.equal(previewRes.status, 'provisioned');
    assert.equal(previewRes.pagesProjectPatched, true);
    assert.equal(patchedPayloads.length, 1);
    const previewPatch = patchedPayloads[0]!.deployment_configs;
    assert.equal('production' in previewPatch, false);
    assert.ok(previewPatch.preview);
    assert.deepEqual(previewPatch.preview?.env_vars?.PREVIEW_TOKEN, {
      type: 'secret_text',
      value: 'preview-secret-value',
    });

    // 2) Local CLI / production run missing DASHBOARD_ONLY_SECRET in env: must attach DB & APP_R2
    // while omitting env_vars on production so Dashboard secrets are never wiped.
    const cliLogs: string[] = [];
    const prodRes = await runCloudflareAutoProvision({
      env: {
        CLOUDFLARE_API_TOKEN: 'cf-infra02-token',
        CLOUDFLARE_ACCOUNT_ID: '0123456789abcdef0123456789abcdef',
        CF_PAGES_PROJECT_NAME: 'messenger-clone',
        API_AUTH_TOKEN: 'prod-auth-token',
      },
      fetchFn: mockFetch,
      wranglerTomlPath,
      wranglerTemplatePath,
      logger: (line) => cliLogs.push(line),
    });
    assert.equal(prodRes.status, 'provisioned');
    assert.equal(prodRes.pagesProjectPatched, true);
    assert.equal(patchedPayloads.length, 2);
    const prodPatch = patchedPayloads[1]!.deployment_configs;
    assert.equal('preview' in prodPatch, false);
    assert.deepEqual(prodPatch.production?.d1_databases?.DB, {
      id: 'd1-uuid-infra02',
    });
    assert.deepEqual(prodPatch.production?.r2_buckets?.APP_R2, {
      name: 'messenger-clone-r2',
    });
    assert.equal('env_vars' in (prodPatch.production ?? {}), false);
    assert.ok(
      cliLogs.some((line) => line.includes('DASHBOARD_ONLY_SECRET')),
      `Expected notice naming skipped masked secret, got: ${JSON.stringify(cliLogs)}`
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
