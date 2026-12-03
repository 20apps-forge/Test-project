import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { CreateApiAppOptions, createApiApp } from './server';
import { resolveNodePersistence } from './src/core/db/nodeDbAdapter';

async function withServer(
  run: (baseUrl: string) => Promise<void>,
  options?: CreateApiAppOptions
): Promise<void> {
  const app = createApiApp(options);
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  try {
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
    const dispose = app.locals.disposePersistence as
      | (() => Promise<void>)
      | undefined;
    if (dispose) {
      await dispose();
    }
  }
}

test('GET /api/health, HEAD, OPTIONS, and /api/chats return valid baseline payloads', async () => {
  await withServer(async (baseUrl) => {
    const optionsRes = await fetch(`${baseUrl}/api/config`, { method: 'OPTIONS' });
    assert.equal(optionsRes.status, 204);

    const headRes = await fetch(`${baseUrl}/api/health`, { method: 'HEAD' });
    assert.equal(headRes.status, 200);

    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = (await healthRes.json()) as {
      ok: boolean;
      runtime: string;
      storageMode: string;
    };
    assert.equal(healthJson.ok, true);
    assert.equal(healthJson.runtime, 'express-node');
    assert.equal(healthJson.storageMode, 'memory');

    const chatsRes = await fetch(`${baseUrl}/api/chats`);
    assert.equal(chatsRes.status, 200);
    const chatsJson = (await chatsRes.json()) as {
      chats: unknown[];
      threadsByChatId: Record<string, unknown[]>;
    };
    assert.equal(chatsJson.chats.length, 9);
    assert.equal(chatsJson.threadsByChatId['4']?.length, 6);
    assert.equal(chatsJson.threadsByChatId['1']?.length, 1);

    const heshamMsgs = await fetch(`${baseUrl}/api/chats/1/messages`);
    assert.equal(heshamMsgs.status, 200);
    const heshamJson = (await heshamMsgs.json()) as {
      items: Array<{ kind: string; text?: string }>;
    };
    assert.equal(heshamJson.items.length, 1);
    assert.equal(heshamJson.items[0]?.kind, 'text');
  });
});

test('API validates invalid IDs, blank messages, and unknown routes with JSON errors', async () => {
  await withServer(async (baseUrl) => {
    const badId = await fetch(`${baseUrl}/api/chats/abc/messages`);
    assert.equal(badId.status, 400);
    const badIdJson = (await badId.json()) as { code: string };
    assert.equal(badIdJson.code, 'INVALID_CHAT_ID');

    const blankMsg = await fetch(`${baseUrl}/api/chats/4/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: '   ' }),
    });
    assert.equal(blankMsg.status, 400);

    const notFound = await fetch(`${baseUrl}/api/unknown-endpoint`);
    assert.equal(notFound.status, 404);
    const notFoundJson = (await notFound.json()) as { code: string };
    assert.equal(notFoundJson.code, 'NOT_FOUND');
  });
});

test('POST /api/workspace/tasks and PATCH /api/workspace/tasks/:id persist task state', async () => {
  await withServer(async (baseUrl) => {
    const createRes = await fetch(`${baseUrl}/api/workspace/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'API Verified Task', linkedChatId: 4 }),
    });
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()) as {
      task: { id: number; status: string; title: string };
    };
    assert.equal(created.task.title, 'API Verified Task');
    assert.equal(created.task.status, 'pending');

    const patchRes = await fetch(
      `${baseUrl}/api/workspace/tasks/${created.task.id}`,
      { method: 'PATCH' }
    );
    assert.equal(patchRes.status, 200);
    const patched = (await patchRes.json()) as { task: { status: string } };
    assert.equal(patched.task.status, 'in_progress');
  });
});

