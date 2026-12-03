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
  const health = (await healthRes.json()) as {
    ok: boolean;
    service: string;
    runtime: string;
    storageMode: string;
  };
  assert.equal(health.ok, true);
  assert.equal(health.service, 'messenger-clone-api');
  assert.equal(health.runtime, 'cloudflare-pages-functions');
  assert.equal(health.storageMode, 'memory');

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
    fetchRandomUsers: async () => {
      throw new Error('Simulated edge fetch error');
    },
  });

  // PATCH /api/config
  const patchConfigRes = await invokePagesFunction(handler, '/api/config', {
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

  // POST /api/chats/:id/messages + PATCH read/mute
  const msgRes = await invokePagesFunction(handler, '/api/chats/4/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: 'Edge Worker message' }),
  });
  assert.equal(msgRes.status, 201);
  const msgJson = (await msgRes.json()) as { item: { text: string } };
  assert.equal(msgJson.item.text, 'Edge Worker message');

  const muteRes = await invokePagesFunction(handler, '/api/chats/4/mute', {
    method: 'PATCH',
  });
  assert.equal(muteRes.status, 200);
  assert.equal(((await muteRes.json()) as { chat: { isMuted: boolean } }).chat.isMuted, true);

  const readRes = await invokePagesFunction(handler, '/api/chats/5/read', {
    method: 'PATCH',
  });
  assert.equal(readRes.status, 200);
  assert.equal(((await readRes.json()) as { chat: { isUnread: boolean } }).chat.isUnread, false);

  // POST /api/chats/profiles auto fallback
  const profileRes = await invokePagesFunction(handler, '/api/chats/profiles', {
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
  const taskCreateRes = await invokePagesFunction(handler, '/api/workspace/tasks', {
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
    `/api/workspace/tasks/${createdTask.task.id}`,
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

  const kvHealthRes = await invokePagesFunction(
    isolateA,
    '/api/health',
    undefined,
    { APP_STATE_KV: sharedKv }
  );
  assert.equal(kvHealthRes.status, 200);
  assert.equal(
    ((await kvHealthRes.json()) as { storageMode: string }).storageMode,
    'cloudflare-kv'
  );

  // Mutate in isolate A (including per-page config overrides)
  const patchRes = await invokePagesFunction(
    isolateA,
    '/api/config',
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
            trgPopups: { 'support-notice': { confirmLabel: 'Proceed KV' } },
          },
        },
      }),
    },
    { APP_STATE_KV: sharedKv }
  );
  assert.equal(patchRes.status, 200);

  const badPagePatchRes = await invokePagesFunction(
    isolateA,
    '/api/config',
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pages: { unknown: { a: 'b' } } }),
    },
    { APP_STATE_KV: sharedKv }
  );
  assert.equal(badPagePatchRes.status, 400);
  assert.equal(((await badPagePatchRes.json()) as { code: string }).code, 'INVALID_APP_CONFIG');

  const taskRes = await invokePagesFunction(
    isolateA,
    '/api/workspace/tasks',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'KV Cross-Isolate Task' }),
    },
    { APP_STATE_KV: sharedKv }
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
        'support-center': { trgPopups: { 'support-notice': { confirmLabel: string } } };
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
    cfgB.config.pages['support-center'].trgPopups['support-notice'].confirmLabel,
    'Proceed KV'
  );

  const tasksBRes = await invokePagesFunction(
    isolateB,
    '/api/workspace/tasks',
    undefined,
    { APP_STATE_KV: sharedKv }
  );
  const tasksB = (await tasksBRes.json()) as { tasks: Array<{ title: string }> };
  assert.equal(tasksB.tasks[0]?.title, 'KV Cross-Isolate Task');

  // Failing / throwing KV should still degrade safely to baseline defaults
  const brokenKv = {
    async get() {
      throw new Error('KV read outage');
    },
    async put() {
      throw new Error('KV write outage');
    },
  } as unknown as KVNamespace;

  const fallbackRes = await invokePagesFunction(
    createPagesApiHandler(),
    '/api/chats',
    undefined,
    { APP_STATE_KV: brokenKv }
  );
  assert.equal(fallbackRes.status, 200);
});