test('POST /api/chats/:id/messages and PATCH read/mute persist chat updates', async () => {
  await withServer(async (baseUrl) => {
    const sendRes = await fetch(`${baseUrl}/api/chats/4/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Phase 05 test message' }),
    });
    assert.equal(sendRes.status, 201);
    const sent = (await sendRes.json()) as {
      item: { text: string; sender: string };
      chat: { lastMsg: string };
    };
    assert.equal(sent.item.text, 'Phase 05 test message');
    assert.equal(sent.item.sender, 'me');
    assert.equal(sent.chat.lastMsg, 'Phase 05 test message');

    const muteRes = await fetch(`${baseUrl}/api/chats/4/mute`, {
      method: 'PATCH',
    });
    assert.equal(muteRes.status, 200);
    const muted = (await muteRes.json()) as { chat: { isMuted: boolean } };
    assert.equal(muted.chat.isMuted, true);

    const readRes = await fetch(`${baseUrl}/api/chats/5/read`, {
      method: 'PATCH',
    });
    assert.equal(readRes.status, 200);
    const read = (await readRes.json()) as { chat: { isUnread: boolean } };
    assert.equal(read.chat.isUnread, false);
  });
});

test('POST /api/chats/profiles supports builtin mode, reload persistence, and baseline default reset', async () => {
  await withServer(async (baseUrl) => {
    const applyRes = await fetch(`${baseUrl}/api/chats/profiles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'builtin', scope: 'direct', seed: 101 }),
    });
    assert.equal(applyRes.status, 200);
    const applied = (await applyRes.json()) as {
      chats: Array<{
        id: number;
        name: string;
        avatar: string;
        fallbackAvatar?: string;
        chatCategory?: string;
      }>;
      profileConfig: { mode: string; scope: string; sourceUsed: string };
    };

    assert.equal(applied.profileConfig.mode, 'builtin');
    assert.equal(applied.profileConfig.sourceUsed, 'builtin-local');

    const chat4 = applied.chats.find((c) => c.id === 4);
    const group5 = applied.chats.find((c) => c.id === 5);
    assert.ok(chat4 && chat4.name !== 'Ahmed Mahmoud HAmmad');
    assert.ok(chat4.avatar.startsWith('/src/globalAsset/entryPages/ChatsPage/photos/avatars/'));
    assert.equal(group5?.name, 'عيلة 7 نجوم 🥰🥰😂');

    // Verify reload persistence via GET /api/chats
    const reloadRes = await fetch(`${baseUrl}/api/chats`);
    const reloaded = (await reloadRes.json()) as {
      chats: Array<{ id: number; name: string }>;
      profileConfig: { mode: string; sourceUsed: string };
    };
    assert.equal(reloaded.profileConfig.mode, 'builtin');
    assert.equal(reloaded.chats.find((c) => c.id === 4)?.name, chat4.name);

    // Verify reset to default restores Ahmed Mahmoud HAmmad
    const resetRes = await fetch(`${baseUrl}/api/chats/profiles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'default', scope: 'direct' }),
    });
    assert.equal(resetRes.status, 200);
    const resetJson = (await resetRes.json()) as {
      chats: Array<{ id: number; name: string; fallbackAvatar?: string }>;
      profileConfig: { mode: string; sourceUsed: string };
    };
    assert.equal(resetJson.profileConfig.sourceUsed, 'baseline-default');
    assert.equal(
      resetJson.chats.find((c) => c.id === 4)?.name,
      'Ahmed Mahmoud HAmmad'
    );
    assert.equal(resetJson.chats.find((c) => c.id === 4)?.fallbackAvatar, undefined);
  });
});

test('POST /api/chats/profiles auto mode uses live API when healthy and degrades cleanly to builtin-fallback on failure', async () => {
  // 1) Live API healthy path
  await withServer(
    async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/chats/profiles`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'auto', scope: 'direct', seed: 202 }),
      });
      assert.equal(res.status, 200);
      const body = (await res.json()) as {
        chats: Array<{ id: number; name: string; avatar: string; fallbackAvatar?: string }>;
        profileConfig: { sourceUsed: string };
      };
      assert.equal(body.profileConfig.sourceUsed, 'randomuser-api');
      const chat1 = body.chats.find((c) => c.id === 1);
      assert.equal(chat1?.name, 'Chloe Parker');
      assert.equal(
        chat1?.avatar,
        'https://randomuser.me/api/portraits/med/women/21.jpg'
      );
      assert.ok(chat1?.fallbackAvatar?.startsWith('/src/globalAsset/'));
    },
    {
      fetchRandomUsers: async () => ({
        results: [
          {
            name: { first: 'Chloe', last: 'Parker' },
            picture: { medium: 'https://randomuser.me/api/portraits/med/women/21.jpg' },
          },
        ],
      }),
    }
  );

  // 2) Live API failure / timeout path -> MUST still return 200 with builtin-fallback
  await withServer(
    async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/chats/profiles`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'auto', scope: 'direct', seed: 303 }),
      });
      assert.equal(res.status, 200);
      const body = (await res.json()) as {
        chats: Array<{ id: number; name: string; avatar: string }>;
        profileConfig: { mode: string; sourceUsed: string };
      };
      assert.equal(body.profileConfig.mode, 'auto');
      assert.equal(body.profileConfig.sourceUsed, 'builtin-fallback');
      const chat4 = body.chats.find((c) => c.id === 4);
      assert.ok(chat4 && chat4.name !== 'Ahmed Mahmoud HAmmad');
      assert.ok(chat4.avatar.startsWith('/src/globalAsset/entryPages/ChatsPage/photos/avatars/'));
    },
    {
      fetchRandomUsers: async () => {
        throw new Error('Simulated randomuser.me timeout');
      },
    }
  );
});

test('POST /api/chats/profiles validates invalid mode and scope with 400 JSON errors', async () => {
  await withServer(async (baseUrl) => {
    const badMode = await fetch(`${baseUrl}/api/chats/profiles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'invalid-mode', scope: 'direct' }),
    });
    assert.equal(badMode.status, 400);
    const badModeJson = (await badMode.json()) as { code: string };
    assert.equal(badModeJson.code, 'INVALID_PROFILE_MODE');

    const badScope = await fetch(`${baseUrl}/api/chats/profiles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'builtin', scope: 'invalid-scope' }),
    });
    assert.equal(badScope.status, 400);
    const badScopeJson = (await badScope.json()) as { code: string };
    assert.equal(badScopeJson.code, 'INVALID_PROFILE_SCOPE');
  });
});

test('GET and PATCH /api/config return defaults, persist valid updates, and reject invalid patches with 400', async () => {
  await withServer(async (baseUrl) => {
    const initialRes = await fetch(`${baseUrl}/api/config`);
    assert.equal(initialRes.status, 200);
    const initialJson = (await initialRes.json()) as {
      config: {
        schemaVersion: number;
        routing: {
          activeEntryPageId: string;
          activeTrgPageId: string;
          autoTrgRouting: boolean;
          autoTrgRoutingDelayMs: number;
        };
        popup: { enabled: boolean; continueLabel: string };
        profiles: { defaultMode: string; randomizeOnReload: boolean };
      };
    };
    assert.equal(initialJson.config.schemaVersion, 1);
    assert.equal(initialJson.config.routing.activeEntryPageId, 'facebook-messenger');
    assert.equal(initialJson.config.routing.activeTrgPageId, 'windows-light');
    assert.equal(initialJson.config.routing.autoTrgRouting, false);
    assert.equal(initialJson.config.routing.autoTrgRoutingDelayMs, 5000);
    assert.equal(initialJson.config.popup.enabled, true);

    const patchRes = await fetch(`${baseUrl}/api/config`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        routing: {
          activeEntryPageId: 'instagram-direct',
          activeTrgPageId: 'support-privacy',
          autoTrgRouting: true,
          autoTrgRoutingDelayMs: 1800,
          triggerTargetMap: { 'promo-cta': 'support-account' },
        },
        popup: { continueLabel: 'Open Now' },
        profiles: { randomizeOnReload: false },
      }),
    });
    assert.equal(patchRes.status, 200);
    const patchJson = (await patchRes.json()) as {
      config: {
        routing: {
          activeEntryPageId: string;
          activeTrgPageId: string;
          autoTrgRouting: boolean;
          autoTrgRoutingDelayMs: number;
          triggerTargetMap: Record<string, string>;
        };
        popup: { continueLabel: string };
        profiles: { randomizeOnReload: boolean };
      };
    };
    assert.equal(patchJson.config.routing.activeEntryPageId, 'instagram-direct');
    assert.equal(patchJson.config.routing.activeTrgPageId, 'support-privacy');
    assert.equal(patchJson.config.routing.autoTrgRouting, true);
    assert.equal(patchJson.config.routing.autoTrgRoutingDelayMs, 1800);
    assert.equal(patchJson.config.routing.triggerTargetMap['promo-cta'], 'support-account');
    assert.equal(patchJson.config.popup.continueLabel, 'Open Now');
    assert.equal(patchJson.config.profiles.randomizeOnReload, false);

    // Reload persistence check
    const reloadedRes = await fetch(`${baseUrl}/api/config`);
    assert.equal(reloadedRes.status, 200);
    const reloadedJson = (await reloadedRes.json()) as typeof patchJson;
    assert.equal(reloadedJson.config.routing.activeEntryPageId, 'instagram-direct');

    // Invalid unregistered Page ID -> 400 INVALID_APP_CONFIG
    const badRes = await fetch(`${baseUrl}/api/config`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        routing: { activeEntryPageId: 'unknown-provider' },
      }),
    });
    assert.equal(badRes.status, 400);
    const badJson = (await badRes.json()) as { code: string };
    assert.equal(badJson.code, 'INVALID_APP_CONFIG');
  });
});

test('GET and PATCH /api/config support per-page config overrides, persistence, and 400 validation', async () => {
  await withServer(async (baseUrl) => {
    const patchRes = await fetch(`${baseUrl}/api/config`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pages: {
          'facebook-messenger': {
            entryPopup: { brandTitle: 'Messenger Beta', acceptLabel: 'Agree' },
          },
          'support-center': {
            trgPopups: {
              'ticket-confirm': { title: 'Send Ticket?' },
            },
          },
          'windows-light-page': {
            mainDialogPopup: { confirmLabel: 'Authorize' },
          },
        },
      }),
    });
    assert.equal(patchRes.status, 200);

    const getRes = await fetch(`${baseUrl}/api/config`);
    assert.equal(getRes.status, 200);
    const getJson = (await getRes.json()) as {
      config: {
        pages: {
          'facebook-messenger': { entryPopup: { brandTitle: string; acceptLabel: string; ignoreLabel: string } };
          'support-center': { trgPopups: { 'ticket-confirm': { title: string } } };
          'windows-light-page': { mainDialogPopup: { confirmLabel: string } };
        };
      };
    };
    assert.equal(getJson.config.pages['facebook-messenger'].entryPopup.brandTitle, 'Messenger Beta');
    assert.equal(getJson.config.pages['facebook-messenger'].entryPopup.acceptLabel, 'Agree');
    assert.equal(getJson.config.pages['facebook-messenger'].entryPopup.ignoreLabel, 'Ignore');
    assert.equal(
      getJson.config.pages['support-center'].trgPopups['ticket-confirm'].title,
      'Send Ticket?'
    );
    assert.equal(
      getJson.config.pages['windows-light-page'].mainDialogPopup.confirmLabel,
      'Authorize'
    );

    const badPageIdRes = await fetch(`${baseUrl}/api/config`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pages: { 'nonexistent-page': { entryPopup: { brandTitle: 'X' } } },
      }),
    });
    assert.equal(badPageIdRes.status, 400);
    assert.equal(((await badPageIdRes.json()) as { code: string }).code, 'INVALID_APP_CONFIG');

    const badEmptyFieldRes = await fetch(`${baseUrl}/api/config`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pages: { 'facebook-messenger': { entryPopup: { acceptLabel: '   ' } } },
      }),
    });
    assert.equal(badEmptyFieldRes.status, 400);
    assert.equal(((await badEmptyFieldRes.json()) as { code: string }).code, 'INVALID_APP_CONFIG');
  });
});

test('SQLite persistence survives full createApiApp restart via DB_DRIVER and SQLITE_PATH', async () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'messenger-node-sqlite-'));
  const sqliteFile = path.join(tempRoot, 'nested', 'messenger.sqlite');

  let transformedChat4Name = '';
  let createdTaskId = 0;

  try {
    // 1. First server boot: mutate config (including pages), messages, tasks, and profiles
    await withServer(
      async (baseUrl) => {
        const healthRes = await fetch(`${baseUrl}/api/health`);
        assert.equal(healthRes.status, 200);
        const healthJson = (await healthRes.json()) as {
          ok: boolean;
          runtime: string;
          storageMode: string;
        };
        assert.equal(healthJson.ok, true);
        assert.equal(healthJson.runtime, 'express-node');
        assert.equal(healthJson.storageMode, 'sqlite');

        const patchRes = await fetch(`${baseUrl}/api/config`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            routing: { activeEntryPageId: 'instagram-direct' },
            pages: {
              'facebook-messenger': {
                entryPopup: { brandTitle: 'Messenger SQLite' },
              },
              'support-center': {
                trgPopups: { 'ticket-confirm': { title: 'Save To SQLite?' } },
              },
            },
          }),
        });
        assert.equal(patchRes.status, 200);

        const msgRes = await fetch(`${baseUrl}/api/chats/4/messages`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: 'SQLite restart verification message' }),
        });
        assert.equal(msgRes.status, 201);

        const taskRes = await fetch(`${baseUrl}/api/workspace/tasks`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: 'Persist SQLite Task', linkedChatId: 4 }),
        });
        assert.equal(taskRes.status, 201);
        const taskJson = (await taskRes.json()) as { task: { id: number } };
        createdTaskId = taskJson.task.id;

        const patchTaskRes = await fetch(
          `${baseUrl}/api/workspace/tasks/${createdTaskId}`,
          { method: 'PATCH' }
        );
        assert.equal(patchTaskRes.status, 200);

        const profileRes = await fetch(`${baseUrl}/api/chats/profiles`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mode: 'builtin', scope: 'direct', seed: 404 }),
        });
        assert.equal(profileRes.status, 200);
        const profileJson = (await profileRes.json()) as {
          chats: Array<{ id: number; name: string }>;
        };
        transformedChat4Name =
          profileJson.chats.find((c) => c.id === 4)?.name ?? '';
        assert.ok(transformedChat4Name.length > 0);
      },
      { dbDriver: 'sqlite', sqlitePath: sqliteFile }
    );

    assert.equal(fs.existsSync(sqliteFile), true);

    // 2. Second server boot reading env config from scratch on the same SQLite file
    await withServer(
      async (baseUrl) => {
        const healthRes = await fetch(`${baseUrl}/api/health`);
        const healthJson = (await healthRes.json()) as { storageMode: string };
        assert.equal(healthJson.storageMode, 'sqlite');

        const configRes = await fetch(`${baseUrl}/api/config`);
        assert.equal(configRes.status, 200);
        const configJson = (await configRes.json()) as {
          config: {
            routing: { activeEntryPageId: string };
            pages: {
              'facebook-messenger': { entryPopup: { brandTitle: string; acceptLabel: string } };
              'support-center': { trgPopups: { 'ticket-confirm': { title: string } } };
            };
          };
        };
        assert.equal(configJson.config.routing.activeEntryPageId, 'instagram-direct');
        assert.equal(
          configJson.config.pages['facebook-messenger'].entryPopup.brandTitle,
          'Messenger SQLite'
        );
        assert.equal(
          configJson.config.pages['facebook-messenger'].entryPopup.acceptLabel,
          'Accept'
        );
        assert.equal(
          configJson.config.pages['support-center'].trgPopups['ticket-confirm'].title,
          'Save To SQLite?'
        );

        const msgRes = await fetch(`${baseUrl}/api/chats/4/messages`);
        const msgJson = (await msgRes.json()) as {
          items: Array<{ text?: string }>;
        };
        assert.equal(
          msgJson.items[msgJson.items.length - 1]?.text,
          'SQLite restart verification message'
        );

        const chatsRes = await fetch(`${baseUrl}/api/chats`);
        const chatsJson = (await chatsRes.json()) as {
          chats: Array<{ id: number; name: string }>;
          profileConfig: { mode: string; seed: number };
        };
        assert.equal(chatsJson.profileConfig.mode, 'builtin');
        assert.equal(chatsJson.profileConfig.seed, 404);
        assert.equal(
          chatsJson.chats.find((c) => c.id === 4)?.name,
          transformedChat4Name
        );

        const tasksRes = await fetch(`${baseUrl}/api/workspace/tasks`);
        const tasksJson = (await tasksRes.json()) as {
          tasks: Array<{ id: number; title: string; status: string }>;
        };
        const persistedTask = tasksJson.tasks.find((t) => t.id === createdTaskId);
        assert.equal(persistedTask?.title, 'Persist SQLite Task');
        assert.equal(persistedTask?.status, 'in_progress');

        const badConfigRes = await fetch(`${baseUrl}/api/config`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pages: { 'nonexistent-page': { entryPopup: { brandTitle: 'Bad' } } },
          }),
        });
        assert.equal(badConfigRes.status, 400);
        assert.equal(
          ((await badConfigRes.json()) as { code: string }).code,
          'INVALID_APP_CONFIG'
        );
      },
      {
        env: {
          DB_DRIVER: 'sqlite',
          SQLITE_PATH: sqliteFile,
        },
      }
    );
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test('resolveNodePersistence selects sqlite/postgresql/neon/memory safely and rejects invalid configs', async () => {
  const mem = resolveNodePersistence({ env: {} });
  assert.equal(mem.driver, 'memory');
  assert.equal(mem.storageLabel, 'memory');
  assert.equal(mem.persistence, undefined);
  await mem.dispose();

  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'messenger-adapter-'));
  try {
    const sqliteAuto = resolveNodePersistence({
      env: { SQLITE_PATH: path.join(tempRoot, 'auto.sqlite') },
    });
    assert.equal(sqliteAuto.driver, 'sqlite');
    assert.equal(sqliteAuto.storageLabel, 'sqlite');
    assert.ok(sqliteAuto.persistence);
    await sqliteAuto.dispose();

    const forcedMemory = resolveNodePersistence({
      env: {
        DB_DRIVER: 'memory',
        SQLITE_PATH: path.join(tempRoot, 'ignored.sqlite'),
        DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
      },
    });
    assert.equal(forcedMemory.driver, 'memory');
    assert.equal(forcedMemory.storageLabel, 'memory');
    assert.equal(forcedMemory.persistence, undefined);
    await forcedMemory.dispose();

    const pgAuto = resolveNodePersistence({
      env: {
        DATABASE_URL: 'postgresql://user:pass@localhost:5432/messenger_clone',
        PG_SSL: 'require',
      },
    });
    assert.equal(pgAuto.driver, 'postgresql');
    assert.equal(pgAuto.storageLabel, 'postgresql');
    assert.ok(pgAuto.persistence);
    await pgAuto.dispose();

    const neonExplicit = resolveNodePersistence({
      env: {
        DB_DRIVER: 'neon',
        DATABASE_URL: 'postgresql://user:pass@ep-demo.us-east-2.aws.neon.tech/neondb',
      },
    });
    assert.equal(neonExplicit.driver, 'neon');
    assert.equal(neonExplicit.storageLabel, 'postgresql');
    assert.ok(neonExplicit.persistence);
    await neonExplicit.dispose();

    assert.throws(
      () => resolveNodePersistence({ env: { DB_DRIVER: 'invalid-driver' } }),
      /Unsupported DB_DRIVER/
    );
    assert.throws(
      () => resolveNodePersistence({ env: { DB_DRIVER: 'postgresql' } }),
      /requires DATABASE_URL/
    );
    assert.throws(
      () => resolveNodePersistence({ env: { DB_DRIVER: 'neon' } }),
      /requires DATABASE_URL/
    );
    assert.throws(
      () => resolveNodePersistence({ env: { DATABASE_URL: 'mysql://localhost/db' } }),
      /Unsupported DATABASE_URL scheme/
    );
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