test('Cloudflare Pages Function guards malformed JSON, oversized payloads, invalid IDs, and unknown routes', async () => {
  const handler = createPagesApiHandler();

  const badJsonRes = await invokePagesFunction(handler, '/api/config', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: '{invalid-json',
  });
  assert.equal(badJsonRes.status, 400);
  assert.equal(((await badJsonRes.json()) as { code: string }).code, 'INVALID_JSON');

  const tooLargeRes = await invokePagesFunction(handler, '/api/chats/4/messages', {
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
  };

  return {
    d1: d1Like as unknown as D1Database,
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

test('Cloudflare Pages Function persists state across isolates via D1 DB binding', async () => {
  const { d1, close } = createMockD1Database();
  try {
    const isolateA = createPagesApiHandler();
    const isolateB = createPagesApiHandler();

    const healthA = await invokePagesFunction(isolateA, '/api/health', undefined, {
      DB: d1,
    });
    assert.equal(healthA.status, 200);
    assert.equal(
      ((await healthA.json()) as { storageMode: string }).storageMode,
      'cloudflare-d1'
    );

    const patchRes = await invokePagesFunction(
      isolateA,
      '/api/config',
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
      { DB: d1 }
    );
    assert.equal(patchRes.status, 200);

    const msgRes = await invokePagesFunction(
      isolateA,
      '/api/chats/4/messages',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: 'Persisted in Cloudflare D1' }),
      },
      { DB: d1 }
    );
    assert.equal(msgRes.status, 201);

    const taskRes = await invokePagesFunction(
      isolateA,
      '/api/workspace/tasks',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'D1 Edge Task', linkedChatId: 4 }),
      },
      { DB: d1 }
    );
    assert.equal(taskRes.status, 201);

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
      '/api/workspace/tasks',
      undefined,
      { DB: d1 }
    );
    const tasksB = (await tasksBRes.json()) as { tasks: Array<{ title: string }> };
    assert.equal(tasksB.tasks[0]?.title, 'D1 Edge Task');
  } finally {
    close();
  }
});

test('Cloudflare Pages Function enforces DB -> DATABASE_URL -> APP_STATE_KV -> memory precedence and survives SQL outage', async () => {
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
    const d1First = await invokePagesFunction(handler, '/api/health', undefined, {
      DB: d1,
      DATABASE_URL: neonUrl,
      APP_STATE_KV: sharedKv,
    });
    assert.equal(((await d1First.json()) as { storageMode: string }).storageMode, 'cloudflare-d1');

    // 2. DATABASE_URL + APP_STATE_KV present (no D1) -> Neon Postgres wins
    const neonSecond = await invokePagesFunction(handler, '/api/health', undefined, {
      DATABASE_URL: neonUrl,
      APP_STATE_KV: sharedKv,
    });
    assert.equal(((await neonSecond.json()) as { storageMode: string }).storageMode, 'postgresql');

    const neonSaveRes = await invokePagesFunction(
      handler,
      '/api/config',
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ popup: { continueLabel: 'Continue Neon' } }),
      },
      { DATABASE_URL: neonUrl }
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
    const kvFallback = await invokePagesFunction(handler, '/api/health', undefined, {
      DATABASE_URL: 'invalid://url',
      APP_STATE_KV: sharedKv,
    });
    assert.equal(((await kvFallback.json()) as { storageMode: string }).storageMode, 'cloudflare-kv');

    // 4. Failing D1 binding still serves baseline APIs cleanly without 500/1101 crash
    const brokenD1 = {
      async exec() {
        throw new Error('D1 exec outage');
      },
      prepare() {
        throw new Error('D1 prepare outage');
      },
    } as unknown as D1Database;

    const outageChatsRes = await invokePagesFunction(
      createPagesApiHandler(),
      '/api/chats',
      undefined,
      { DB: brokenD1 }
    );
    assert.equal(outageChatsRes.status, 200);

    const outageMsgRes = await invokePagesFunction(
      createPagesApiHandler(),
      '/api/chats/4/messages',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: 'Resilient during D1 outage' }),
      },
      { DB: brokenD1 }
    );
    assert.equal(outageMsgRes.status, 201);
  } finally {
    close();
    await backingNeonDb.dispose();
  }
});

