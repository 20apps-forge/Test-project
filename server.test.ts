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
    const healthJson = (await healthRes.json()) as Record<string, unknown>;
    assert.equal(healthJson.ok, true);
    assert.equal(healthJson.service, 'messenger-clone-api');
    assert.equal('runtime' in healthJson, false);
    assert.equal('storageMode' in healthJson, false);
    assert.equal('storageHealthy' in healthJson, false);

    const adminHealthRes = await fetch(`${baseUrl}/api/admin/health`);
    assert.equal(adminHealthRes.status, 200);
    const adminHealthJson = (await adminHealthRes.json()) as {
      ok: boolean;
      runtime: string;
      storageMode: string;
      storageHealthy: boolean;
    };
    assert.equal(adminHealthJson.ok, true);
    assert.equal(adminHealthJson.runtime, 'express-node');
    assert.equal(adminHealthJson.storageMode, 'memory');
    assert.equal(adminHealthJson.storageHealthy, true);

    const chatsRes = await fetch(`${baseUrl}/api/chats`);
    assert.equal(chatsRes.status, 200);
    const chatsJson = (await chatsRes.json()) as {
      chats: unknown[];
      threadsByChatId: Record<string, unknown[]>;
    };
    assert.equal(chatsJson.chats.length, 9);
    assert.equal(chatsJson.threadsByChatId['4']?.length, 6);
    assert.equal(chatsJson.threadsByChatId['1']?.length, 1);

    const heshamMsgs = await fetch(`${baseUrl}/api/admin/chats/1/messages`);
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

    const blankMsg = await fetch(`${baseUrl}/api/admin/chats/4/messages`, {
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

test('POST /api/admin/tasks and PATCH /api/admin/tasks/:id persist task state and details', async () => {
  await withServer(async (baseUrl) => {
    const createRes = await fetch(`${baseUrl}/api/admin/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'API Verified Task',
        details: 'Detailed support ticket reproduction steps',
        linkedChatId: 4,
      }),
    });
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()) as {
      task: { id: number; status: string; title: string; details?: string };
    };
    assert.equal(created.task.title, 'API Verified Task');
    assert.equal(
      created.task.details,
      'Detailed support ticket reproduction steps'
    );
    assert.equal(created.task.status, 'pending');

    // Invalid details (> 2000 chars) returns 400 INVALID_TASK_DETAILS
    const tooLongDetailsRes = await fetch(`${baseUrl}/api/admin/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Valid Title',
        details: 'x'.repeat(2005),
      }),
    });
    assert.equal(tooLongDetailsRes.status, 400);
    assert.equal(
      ((await tooLongDetailsRes.json()) as { code: string }).code,
      'INVALID_TASK_DETAILS'
    );

    const patchRes = await fetch(
      `${baseUrl}/api/admin/tasks/${created.task.id}`,
      { method: 'PATCH' }
    );
    assert.equal(patchRes.status, 200);
    const patched = (await patchRes.json()) as {
      task: { status: string; details?: string };
    };
    assert.equal(patched.task.status, 'in_progress');
    assert.equal(
      patched.task.details,
      'Detailed support ticket reproduction steps'
    );

    // Rich PATCH updating title, priority, and details
    const editRes = await fetch(
      `${baseUrl}/api/admin/tasks/${created.task.id}`,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Edited Task Title',
          priority: 'high',
          details: 'Updated ticket details',
        }),
      }
    );
    assert.equal(editRes.status, 200);
    const edited = (await editRes.json()) as {
      task: { title: string; priority: string; details?: string };
    };
    assert.equal(edited.task.title, 'Edited Task Title');
    assert.equal(edited.task.priority, 'high');
    assert.equal(edited.task.details, 'Updated ticket details');

    // DELETE /api/workspace/tasks/:id removes the task
    const delRes = await fetch(
      `${baseUrl}/api/admin/tasks/${created.task.id}`,
      { method: 'DELETE' }
    );
    assert.equal(delRes.status, 200);
    const deleted = (await delRes.json()) as {
      deletedId: number;
      tasks: Array<{ id: number }>;
    };
    assert.equal(deleted.deletedId, created.task.id);
    assert.equal(
      deleted.tasks.some((t) => t.id === created.task.id),
      false
    );

    // Second DELETE returns 404 TASK_NOT_FOUND
    const delMissingRes = await fetch(
      `${baseUrl}/api/admin/tasks/${created.task.id}`,
      { method: 'DELETE' }
    );
    assert.equal(delMissingRes.status, 404);
  });
});

test('POST /api/admin/chats/:id/messages and PATCH read/mute persist chat updates', async () => {
  await withServer(async (baseUrl) => {
    const sendRes = await fetch(`${baseUrl}/api/admin/chats/4/messages`, {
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

    const muteRes = await fetch(`${baseUrl}/api/admin/chats/4/mute`, {
      method: 'PATCH',
    });
    assert.equal(muteRes.status, 200);
    const muted = (await muteRes.json()) as { chat: { isMuted: boolean } };
    assert.equal(muted.chat.isMuted, true);

    const readRes = await fetch(`${baseUrl}/api/admin/chats/5/read`, {
      method: 'PATCH',
    });
    assert.equal(readRes.status, 200);
    const read = (await readRes.json()) as { chat: { isUnread: boolean } };
    assert.equal(read.chat.isUnread, false);
  });
});

test('POST /api/admin/chats/profiles supports builtin mode, reload persistence, and baseline default reset', async () => {
  await withServer(async (baseUrl) => {
    const applyRes = await fetch(`${baseUrl}/api/admin/chats/profiles`, {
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
    const resetRes = await fetch(`${baseUrl}/api/admin/chats/profiles`, {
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

test('POST /api/admin/chats/profiles auto mode uses live API when healthy and degrades cleanly to builtin-fallback on failure', async () => {
  // 1) Live API healthy path
  await withServer(
    async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/admin/chats/profiles`, {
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
      const res = await fetch(`${baseUrl}/api/admin/chats/profiles`, {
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

test('POST /api/admin/chats/profiles validates invalid mode and scope with 400 JSON errors', async () => {
  await withServer(async (baseUrl) => {
    const badMode = await fetch(`${baseUrl}/api/admin/chats/profiles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'invalid-mode', scope: 'direct' }),
    });
    assert.equal(badMode.status, 400);
    const badModeJson = (await badMode.json()) as { code: string };
    assert.equal(badModeJson.code, 'INVALID_PROFILE_MODE');

    const badScope = await fetch(`${baseUrl}/api/admin/chats/profiles`, {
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

    const patchRes = await fetch(`${baseUrl}/api/admin/config`, {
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
    const badRes = await fetch(`${baseUrl}/api/admin/config`, {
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
    const patchRes = await fetch(`${baseUrl}/api/admin/config`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pages: {
          'facebook-messenger': {
            entryPopup: { brandTitle: 'Messenger Beta', acceptLabel: 'Agree' },
          },
          'support-center': {
            header: {
              sectionPrefix: 'Help Center Beta',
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
          'support-center': { header: { sectionPrefix: string } };
          'windows-light-page': { mainDialogPopup: { confirmLabel: string } };
        };
      };
    };
    assert.equal(getJson.config.pages['facebook-messenger'].entryPopup.brandTitle, 'Messenger Beta');
    assert.equal(getJson.config.pages['facebook-messenger'].entryPopup.acceptLabel, 'Agree');
    assert.equal(getJson.config.pages['facebook-messenger'].entryPopup.ignoreLabel, 'Ignore');
    assert.equal(
      getJson.config.pages['support-center'].header.sectionPrefix,
      'Help Center Beta'
    );
    assert.equal(
      getJson.config.pages['windows-light-page'].mainDialogPopup.confirmLabel,
      'Authorize'
    );

    const badPageIdRes = await fetch(`${baseUrl}/api/admin/config`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pages: { 'nonexistent-page': { entryPopup: { brandTitle: 'X' } } },
      }),
    });
    assert.equal(badPageIdRes.status, 400);
    assert.equal(((await badPageIdRes.json()) as { code: string }).code, 'INVALID_APP_CONFIG');

    const badEmptyFieldRes = await fetch(`${baseUrl}/api/admin/config`, {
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
        const healthRes = await fetch(`${baseUrl}/api/admin/health`);
        assert.equal(healthRes.status, 200);
        const healthJson = (await healthRes.json()) as {
          ok: boolean;
          runtime: string;
          storageMode: string;
        };
        assert.equal(healthJson.ok, true);
        assert.equal(healthJson.runtime, 'express-node');
        assert.equal(healthJson.storageMode, 'sqlite');

        const patchRes = await fetch(`${baseUrl}/api/admin/config`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            routing: { activeEntryPageId: 'instagram-direct' },
            pages: {
              'facebook-messenger': {
                entryPopup: { brandTitle: 'Messenger SQLite' },
              },
              'support-center': {
                overview: { topicsHeading: 'SQLite Support Topics' },
              },
            },
          }),
        });
        assert.equal(patchRes.status, 200);

        const msgRes = await fetch(`${baseUrl}/api/admin/chats/4/messages`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: 'SQLite restart verification message' }),
        });
        assert.equal(msgRes.status, 201);

        const taskRes = await fetch(`${baseUrl}/api/admin/tasks`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: 'Persist SQLite Task', linkedChatId: 4 }),
        });
        assert.equal(taskRes.status, 201);
        const taskJson = (await taskRes.json()) as { task: { id: number } };
        createdTaskId = taskJson.task.id;

        const patchTaskRes = await fetch(
          `${baseUrl}/api/admin/tasks/${createdTaskId}`,
          { method: 'PATCH' }
        );
        assert.equal(patchTaskRes.status, 200);

        const profileRes = await fetch(`${baseUrl}/api/admin/chats/profiles`, {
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
        const healthRes = await fetch(`${baseUrl}/api/admin/health`);
        const healthJson = (await healthRes.json()) as { storageMode: string };
        assert.equal(healthJson.storageMode, 'sqlite');

        const configRes = await fetch(`${baseUrl}/api/config`);
        assert.equal(configRes.status, 200);
        const configJson = (await configRes.json()) as {
          config: {
            routing: { activeEntryPageId: string };
            pages: {
              'facebook-messenger': { entryPopup: { brandTitle: string; acceptLabel: string } };
              'support-center': { overview: { topicsHeading: string } };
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
          configJson.config.pages['support-center'].overview.topicsHeading,
          'SQLite Support Topics'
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

        const tasksRes = await fetch(`${baseUrl}/api/admin/tasks`);
        const tasksJson = (await tasksRes.json()) as {
          tasks: Array<{ id: number; title: string; status: string }>;
        };
        const persistedTask = tasksJson.tasks.find((t) => t.id === createdTaskId);
        assert.equal(persistedTask?.title, 'Persist SQLite Task');
        assert.equal(persistedTask?.status, 'in_progress');

        const badConfigRes = await fetch(`${baseUrl}/api/admin/config`, {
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

test('concurrent mutating POST/PATCH requests serialize cleanly without lost updates on SQLite', async () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'messenger-concurrency-'));
  const sqliteFile = path.join(tempRoot, 'concurrent.sqlite');

  try {
    await withServer(
      async (baseUrl) => {
        const taskTitles = Array.from(
          { length: 8 },
          (_, i) => `Concurrent Task #${i + 1}`
        );
        const msgTexts = Array.from(
          { length: 6 },
          (_, i) => `Concurrent Msg #${i + 1}`
        );

        const [taskResponses, msgResponses] = await Promise.all([
          Promise.all(
            taskTitles.map((title) =>
              fetch(`${baseUrl}/api/admin/tasks`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title, linkedChatId: 1 }),
              })
            )
          ),
          Promise.all(
            msgTexts.map((text) =>
              fetch(`${baseUrl}/api/admin/chats/1/messages`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ text }),
              })
            )
          ),
        ]);

        for (const res of taskResponses) {
          assert.equal(res.status, 201);
        }
        for (const res of msgResponses) {
          assert.equal(res.status, 201);
        }

        const tasksRes = await fetch(`${baseUrl}/api/admin/tasks`);
        const tasksJson = (await tasksRes.json()) as {
          tasks: Array<{ id: number; title: string }>;
        };
        for (const expectedTitle of taskTitles) {
          assert.ok(
            tasksJson.tasks.some((t) => t.title === expectedTitle),
            `Expected task "${expectedTitle}" to be persisted without lost updates`
          );
        }
        const uniqueTaskIds = new Set(tasksJson.tasks.map((t) => t.id));
        assert.equal(uniqueTaskIds.size, tasksJson.tasks.length);

        const msgsRes = await fetch(`${baseUrl}/api/admin/chats/1/messages`);
        const msgsJson = (await msgsRes.json()) as {
          items: Array<{ id: number; text?: string }>;
        };
        for (const expectedText of msgTexts) {
          assert.ok(
            msgsJson.items.some((m) => m.text === expectedText),
            `Expected message "${expectedText}" to be persisted without lost updates`
          );
        }
        const uniqueMsgIds = new Set(msgsJson.items.map((m) => m.id));
        assert.equal(uniqueMsgIds.size, msgsJson.items.length);
      },
      { dbDriver: 'sqlite', sqlitePath: sqliteFile }
    );
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test('Phase 03 security headers, CORS origin, Content-Type 415, API_AUTH_TOKEN 401, and mutating rate limit 429 work on Express', async () => {
  await withServer(
    async (baseUrl) => {
      const healthRes = await fetch(`${baseUrl}/api/health`);
      assert.equal(healthRes.status, 200);
      assert.equal(healthRes.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(healthRes.headers.get('x-frame-options'), 'SAMEORIGIN');
      assert.equal(
        healthRes.headers.get('referrer-policy'),
        'strict-origin-when-cross-origin'
      );
      assert.equal(
        healthRes.headers.get('access-control-allow-origin'),
        'https://portal.example.com'
      );

      // Unauthenticated mutating request must return 401 UNAUTHORIZED
      const unauthRes = await fetch(`${baseUrl}/api/admin/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Blocked Task' }),
      });
      assert.equal(unauthRes.status, 401);
      assert.equal(
        ((await unauthRes.json()) as { code: string }).code,
        'UNAUTHORIZED'
      );

      // Authenticated mutating request with wrong Content-Type must return 415 UNSUPPORTED_MEDIA_TYPE
      const wrongMediaRes = await fetch(`${baseUrl}/api/admin/tasks`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer secret-token-123',
          'Content-Type': 'text/plain',
        },
        body: JSON.stringify({ title: 'Wrong Media Type' }),
      });
      assert.equal(wrongMediaRes.status, 415);
      assert.equal(
        ((await wrongMediaRes.json()) as { code: string }).code,
        'UNSUPPORTED_MEDIA_TYPE'
      );

      // Authenticated valid mutating requests succeed up to rateLimitMaxMutatingPerMinute (2), then 3rd returns 429
      const ok1 = await fetch(`${baseUrl}/api/admin/tasks`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer secret-token-123',
          'Content-Type': 'application/json',
          'X-Forwarded-For': '203.0.113.10',
        },
        body: JSON.stringify({ title: 'Allowed Task 1' }),
      });
      assert.equal(ok1.status, 201);

      const ok2 = await fetch(`${baseUrl}/api/admin/tasks`, {
        method: 'POST',
        headers: {
          'X-Api-Key': 'secret-token-123',
          'Content-Type': 'application/json',
          'X-Forwarded-For': '203.0.113.10',
        },
        body: JSON.stringify({ title: 'Allowed Task 2' }),
      });
      assert.equal(ok2.status, 201);

      const rateLimited = await fetch(`${baseUrl}/api/admin/tasks`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer secret-token-123',
          'Content-Type': 'application/json',
          'X-Forwarded-For': '203.0.113.10',
        },
        body: JSON.stringify({ title: 'Rate Limited Task 3' }),
      });
      assert.equal(rateLimited.status, 429);
      assert.equal(
        ((await rateLimited.json()) as { code: string }).code,
        'RATE_LIMITED'
      );
    },
    {
      apiAuthToken: 'secret-token-123',
      corsOrigin: 'https://portal.example.com',
      rateLimitMaxMutatingPerMinute: 2,
      env: { TRUST_PROXY: '1' },
    }
  );
});

test('Phase 06 index.html metadata and server.ts production static cache-control policy are configured', () => {
  const indexHtml = fs.readFileSync(
    path.resolve(process.cwd(), 'index.html'),
    'utf-8'
  );
  assert.ok(
    indexHtml.includes(
      'Multi-channel team messaging workspace, configurable entry/target routing, and customer support desk.'
    )
  );
  const serverSource = fs.readFileSync(
    path.resolve(process.cwd(), 'server.ts'),
    'utf-8'
  );
  assert.ok(serverSource.includes("maxAge: '365d'"));
  assert.ok(serverSource.includes('immutable: true'));
  assert.ok(serverSource.includes("res.setHeader('Cache-Control', 'no-store')"));
});

test('Phase 04 dev-only /manage/ isolation is gated to non-production and excluded from dist/', () => {
  const serverSource = fs.readFileSync(
    path.resolve(process.cwd(), 'server.ts'),
    'utf-8'
  );
  const viteSource = fs.readFileSync(
    path.resolve(process.cwd(), 'vite.config.ts'),
    'utf-8'
  );
  assert.ok(serverSource.includes("app.use(\n        '/manage'"));
  assert.ok(
    serverSource.indexOf("'/manage'") > serverSource.indexOf('if (!isProd) {') &&
      serverSource.indexOf("'/manage'") < serverSource.lastIndexOf('} else {')
  );
  assert.ok(viteSource.includes("name: 'serve-dev-manage-tool'"));
  assert.ok(viteSource.includes("apply: 'serve'"));
  assert.ok(viteSource.includes("path.resolve(distDir, 'manage')"));
});

test('Phase 02 (PROD-04, PROD-05): Express blocks spoofed IP rate-limit bypass and preserves env API_AUTH_TOKEN when options contain undefined', async () => {
  await withServer(
    async (baseUrl) => {
      // Unauthenticated request must still be blocked even though apiAuthToken: undefined was passed
      const unauth = await fetch(`${baseUrl}/api/admin/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: 'Should Fail 401' }),
      });
      assert.equal(unauth.status, 401);

      // Wrong token of different length must also fail 401
      const wrongToken = await fetch(`${baseUrl}/api/admin/tasks`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer short',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title: 'Wrong Token' }),
      });
      assert.equal(wrongToken.status, 401);

      // Rotating spoofed CF-Connecting-IP, X-Forwarded-For, and X-Messenger-Client-IP must NOT bypass rate limit (2/min)
      for (let i = 1; i <= 2; i += 1) {
        const res = await fetch(`${baseUrl}/api/admin/tasks`, {
          method: 'POST',
          headers: {
            Authorization: 'Bearer env-secret-token-999',
            'Content-Type': 'application/json',
            'CF-Connecting-IP': `198.51.100.${i}`,
            'X-Forwarded-For': `203.0.113.${i}`,
            'X-Messenger-Client-IP': `192.0.2.${i}`,
          },
          body: JSON.stringify({ title: `Spoof Test ${i}` }),
        });
        assert.equal(res.status, 201);
      }

      const blocked = await fetch(`${baseUrl}/api/admin/tasks`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer env-secret-token-999',
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '198.51.100.99',
          'X-Forwarded-For': '203.0.113.99',
          'X-Messenger-Client-IP': '192.0.2.99',
        },
        body: JSON.stringify({ title: 'Spoof Test 3 Blocked' }),
      });
      assert.equal(blocked.status, 429);
      assert.equal(
        ((await blocked.json()) as { code: string }).code,
        'RATE_LIMITED'
      );
    },
    {
      apiAuthToken: undefined,
      rateLimitMaxMutatingPerMinute: 2,
      env: { API_AUTH_TOKEN: 'env-secret-token-999' },
    }
  );
});

test('Phase 02 (PROD-09, PROD-10): server.ts guards missing /assets with 404 + graceful shutdown and public/_headers includes security/page cache parity', () => {
  const serverSource = fs.readFileSync(
    path.resolve(process.cwd(), 'server.ts'),
    'utf-8'
  );
  assert.ok(serverSource.includes("res.status(404).type('text/plain').send('Asset not found')"));
  assert.ok(
    serverSource.indexOf("res.status(404).type('text/plain').send('Asset not found')") <
      serverSource.indexOf("app.get('*'")
  );
  assert.ok(serverSource.includes('httpServer.closeIdleConnections?.()'));
  assert.ok(serverSource.includes('viteServer?.close()'));
  assert.ok(serverSource.includes('forceExitTimer.unref()'));

  const headersFile = fs.readFileSync(
    path.resolve(process.cwd(), 'public/_headers'),
    'utf-8'
  );
  assert.ok(headersFile.includes('X-Frame-Options: SAMEORIGIN'));
  assert.ok(
    headersFile.includes('Permissions-Policy: camera=(), microphone=(), geolocation=()')
  );
  assert.ok(headersFile.includes('/src/pages/*'));
});

test('Phase 01 (AUDIT20-01, 04, 05, 07, 08, 14): auth brute-force 429, safe CORS default, missing Content-Type 415, linkedChatId check, Express headers, and tsx runtime dependency', async () => {
  // AUDIT20-04: tsx must live in runtime dependencies for npm ci --omit=dev && npm start
  const pkgJson = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), 'package.json'), 'utf-8')
  ) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
  assert.ok(pkgJson.dependencies?.tsx, 'tsx must be declared in dependencies');
  assert.equal(
    pkgJson.devDependencies?.tsx,
    undefined,
    'tsx must not remain in devDependencies'
  );

  await withServer(
    async (baseUrl) => {
      // AUDIT20-05 & AUDIT20-14: Permissions-Policy present and wildcard CORS omitted when API_AUTH_TOKEN is set without CORS_ALLOWED_ORIGIN
      const healthRes = await fetch(`${baseUrl}/api/health`);
      assert.equal(healthRes.status, 200);
      assert.equal(
        healthRes.headers.get('permissions-policy'),
        'camera=(), microphone=(), geolocation=()'
      );
      assert.equal(healthRes.headers.get('access-control-allow-origin'), null);

      // AUDIT20-14: Express 413 error middleware includes Cache-Control: no-store
      const tooLargeRes = await fetch(`${baseUrl}/api/admin/tasks`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer phase01-secret',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title: 'x'.repeat(110_000) }),
      });
      assert.equal(tooLargeRes.status, 413);
      assert.equal(tooLargeRes.headers.get('cache-control'), 'no-store');
      assert.equal(tooLargeRes.headers.get('access-control-allow-origin'), null);

      // AUDIT20-07: Non-empty JSON body with literally NO Content-Type header returns 415
      const missingCtStatus = await new Promise<{ status: number; code: string }>(
        (resolve, reject) => {
          const parsedUrl = new URL(`${baseUrl}/api/admin/tasks`);
          const req = http.request(
            {
              hostname: parsedUrl.hostname,
              port: parsedUrl.port,
              path: parsedUrl.pathname,
              method: 'POST',
              headers: {
                Authorization: 'Bearer phase01-secret',
              },
            },
            (res) => {
              let data = '';
              res.on('data', (chunk) => {
                data += String(chunk);
              });
              res.on('end', () => {
                const parsed = JSON.parse(data) as { code: string };
                resolve({ status: res.statusCode ?? 0, code: parsed.code });
              });
            }
          );
          req.on('error', reject);
          req.write(JSON.stringify({ title: 'No Content-Type Header' }));
          req.end();
        }
      );
      assert.equal(missingCtStatus.status, 415);
      assert.equal(missingCtStatus.code, 'UNSUPPORTED_MEDIA_TYPE');

      // AUDIT20-08: Non-existent linkedChatId is rejected with 400 INVALID_LINKED_CHAT_ID
      const badLinkedRes = await fetch(`${baseUrl}/api/admin/tasks`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer phase01-secret',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title: 'Orphan Linked Task', linkedChatId: 999999 }),
      });
      assert.equal(badLinkedRes.status, 400);
      assert.equal(
        ((await badLinkedRes.json()) as { code: string }).code,
        'INVALID_LINKED_CHAT_ID'
      );

      // AUDIT20-01: Repeated failed auth attempts trigger 429 RATE_LIMITED (brute-force protection)
      for (let i = 1; i <= 5; i += 1) {
        const failRes = await fetch(`${baseUrl}/api/admin/tasks`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer wrong-guess-${i}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ title: `Guess ${i}` }),
        });
        assert.equal(failRes.status, 401);
      }
      const throttledAuth = await fetch(`${baseUrl}/api/admin/tasks`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer wrong-guess-6',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title: 'Guess 6' }),
      });
      assert.equal(throttledAuth.status, 429);
      assert.equal(
        ((await throttledAuth.json()) as { code: string }).code,
        'RATE_LIMITED'
      );
    },
    {
      apiAuthToken: 'phase01-secret',
      requireAuthForReads: true,
      rateLimitMaxMutatingPerMinute: 5,
    }
  );
});

test('Phase 01 (ADMIN-01, ADMIN-02, ADMIN-05): /api/admin/schema, config reset, chat patch, message delete & admin read auth', async () => {
  await withServer(
    async (baseUrl) => {
      // 1) ADMIN-05: GET /api/admin/schema requires token even when requireAuthForReads is false
      const unauthSchema = await fetch(`${baseUrl}/api/admin/schema`);
      assert.equal(unauthSchema.status, 401);

      const authHeaders = {
        Authorization: 'Bearer admin-phase01-secret',
        'Content-Type': 'application/json',
      };
      const schemaRes = await fetch(`${baseUrl}/api/admin/schema`, {
        headers: { Authorization: 'Bearer admin-phase01-secret' },
      });
      assert.equal(schemaRes.status, 200);
      const schemaJson = (await schemaRes.json()) as {
        manifests: Record<string, unknown>;
        entryPageIds: string[];
        trgPageIds: string[];
        trgRouteIds: string[];
      };
      assert.ok(Array.isArray(schemaJson.entryPageIds));
      assert.ok(schemaJson.entryPageIds.includes('facebook-messenger'));
      assert.ok(Array.isArray(schemaJson.trgPageIds));
      assert.ok(typeof schemaJson.manifests === 'object' && schemaJson.manifests !== null);

      // 2) ADMIN-02: Update config then reset via POST /api/admin/config/reset
      const patchRes = await fetch(`${baseUrl}/api/admin/config`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({ site: { appName: 'Custom Admin Test' } }),
      });
      assert.equal(patchRes.status, 200);

      const resetRes = await fetch(`${baseUrl}/api/admin/config/reset`, {
        method: 'POST',
        headers: { Authorization: 'Bearer admin-phase01-secret' },
      });
      assert.equal(resetRes.status, 200);
      const resetJson = (await resetRes.json()) as {
        config: { site: { appName: string } };
      };
      assert.notEqual(resetJson.config.site.appName, 'Custom Admin Test');

      // 3) ADMIN-02: PATCH /api/admin/chats/:id & DELETE /api/admin/chats/:id/messages/:messageId
      const chatPatch = await fetch(`${baseUrl}/api/admin/chats/1`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({ name: 'Admin Updated Contact', isUnread: true, isMuted: true }),
      });
      assert.equal(chatPatch.status, 200);
      const chatPatchJson = (await chatPatch.json()) as {
        chat: { name: string; isUnread: boolean; isMuted: boolean };
      };
      assert.equal(chatPatchJson.chat.name, 'Admin Updated Contact');
      assert.equal(chatPatchJson.chat.isUnread, true);
      assert.equal(chatPatchJson.chat.isMuted, true);

      const createdMsg = await fetch(`${baseUrl}/api/admin/chats/1/messages`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ text: 'Temp admin delete target' }),
      });
      assert.equal(createdMsg.status, 201);
      const createdMsgJson = (await createdMsg.json()) as { item: { id: number } };

      const delMsg = await fetch(
        `${baseUrl}/api/admin/chats/1/messages/${createdMsgJson.item.id}`,
        {
          method: 'DELETE',
          headers: { Authorization: 'Bearer admin-phase01-secret' },
        }
      );
      assert.equal(delMsg.status, 200);
      const delMsgJson = (await delMsg.json()) as {
        deletedId: number;
        items: Array<{ id: number }>;
      };
      assert.equal(delMsgJson.deletedId, createdMsgJson.item.id);
      assert.ok(!delMsgJson.items.some((m) => m.id === createdMsgJson.item.id));
    },
    {
      apiAuthToken: 'admin-phase01-secret',
      requireAuthForReads: false,
    }
  );
});

test('Phase 01 (PUBLIC-READONLY-ADMIN-V2): public writes return 403 ADMIN_ONLY, GET /api/config returns ETag/304, and /api/admin/config/history + rollback work', async () => {
  await withServer(async (baseUrl) => {
    // 1) Public write routes return 403 ADMIN_ONLY
    const pubConfigPatch = await fetch(`${baseUrl}/api/config`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ site: { appName: 'Hack' } }),
    });
    assert.equal(pubConfigPatch.status, 403);
    assert.equal(((await pubConfigPatch.json()) as { code: string }).code, 'ADMIN_ONLY');

    const pubTasksGet = await fetch(`${baseUrl}/api/workspace/tasks`);
    assert.equal(pubTasksGet.status, 403);
    assert.equal(((await pubTasksGet.json()) as { code: string }).code, 'ADMIN_ONLY');

    const pubTasksPost = await fetch(`${baseUrl}/api/workspace/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Public Task' }),
    });
    assert.equal(pubTasksPost.status, 403);

    const pubMsgPost = await fetch(`${baseUrl}/api/chats/1/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Public Message' }),
    });
    assert.equal(pubMsgPost.status, 403);

    const pubMutePatch = await fetch(`${baseUrl}/api/chats/1/mute`, { method: 'PATCH' });
    assert.equal(pubMutePatch.status, 403);

    const pubReadPatch = await fetch(`${baseUrl}/api/chats/1/read`, { method: 'PATCH' });
    assert.equal(pubReadPatch.status, 403);

    const pubProfilesPost = await fetch(`${baseUrl}/api/chats/profiles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'builtin', scope: 'direct' }),
    });
    assert.equal(pubProfilesPost.status, 403);

    // 2) Public GET /api/config returns ETag + Cache-Control and honors If-None-Match -> 304
    const cfgRes1 = await fetch(`${baseUrl}/api/config`);
    assert.equal(cfgRes1.status, 200);
    const etag = cfgRes1.headers.get('etag');
    assert.ok(etag && etag.startsWith('"cfg-'));
    assert.equal(
      cfgRes1.headers.get('cache-control'),
      'public, max-age=0, must-revalidate'
    );
    assert.equal(cfgRes1.headers.get('vary'), 'Origin');

    const cfgRes304 = await fetch(`${baseUrl}/api/config`, {
      headers: { 'If-None-Match': etag },
    });
    assert.equal(cfgRes304.status, 304);
    assert.equal(
      cfgRes304.headers.get('cache-control'),
      'public, max-age=0, must-revalidate'
    );

    // 3) Admin config patch records history & rollback restores previous snapshot
    const initialBody = (await cfgRes1.json()) as { config: { site: { appName: string } } };
    const originalName = initialBody.config.site.appName;

    const adminPatch = await fetch(`${baseUrl}/api/admin/config`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ site: { appName: 'Updated V2 Name' } }),
    });
    assert.equal(adminPatch.status, 200);

    const histRes = await fetch(`${baseUrl}/api/admin/config/history`);
    assert.equal(histRes.status, 200);
    const histJson = (await histRes.json()) as {
      history: Array<{ id: string; savedAt: string; config: { site: { appName: string } } }>;
    };
    assert.equal(histJson.history.length, 1);
    assert.equal(histJson.history[0]?.config.site.appName, originalName);

    const rollbackRes = await fetch(`${baseUrl}/api/admin/config/rollback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: histJson.history[0]?.id }),
    });
    assert.equal(rollbackRes.status, 200);
    const rollbackJson = (await rollbackRes.json()) as {
      config: { site: { appName: string } };
      restoredFromId: string;
    };
    assert.equal(rollbackJson.config.site.appName, originalName);
    assert.equal(rollbackJson.restoredFromId, histJson.history[0]?.id);
  });
});

test('Phase 02 (AUDIT25-03, 04, 08, 09, 16): fail-closed production admin auth, private auth config cache, call-aware delete, strict patch/rollback validation, and multi-origin CORS', async () => {
  // 1) AUDIT25-03: In NODE_ENV=production without API_AUTH_TOKEN, /api/admin/* returns 503 ADMIN_AUTH_NOT_CONFIGURED
  await withServer(
    async (baseUrl) => {
      const pubConfig = await fetch(`${baseUrl}/api/config`);
      assert.equal(pubConfig.status, 200);

      const adminHealth = await fetch(`${baseUrl}/api/admin/health`);
      assert.equal(adminHealth.status, 503);
      assert.equal(
        ((await adminHealth.json()) as { code: string }).code,
        'ADMIN_AUTH_NOT_CONFIGURED'
      );

      const adminConfigPatch = await fetch(`${baseUrl}/api/admin/config`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ site: { appName: 'Should Fail Closed' } }),
      });
      assert.equal(adminConfigPatch.status, 503);
      assert.equal(
        ((await adminConfigPatch.json()) as { code: string }).code,
        'ADMIN_AUTH_NOT_CONFIGURED'
      );
    },
    {
      env: { NODE_ENV: 'production' },
    }
  );

  // Explicit ALLOW_UNAUTHENTICATED_ADMIN=true opts out cleanly
  await withServer(
    async (baseUrl) => {
      const adminHealth = await fetch(`${baseUrl}/api/admin/health`);
      assert.equal(adminHealth.status, 200);
    },
    {
      env: { NODE_ENV: 'production', ALLOW_UNAUTHENTICATED_ADMIN: 'true' },
    }
  );

  // 2) AUDIT25-04: Auth-protected GET /api/config sends private, no-store & Vary on 200 and 304
  await withServer(
    async (baseUrl) => {
      const authRes = await fetch(`${baseUrl}/api/config`, {
        headers: { Authorization: 'Bearer cache-secret' },
      });
      assert.equal(authRes.status, 200);
      assert.equal(authRes.headers.get('cache-control'), 'private, no-store');
      assert.equal(
        authRes.headers.get('vary'),
        'Origin, Authorization, X-Api-Key'
      );
      const etag = authRes.headers.get('etag');
      assert.ok(etag);

      const auth304 = await fetch(`${baseUrl}/api/config`, {
        headers: {
          Authorization: 'Bearer cache-secret',
          'If-None-Match': etag,
        },
      });
      assert.equal(auth304.status, 304);
      assert.equal(auth304.headers.get('cache-control'), 'private, no-store');
      assert.equal(
        auth304.headers.get('vary'),
        'Origin, Authorization, X-Api-Key'
      );
    },
    {
      apiAuthToken: 'cache-secret',
      requireAuthForReads: true,
    }
  );

  // 3) AUDIT25-08, AUDIT25-09 & AUDIT25-16: Call-aware message delete, strict chat patch/rollback, multi-origin CORS
  await withServer(
    async (baseUrl) => {
      // Multi-origin CORS allowlist matching
      const allowedOrigin1 = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: 'https://admin.example.com' },
      });
      assert.equal(
        allowedOrigin1.headers.get('access-control-allow-origin'),
        'https://admin.example.com'
      );
      assert.equal(allowedOrigin1.headers.get('vary'), 'Origin');

      const allowedOrigin2 = await fetch(`${baseUrl}/api/config`, {
        method: 'OPTIONS',
        headers: { Origin: 'http://localhost:3001' },
      });
      assert.equal(allowedOrigin2.status, 204);
      assert.equal(
        allowedOrigin2.headers.get('access-control-allow-origin'),
        'http://localhost:3001'
      );
      assert.equal(allowedOrigin2.headers.get('vary'), 'Origin');

      const disallowedOrigin = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: 'https://evil.example.com' },
      });
      assert.equal(
        disallowedOrigin.headers.get('access-control-allow-origin'),
        null
      );
      assert.equal(disallowedOrigin.headers.get('vary'), 'Origin');

      // AUDIT25-09: Unknown key rejected on PATCH /api/admin/chats/:id
      const badChatPatch = await fetch(`${baseUrl}/api/admin/chats/1`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Valid', unknownField: true }),
      });
      assert.equal(badChatPatch.status, 400);
      assert.equal(
        ((await badChatPatch.json()) as { code: string }).code,
        'INVALID_CHAT_PATCH'
      );

      // AUDIT25-09: Non-object JSON rejected on POST /api/admin/config/rollback
      const badRollback = await fetch(`${baseUrl}/api/admin/config/rollback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(['cfg-1']),
      });
      assert.equal(badRollback.status, 400);
      assert.equal(
        ((await badRollback.json()) as { code: string }).code,
        'INVALID_ROLLBACK_ID'
      );

      // AUDIT25-08: Call-aware message delete on chat 2 (initially has call item id=1)
      const postTextRes = await fetch(`${baseUrl}/api/admin/chats/2/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: 'Follow-up after missed call' }),
      });
      assert.equal(postTextRes.status, 201);
      const posted = (await postTextRes.json()) as {
        item: { id: number };
        chat: { name: string; lastMsg: string; isMissedCall: boolean };
      };
      assert.equal(posted.chat.lastMsg, 'Follow-up after missed call');
      assert.equal(posted.chat.isMissedCall, false);

      // Delete the text message -> latest remaining item is kind='call'
      const delTextRes = await fetch(
        `${baseUrl}/api/admin/chats/2/messages/${posted.item.id}`,
        { method: 'DELETE' }
      );
      assert.equal(delTextRes.status, 200);
      const afterTextDel = (await delTextRes.json()) as {
        chat: { name: string; lastMsg: string; isMissedCall: boolean };
        items: Array<{ id: number; kind: string }>;
      };
      assert.equal(
        afterTextDel.chat.lastMsg,
        `You missed a call from ${afterTextDel.chat.name}.`
      );
      assert.equal(afterTextDel.chat.isMissedCall, true);

      // Delete the remaining call item -> thread empty -> 'No messages' & isMissedCall=false
      const remainingCallId = afterTextDel.items[0]?.id;
      assert.ok(remainingCallId);
      const delCallRes = await fetch(
        `${baseUrl}/api/admin/chats/2/messages/${remainingCallId}`,
        { method: 'DELETE' }
      );
      assert.equal(delCallRes.status, 200);
      const afterCallDel = (await delCallRes.json()) as {
        chat: { lastMsg: string; isMissedCall: boolean };
      };
      assert.equal(afterCallDel.chat.lastMsg, 'No messages');
      assert.equal(afterCallDel.chat.isMissedCall, false);
    },
    {
      corsOrigin: 'https://admin.example.com, http://localhost:3001/',
    }
  );
});

test('Phase 03 (AUDIT25-06): ADMIN_FRAME_ANCESTORS emits CSP frame-ancestors without X-Frame-Options SAMEORIGIN', async () => {
  await withServer(
    async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/health`);
      assert.equal(res.status, 200);
      assert.equal(res.headers.get('x-frame-options'), null);
      assert.equal(
        res.headers.get('content-security-policy'),
        "frame-ancestors 'self' https://admin.example.com http://localhost:3001"
      );
    },
    {
      adminFrameAncestors:
        'https://admin.example.com, http://localhost:3001/path, javascript:alert(1)',
    }
  );
});

test('Phase 01 (AUDIT26-04): Express strips wildcard CORS_ALLOWED_ORIGIN=* whenever API_AUTH_TOKEN is configured', async () => {
  // 1) Pure wildcard '*' with API_AUTH_TOKEN -> falls back to same-origin (no ACAO header)
  await withServer(
    async (baseUrl) => {
      const optRes = await fetch(`${baseUrl}/api/admin/config`, {
        method: 'OPTIONS',
        headers: { Origin: 'https://evil.example.com' },
      });
      assert.equal(optRes.status, 204);
      assert.equal(optRes.headers.get('access-control-allow-origin'), null);

      const healthRes = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: 'https://evil.example.com' },
      });
      assert.equal(healthRes.status, 200);
      assert.equal(healthRes.headers.get('access-control-allow-origin'), null);
    },
    {
      apiAuthToken: 'cors-lock-secret',
      corsOrigin: '*',
    }
  );

  // 2) Mixed '*, https://admin.example.com' with API_AUTH_TOKEN -> strips '*' and honors explicit origin only
  await withServer(
    async (baseUrl) => {
      const allowedRes = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: 'https://admin.example.com' },
      });
      assert.equal(
        allowedRes.headers.get('access-control-allow-origin'),
        'https://admin.example.com'
      );

      const blockedRes = await fetch(`${baseUrl}/api/health`, {
        headers: { Origin: 'https://evil.example.com' },
      });
      assert.equal(blockedRes.headers.get('access-control-allow-origin'), null);
    },
    {
      apiAuthToken: 'cors-lock-secret',
      corsOrigin: '*, https://admin.example.com',
    }
  );
});

test('Phase 02 (AUDIT26-11 & AUDIT26-12): message delete recalculates chat.time and Admin POST routes reject non-object JSON & unknown keys', async () => {
  await withServer(async (baseUrl) => {
    // 1) AUDIT26-11: Post text -> time='Just now', delete text -> time reverts to previous item's time, delete last item -> time=''
    const beforeItemsRes = await fetch(`${baseUrl}/api/admin/chats/2/messages`);
    const beforeItems = (
      (await beforeItemsRes.json()) as {
        items: Array<{ id: number; kind: string; time: string }>;
      }
    ).items;
    assert.equal(beforeItems.length, 1);
    const originalCallItem = beforeItems[0];
    assert.ok(originalCallItem.time.length > 0);

    const postMsg = await fetch(`${baseUrl}/api/admin/chats/2/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Latest text message' }),
    });
    assert.equal(postMsg.status, 201);
    const posted = (await postMsg.json()) as {
      item: { id: number };
      chat: { time: string; lastMsg: string };
    };
    assert.equal(posted.chat.time, 'Just now');

    const delNewest = await fetch(
      `${baseUrl}/api/admin/chats/2/messages/${posted.item.id}`,
      { method: 'DELETE' }
    );
    assert.equal(delNewest.status, 200);
    const afterDelNewest = (await delNewest.json()) as {
      chat: { time: string; isMissedCall: boolean };
    };
    assert.equal(afterDelNewest.chat.time, originalCallItem.time);
    assert.equal(afterDelNewest.chat.isMissedCall, true);

    const delLast = await fetch(
      `${baseUrl}/api/admin/chats/2/messages/${originalCallItem.id}`,
      { method: 'DELETE' }
    );
    assert.equal(delLast.status, 200);
    const afterDelLast = (await delLast.json()) as {
      chat: { time: string; lastMsg: string };
    };
    assert.equal(afterDelLast.chat.lastMsg, 'No messages');
    assert.equal(afterDelLast.chat.time, '');

    // 2) AUDIT26-12: Reject non-object JSON (400 INVALID_JSON) & unknown keys (400 INVALID_PAYLOAD) on 3 Admin POST routes
    for (const route of [
      '/api/admin/chats/profiles',
      '/api/admin/chats/1/messages',
      '/api/admin/tasks',
    ]) {
      const arrRes = await fetch(`${baseUrl}${route}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(['not', 'an', 'object']),
      });
      assert.equal(arrRes.status, 400, `${route} must reject array payload`);
      assert.equal(
        ((await arrRes.json()) as { code: string }).code,
        'INVALID_JSON'
      );
    }

    const unknownProfileRes = await fetch(`${baseUrl}/api/admin/chats/profiles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'default', scope: 'direct', unexpected: true }),
    });
    assert.equal(unknownProfileRes.status, 400);
    assert.equal(
      ((await unknownProfileRes.json()) as { code: string }).code,
      'INVALID_PAYLOAD'
    );

    const unknownMsgRes = await fetch(`${baseUrl}/api/admin/chats/1/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Hello', extraField: 'nope' }),
    });
    assert.equal(unknownMsgRes.status, 400);
    assert.equal(
      ((await unknownMsgRes.json()) as { code: string }).code,
      'INVALID_PAYLOAD'
    );

    const unknownTaskRes = await fetch(`${baseUrl}/api/admin/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Valid Task', unknownProp: 123 }),
    });
    assert.equal(unknownTaskRes.status, 400);
    assert.equal(
      ((await unknownTaskRes.json()) as { code: string }).code,
      'INVALID_PAYLOAD'
    );
  });
});

test('Phase 01 (BUG-01, BUG-04): deleted triggerTargetMap keys stay deleted across saves/restarts and profiles defaults apply via config PATCH and initialAppConfig', async () => {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'messenger-phase01-'));
  const sqliteFile = path.join(tempRoot, 'phase01.sqlite');

  try {
    await withServer(
      async (baseUrl) => {
        // BUG-01: Delete existing trigger key by saving map without 'privacy-support'
        const patchMapRes = await fetch(`${baseUrl}/api/admin/config`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            routing: {
              triggerTargetMap: {
                'account-help': 'support-account',
                manual: 'windows-light',
              },
            },
          }),
        });
        assert.equal(patchMapRes.status, 200);
        const patchMapJson = (await patchMapRes.json()) as {
          config: { routing: { triggerTargetMap: Record<string, string> } };
        };
        assert.deepEqual(patchMapJson.config.routing.triggerTargetMap, {
          'account-help': 'support-account',
          manual: 'windows-light',
        });

        // BUG-04: Saving profiles.defaultMode='builtin' and defaultScope='all' transforms chats immediately
        const patchProfilesRes = await fetch(`${baseUrl}/api/admin/config`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            profiles: {
              defaultMode: 'builtin',
              defaultScope: 'all',
              randomizeOnReload: false,
            },
          }),
        });
        assert.equal(patchProfilesRes.status, 200);
        const chatsAfterPatch = await fetch(`${baseUrl}/api/chats`);
        const chatsJson = (await chatsAfterPatch.json()) as {
          chats: Array<{ id: number; name: string }>;
          profileConfig: { mode: string; scope: string; sourceUsed: string };
        };
        assert.equal(chatsJson.profileConfig.mode, 'builtin');
        assert.equal(chatsJson.profileConfig.scope, 'all');
        assert.equal(chatsJson.profileConfig.sourceUsed, 'builtin-local');
        assert.notEqual(
          chatsJson.chats.find((c) => c.id === 4)?.name,
          'Ahmed Mahmoud HAmmad'
        );
      },
      { dbDriver: 'sqlite', sqlitePath: sqliteFile }
    );

    // Reload from SQLite: deleted triggerTargetMap key MUST remain absent
    await withServer(
      async (baseUrl) => {
        const cfgRes = await fetch(`${baseUrl}/api/config`);
        assert.equal(cfgRes.status, 200);
        const cfgJson = (await cfgRes.json()) as {
          config: { routing: { triggerTargetMap: Record<string, string> } };
        };
        assert.deepEqual(cfgJson.config.routing.triggerTargetMap, {
          'account-help': 'support-account',
          manual: 'windows-light',
        });
        assert.equal('privacy-support' in cfgJson.config.routing.triggerTargetMap, false);
      },
      { dbDriver: 'sqlite', sqlitePath: sqliteFile }
    );

    // BUG-04: initialAppConfig.profiles applies auto mode on initial read without external network calls
    await withServer(
      async (baseUrl) => {
        const chatsRes = await fetch(`${baseUrl}/api/chats`);
        assert.equal(chatsRes.status, 200);
        const chatsJson = (await chatsRes.json()) as {
          chats: Array<{ id: number; name: string }>;
          profileConfig: { mode: string; scope: string; sourceUsed: string };
        };
        assert.equal(chatsJson.profileConfig.mode, 'auto');
        assert.equal(chatsJson.profileConfig.scope, 'direct');
        assert.equal(chatsJson.profileConfig.sourceUsed, 'randomuser-api');
        assert.equal(chatsJson.chats.find((c) => c.id === 1)?.name, 'Aria Bennett');
      },
      {
        initialAppConfig: {
          profiles: {
            defaultMode: 'auto',
            defaultScope: 'direct',
            randomizeOnReload: false,
          },
        },
        fetchRandomUsers: async () => ({
          results: [
            {
              name: { first: 'Aria', last: 'Bennett' },
              picture: { medium: 'https://randomuser.me/api/portraits/med/women/12.jpg' },
            },
          ],
        }),
      }
    );
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test('Phase 03 (BUG-05, BUG-10, BUG-13): streaming 100KB body abort, chat ETag/304 conditional reads, and opt-in ENABLE_ADMIN_STATIC serving', async () => {
  const { createApiEngine } = await import('./src/core/apiEngine');
  const { mountProductionStaticAssets } = await import('./server');
  const express = (await import('express')).default;

  // 1) BUG-05: Streaming chunked payload > 100KB without Content-Length aborts early without draining remaining chunks
  const engine = createApiEngine({
    runtimeLabel: 'express-node',
    storageLabel: 'memory',
  });
  let chunksRead = 0;
  let streamCancelled = false;
  const oversizedStream = new ReadableStream<Uint8Array>({
    pull(controller) {
      chunksRead += 1;
      if (chunksRead > 50) {
        controller.close();
        return;
      }
      controller.enqueue(new Uint8Array(40 * 1024).fill(97));
    },
    cancel() {
      streamCancelled = true;
    },
  });
  const streamReq = new Request('http://localhost/api/admin/tasks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: oversizedStream,
    duplex: 'half',
  } as RequestInit);
  const streamRes = await engine.handleRequest(streamReq);
  assert.equal(streamRes.status, 413);
  assert.equal(
    ((await streamRes.json()) as { code: string }).code,
    'PAYLOAD_TOO_LARGE'
  );
  assert.equal(streamCancelled, true);
  assert.ok(
    chunksRead >= 3 && chunksRead <= 4,
    `Reader must abort early after exceeding 100KB (read ${chunksRead} of 50 chunks)`
  );

  // 2) BUG-13: Express /api/chats, /api/chats/:id/messages, and /api/admin/chats/:id/messages emit ETag & honor If-None-Match -> 304
  await withServer(async (baseUrl) => {
    const chatsRes = await fetch(`${baseUrl}/api/chats`);
    assert.equal(chatsRes.status, 200);
    const chatsEtag = chatsRes.headers.get('etag');
    assert.ok(chatsEtag && chatsEtag.startsWith('"chats-'));
    assert.equal(
      chatsRes.headers.get('cache-control'),
      'public, max-age=0, must-revalidate'
    );

    const chats304 = await fetch(`${baseUrl}/api/chats`, {
      headers: { 'If-None-Match': chatsEtag },
    });
    assert.equal(chats304.status, 304);

    const msgsRes = await fetch(`${baseUrl}/api/chats/4/messages`);
    assert.equal(msgsRes.status, 200);
    const msgsEtag = msgsRes.headers.get('etag');
    assert.ok(msgsEtag && msgsEtag.startsWith('"msgs-4-'));

    const msgs304 = await fetch(`${baseUrl}/api/chats/4/messages`, {
      headers: { 'If-None-Match': msgsEtag },
    });
    assert.equal(msgs304.status, 304);

    const adminMsgsRes = await fetch(`${baseUrl}/api/admin/chats/4/messages`);
    assert.equal(adminMsgsRes.status, 200);
    assert.equal(adminMsgsRes.headers.get('cache-control'), 'private, no-store');
    const adminEtag = adminMsgsRes.headers.get('etag');
    assert.ok(adminEtag && adminEtag.startsWith('"admin-msgs-4-'));

    const adminMsgs304 = await fetch(`${baseUrl}/api/admin/chats/4/messages`, {
      headers: { 'If-None-Match': adminEtag },
    });
    assert.equal(adminMsgs304.status, 304);
  });

  // 3) BUG-10: mountProductionStaticAssets serves /admin/ only when ENABLE_ADMIN_STATIC=true
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'messenger-admin-static-'));
  try {
    fs.mkdirSync(path.join(tempRoot, 'dist', 'assets'), { recursive: true });
    fs.mkdirSync(path.join(tempRoot, 'admin', 'dist', 'assets'), { recursive: true });
    fs.writeFileSync(path.join(tempRoot, 'dist', 'index.html'), '<h1>Public App</h1>');
    fs.writeFileSync(
      path.join(tempRoot, 'admin', 'dist', 'index.html'),
      '<h1>Admin V2 App</h1>'
    );

    const withTemporaryServer = async (
      enableAdminStatic: boolean,
      run: (url: string) => Promise<void>
    ) => {
      const staticApp = express();
      mountProductionStaticAssets(staticApp, {
        rootDir: tempRoot,
        env: enableAdminStatic ? { ENABLE_ADMIN_STATIC: 'true' } : {},
      });
      const srv = http.createServer(staticApp);
      await new Promise<void>((resolve) => srv.listen(0, '127.0.0.1', resolve));
      const { port } = srv.address() as AddressInfo;
      try {
        await run(`http://127.0.0.1:${port}`);
      } finally {
        await new Promise<void>((resolve, reject) =>
          srv.close((err) => (err ? reject(err) : resolve()))
        );
      }
    };

    await withTemporaryServer(false, async (url) => {
      const res = await fetch(`${url}/admin/`);
      assert.equal(res.status, 404);
      assert.equal(await res.text(), 'Admin UI is disabled');
    });

    await withTemporaryServer(true, async (url) => {
      const bareRedirect = await fetch(`${url}/admin?section=config`, {
        redirect: 'manual',
      });
      assert.equal(bareRedirect.status, 302);
      assert.equal(
        bareRedirect.headers.get('location'),
        '/admin/?section=config'
      );

      const adminIndex = await fetch(`${url}/admin/`);
      assert.equal(adminIndex.status, 200);
      assert.equal(adminIndex.headers.get('cache-control'), 'no-store');
      assert.equal(await adminIndex.text(), '<h1>Admin V2 App</h1>');

      const missingAsset = await fetch(`${url}/admin/assets/missing.js`);
      assert.equal(missingAsset.status, 404);
    });
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});

test('MANAGE-AND-PLATFORM-HARDENING Phase 05 (INFRA-03): configured non-default profiles apply on cold start without initialAppConfig while preserving persisted profileConfig', async () => {
  const { createApiEngine } = await import('./src/core/apiEngine');
  const { GLOBAL_APP_CONFIG, resolveGlobalAppConfig } = await import('./src/App.Config');
  const { CHAT_LIST } = await import('./src/data/mockChats');

  // 1) Seeded persistence with profiles.defaultMode='builtin', defaultScope='all', randomizeOnReload=false
  //    and NO persisted profileConfig (simulating server cold start after config save without initialAppConfig).
  const noProfileSnapshot = {
    appConfig: resolveGlobalAppConfig(
      {
        profiles: {
          defaultMode: 'builtin',
          defaultScope: 'all',
          randomizeOnReload: false,
        },
      },
      GLOBAL_APP_CONFIG
    ),
    configHistory: [],
    chats: [],
    messagesByChatId: {},
    tasks: [],
  };

  const coldEngine = createApiEngine({
    runtimeLabel: 'express-node',
    storageLabel: 'sqlite',
    persistence: {
      load: async () => noProfileSnapshot as never,
      save: async () => {},
    },
  });

  const coldRes = await coldEngine.handleRequest(
    new Request('http://localhost/api/chats')
  );
  assert.equal(coldRes.status, 200);
  const coldJson = (await coldRes.json()) as {
    chats: Array<{ id: number; name: string }>;
    profileConfig: { mode: string; scope: string; sourceUsed: string };
  };
  assert.equal(coldJson.profileConfig.mode, 'builtin');
  assert.equal(coldJson.profileConfig.scope, 'all');
  assert.equal(coldJson.profileConfig.sourceUsed, 'builtin-local');
  assert.notEqual(
    coldJson.chats.find((c) => c.id === 4)?.name,
    'Ahmed Mahmoud HAmmad'
  );
  assert.notEqual(
    coldJson.chats.find((c) => c.id === 5)?.name,
    'عيلة 7 نجوم 🥰🥰😂'
  );

  // 2) Seeded persistence that ALREADY has persisted profileConfig='default' must NOT be overwritten on cold start
  const persistedDefaultSnapshot = {
    appConfig: noProfileSnapshot.appConfig,
    configHistory: [],
    chats: CHAT_LIST.map((c) => ({ ...c })),
    messagesByChatId: {},
    tasks: [],
    profileConfig: {
      mode: 'default' as const,
      scope: 'direct' as const,
      sourceUsed: 'baseline-default' as const,
      seed: 0,
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  };

  const warmEngine = createApiEngine({
    runtimeLabel: 'express-node',
    storageLabel: 'sqlite',
    persistence: {
      load: async () => persistedDefaultSnapshot,
      save: async () => {},
    },
  });

  const warmRes = await warmEngine.handleRequest(
    new Request('http://localhost/api/chats')
  );
  assert.equal(warmRes.status, 200);
  const warmJson = (await warmRes.json()) as {
    chats: Array<{ id: number; name: string }>;
    profileConfig: { mode: string; sourceUsed: string };
  };
  assert.equal(warmJson.profileConfig.mode, 'default');
  assert.equal(warmJson.profileConfig.sourceUsed, 'baseline-default');
  assert.equal(
    warmJson.chats.find((c) => c.id === 4)?.name,
    'Ahmed Mahmoud HAmmad'
  );
});

test('ADMIN-PANEL-HARDENING Phase 01 (ADMIN-BE-01..05): GET /api/admin/config, reset/rollback profile sync, no-op PATCH history dedupe, seed/rename guards, and lock-free randomuser prefetch', async () => {
  const { createApiEngine } = await import('./src/core/apiEngine');

  // 1) ADMIN-BE-01, ADMIN-BE-02, ADMIN-BE-03, ADMIN-BE-04 on authenticated persistence
  let persistSaveCount = 0;
  let storedSnapshot: Record<string, unknown> | null = null;
  const engine = createApiEngine({
    runtimeLabel: 'express-node',
    storageLabel: 'custom',
    apiAuthToken: 'phase01-secret',
    requireAdminAuth: true,
    fetchRandomUsers: async () => ({
      results: [
        {
          name: { first: 'Clara', last: 'Reed' },
          picture: { medium: 'https://randomuser.me/api/portraits/med/women/31.jpg' },
        },
      ],
    }),
    persistence: {
      load: async () => (storedSnapshot ? (storedSnapshot as never) : null),
      save: async (snapshot) => {
        persistSaveCount += 1;
        storedSnapshot = snapshot as unknown as Record<string, unknown>;
      },
    },
  });

  const unauthCfg = await engine.handleRequest(
    new Request('http://localhost/api/admin/config')
  );
  assert.equal(unauthCfg.status, 401);

  const authHeaders = {
    Authorization: 'Bearer phase01-secret',
    'Content-Type': 'application/json',
  };

  // ADMIN-BE-01: GET /api/admin/config returns private no-store payload + ETag/304
  const adminCfgRes = await engine.handleRequest(
    new Request('http://localhost/api/admin/config', { headers: authHeaders })
  );
  assert.equal(adminCfgRes.status, 200);
  assert.equal(adminCfgRes.headers.get('cache-control'), 'private, no-store');
  assert.equal(
    adminCfgRes.headers.get('vary'),
    'Origin, Authorization, X-Api-Key'
  );
  const etag = adminCfgRes.headers.get('etag');
  assert.ok(etag && etag.startsWith('"admin-cfg-'));
  const adminCfgJson = (await adminCfgRes.json()) as {
    config: { site: { appName: string }; profiles: { defaultMode: string } };
    chats: Array<{ id: number; name: string }>;
    threadsByChatId: Record<string, unknown[]>;
    profileConfig: { mode: string };
  };
  assert.equal(adminCfgJson.chats.length, 9);
  assert.ok(adminCfgJson.threadsByChatId['4']?.length);
  assert.equal(adminCfgJson.profileConfig.mode, 'auto');
  assert.equal(adminCfgJson.chats.find((c) => c.id === 1)?.name, 'Clara Reed');

  const adminCfg304 = await engine.handleRequest(
    new Request('http://localhost/api/admin/config', {
      headers: { ...authHeaders, 'If-None-Match': etag },
    })
  );
  assert.equal(adminCfg304.status, 304);

  // ADMIN-BE-03: No-op PATCH does NOT append history or write persistence
  const savesBeforeNoop = persistSaveCount;
  const noopRes = await engine.handleRequest(
    new Request('http://localhost/api/admin/config', {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({}),
    })
  );
  assert.equal(noopRes.status, 200);
  const noopJson = (await noopRes.json()) as { unchanged?: boolean };
  assert.equal(noopJson.unchanged, true);
  assert.equal(persistSaveCount, savesBeforeNoop);

  const histEmpty = await engine.handleRequest(
    new Request('http://localhost/api/admin/config/history', {
      headers: authHeaders,
    })
  );
  assert.equal(
    ((await histEmpty.json()) as { history: unknown[] }).history.length,
    0
  );

  // ADMIN-BE-02: PATCH profiles -> default, then RESET restores auto ('Clara Reed'), then ROLLBACK restores default ('Ahmed Mahmoud HAmmad')
  const defaultPatchRes = await engine.handleRequest(
    new Request('http://localhost/api/admin/config', {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({
        profiles: {
          defaultMode: 'default',
          defaultScope: 'all',
          randomizeOnReload: false,
        },
      }),
    })
  );
  assert.equal(defaultPatchRes.status, 200);
  const defaultJson = (await defaultPatchRes.json()) as {
    chats: Array<{ id: number; name: string }>;
    profileConfig: { mode: string };
  };
  assert.equal(defaultJson.profileConfig.mode, 'default');
  assert.equal(
    defaultJson.chats.find((c) => c.id === 4)?.name,
    'Ahmed Mahmoud HAmmad'
  );

  // Repeat identical PATCH -> unchanged: true, zero extra history entry
  const histBeforeRepeat = (await (
    await engine.handleRequest(
      new Request('http://localhost/api/admin/config/history', {
        headers: authHeaders,
      })
    )
  ).json()) as { history: Array<{ id: string }> };
  const repeatPatchRes = await engine.handleRequest(
    new Request('http://localhost/api/admin/config', {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({
        profiles: {
          defaultMode: 'default',
          defaultScope: 'all',
          randomizeOnReload: false,
        },
      }),
    })
  );
  assert.equal(((await repeatPatchRes.json()) as { unchanged?: boolean }).unchanged, true);
  const histAfterRepeat = (await (
    await engine.handleRequest(
      new Request('http://localhost/api/admin/config/history', {
        headers: authHeaders,
      })
    )
  ).json()) as { history: Array<{ id: string }> };
  assert.equal(histAfterRepeat.history.length, histBeforeRepeat.history.length);

  // RESET restores GLOBAL_APP_CONFIG profiles ('auto') & transforms chats
  const resetRes = await engine.handleRequest(
    new Request('http://localhost/api/admin/config/reset', {
      method: 'POST',
      headers: authHeaders,
    })
  );
  assert.equal(resetRes.status, 200);
  const resetJson = (await resetRes.json()) as {
    config: { profiles: { defaultMode: string } };
    chats: Array<{ id: number; name: string }>;
    profileConfig: { mode: string };
  };
  assert.equal(resetJson.config.profiles.defaultMode, 'auto');
  assert.equal(resetJson.profileConfig.mode, 'auto');
  assert.equal(resetJson.chats.find((c) => c.id === 1)?.name, 'Clara Reed');

  // ROLLBACK back to the snapshot captured just before RESET (which had defaultMode='default')
  const histForRollback = (await (
    await engine.handleRequest(
      new Request('http://localhost/api/admin/config/history', {
        headers: authHeaders,
      })
    )
  ).json()) as { history: Array<{ id: string }> };
  const rollbackRes = await engine.handleRequest(
    new Request('http://localhost/api/admin/config/rollback', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ id: histForRollback.history[0]?.id }),
    })
  );
  assert.equal(rollbackRes.status, 200);
  const rollbackJson = (await rollbackRes.json()) as {
    config: { profiles: { defaultMode: string } };
    chats: Array<{ id: number; name: string }>;
    profileConfig: { mode: string };
  };
  assert.equal(rollbackJson.config.profiles.defaultMode, 'default');
  assert.equal(rollbackJson.profileConfig.mode, 'default');
  assert.equal(
    rollbackJson.chats.find((c) => c.id === 4)?.name,
    'Ahmed Mahmoud HAmmad'
  );

  // ADMIN-BE-04: Reject non-integer seed & sync missed-call lastMsg on chat rename
  const badSeedRes = await engine.handleRequest(
    new Request('http://localhost/api/admin/chats/profiles', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ mode: 'builtin', scope: 'direct', seed: 'abc' }),
    })
  );
  assert.equal(badSeedRes.status, 400);
  assert.equal(((await badSeedRes.json()) as { code: string }).code, 'INVALID_SEED');

  const floatSeedRes = await engine.handleRequest(
    new Request('http://localhost/api/admin/chats/profiles', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ mode: 'builtin', scope: 'direct', seed: 12.5 }),
    })
  );
  assert.equal(floatSeedRes.status, 400);

  // Chat #2 has isMissedCall: true initially
  const renameMissedRes = await engine.handleRequest(
    new Request('http://localhost/api/admin/chats/2', {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ name: 'Elena Vance' }),
    })
  );
  assert.equal(renameMissedRes.status, 200);
  const renameMissedJson = (await renameMissedRes.json()) as {
    chat: { name: string; lastMsg: string; isMissedCall?: boolean };
  };
  assert.equal(renameMissedJson.chat.name, 'Elena Vance');
  assert.equal(
    renameMissedJson.chat.lastMsg,
    'You missed a call from Elena Vance.'
  );

  // 2) ADMIN-BE-05: Concurrent task POST completes before slow auto profile fetch resolves
  let resolveFetchGate!: () => void;
  const fetchGate = new Promise<void>((resolve) => {
    resolveFetchGate = resolve;
  });
  let fetchStartedResolve!: () => void;
  const fetchStarted = new Promise<void>((resolve) => {
    fetchStartedResolve = resolve;
  });

  const nonBlockingEngine = createApiEngine({
    initialAppConfig: {
      profiles: {
        defaultMode: 'default',
      },
    },
    fetchRandomUsers: async () => {
      fetchStartedResolve();
      await fetchGate;
      return {
        results: [
          {
            name: { first: 'Nova', last: 'Brooks' },
            picture: { medium: 'https://randomuser.me/api/portraits/med/women/44.jpg' },
          },
        ],
      };
    },
  });

  const autoReqPromise = nonBlockingEngine.handleRequest(
    new Request('http://localhost/api/admin/chats/profiles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'auto', scope: 'direct', seed: 77 }),
    })
  );
  await fetchStarted;

  const taskDuringFetchRes = await nonBlockingEngine.handleRequest(
    new Request('http://localhost/api/admin/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Fast Concurrent Task' }),
    })
  );
  assert.equal(taskDuringFetchRes.status, 201);

  resolveFetchGate();
  const autoRes = await autoReqPromise;
  assert.equal(autoRes.status, 200);
});

test('ADMIN-PANEL-HARDENING Phase 02 (ADMIN-BE-07): If-Match optimistic configRevision conflict guard (409) & Express /admin 404 when ENABLE_ADMIN_STATIC is false', async () => {
  const express = (await import('express')).default;
  const fs = await import('node:fs');
  const os = await import('node:os');
  const path = await import('node:path');
  const { createApiEngine } = await import('./src/core/apiEngine');
  const { mountProductionStaticAssets } = await import('./server');

  const engine = createApiEngine({
    initialAppConfig: { profiles: { defaultMode: 'default' } },
  });

  // 1) CORS preflight explicitly permits If-Match header
  const preflight = await engine.handleRequest(
    new Request('http://localhost/api/admin/config', {
      method: 'OPTIONS',
      headers: { Origin: 'https://admin.example.com' },
    })
  );
  assert.equal(preflight.status, 204);
  assert.ok(
    (preflight.headers.get('access-control-allow-headers') ?? '').includes('If-Match')
  );

  // 2) Two tabs load /api/admin/config and get the same configRevision
  const readRes = await engine.handleRequest(
    new Request('http://localhost/api/admin/config')
  );
  assert.equal(readRes.status, 200);
  const initialJson = (await readRes.json()) as {
    config: { site: { appName: string } };
    configRevision: string;
  };
  assert.match(initialJson.configRevision, /^[0-9a-f]{8}$/);

  // Tab A saves with matching If-Match -> succeeds and advances revision
  const tabASave = await engine.handleRequest(
    new Request('http://localhost/api/admin/config', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'If-Match': `"${initialJson.configRevision}"`,
      },
      body: JSON.stringify({ site: { appName: 'Tab A Title' } }),
    })
  );
  assert.equal(tabASave.status, 200);
  const tabAJson = (await tabASave.json()) as {
    config: { site: { appName: string } };
    configRevision: string;
  };
  assert.equal(tabAJson.config.site.appName, 'Tab A Title');
  assert.notEqual(tabAJson.configRevision, initialJson.configRevision);

  // Tab B tries PATCH, reset, and rollback with stale Tab A initial revision -> 409 CONFIG_REVISION_CONFLICT
  const stalePatch = await engine.handleRequest(
    new Request('http://localhost/api/admin/config', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'If-Match': initialJson.configRevision,
      },
      body: JSON.stringify({ site: { appName: 'Stale Tab B Overwrite' } }),
    })
  );
  assert.equal(stalePatch.status, 409);
  assert.equal(
    ((await stalePatch.json()) as { code: string }).code,
    'CONFIG_REVISION_CONFLICT'
  );

  const staleReset = await engine.handleRequest(
    new Request('http://localhost/api/admin/config/reset', {
      method: 'POST',
      headers: { 'If-Match': initialJson.configRevision },
    })
  );
  assert.equal(staleReset.status, 409);
  assert.equal(
    ((await staleReset.json()) as { code: string }).code,
    'CONFIG_REVISION_CONFLICT'
  );

  const histJson = (await (
    await engine.handleRequest(
      new Request('http://localhost/api/admin/config/history')
    )
  ).json()) as { history: Array<{ id: string }> };
  const staleRollback = await engine.handleRequest(
    new Request('http://localhost/api/admin/config/rollback', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'If-Match': initialJson.configRevision,
      },
      body: JSON.stringify({ id: histJson.history[0]?.id }),
    })
  );
  assert.equal(staleRollback.status, 409);

  // Latest config remains untouched by stale Tab B attempts
  const afterStaleRead = (await (
    await engine.handleRequest(new Request('http://localhost/api/admin/config'))
  ).json()) as { config: { site: { appName: string } } };
  assert.equal(afterStaleRead.config.site.appName, 'Tab A Title');

  // Fresh If-Match succeeds on rollback
  const validRollback = await engine.handleRequest(
    new Request('http://localhost/api/admin/config/rollback', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'If-Match': tabAJson.configRevision,
      },
      body: JSON.stringify({ id: histJson.history[0]?.id }),
    })
  );
  assert.equal(validRollback.status, 200);

  // 3) Express prod mountProductionStaticAssets returns 404 on /admin when ENABLE_ADMIN_STATIC is disabled
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'admin-static-guard-'));
  try {
    fs.mkdirSync(path.join(tmpRoot, 'dist'), { recursive: true });
    fs.mkdirSync(path.join(tmpRoot, 'admin', 'dist'), { recursive: true });
    fs.writeFileSync(path.join(tmpRoot, 'dist', 'index.html'), '<html>PUBLIC_SPA</html>');
    fs.writeFileSync(path.join(tmpRoot, 'admin', 'dist', 'index.html'), '<html>ADMIN_SPA</html>');

    const disabledApp = express();
    mountProductionStaticAssets(disabledApp, {
      rootDir: tmpRoot,
      env: { ENABLE_ADMIN_STATIC: 'false' },
    });
    const server = disabledApp.listen(0, '127.0.0.1');
    await new Promise<void>((resolve) => server.once('listening', resolve));
    try {
      const addr = server.address() as { port: number };
      const pubRes = await fetch(`http://127.0.0.1:${addr.port}/`);
      assert.equal(pubRes.status, 200);
      assert.match(await pubRes.text(), /PUBLIC_SPA/);

      const adminRes = await fetch(`http://127.0.0.1:${addr.port}/admin/`);
      assert.equal(adminRes.status, 404);
      assert.equal(await adminRes.text(), 'Admin UI is disabled');

      const adminBareRes = await fetch(`http://127.0.0.1:${addr.port}/admin`);
      assert.equal(adminBareRes.status, 404);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('USER-PORTAL-ADMIN-SYNC Phase 01 (SYNC-05, SYNC-08): partial randomizeOnReload:false PATCH triggers server profile transform and windowsLight bottomBarNotice.enabled validates cleanly', async () => {
  const { createApiEngine } = await import('./src/core/apiEngine');
  let randomFetchCount = 0;
  const engine = createApiEngine({
    fetchRandomUsers: async (count: number) => {
      randomFetchCount += 1;
      return {
        results: Array.from({ length: count }, (_, idx) => ({
          name: { first: `SyncGirl${idx + 1}`, last: 'USA' },
          picture: {
            large: `https://example.com/p${idx + 1}.jpg`,
            medium: `https://example.com/p${idx + 1}.jpg`,
            thumbnail: `https://example.com/p${idx + 1}.jpg`,
          },
        })),
      };
    },
  });

  // 1) Enable randomizeOnReload: true -> server restores baseline default chats
  const enableRes = await engine.handleRequest(
    new Request('http://localhost/api/admin/config', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profiles: { randomizeOnReload: true } }),
    })
  );
  assert.equal(enableRes.status, 200);
  const enableJson = (await enableRes.json()) as {
    config: { profiles: { randomizeOnReload: boolean; defaultMode: string } };
    profileConfig: { mode: string };
  };
  assert.equal(enableJson.config.profiles.randomizeOnReload, true);
  assert.equal(enableJson.profileConfig.mode, 'default');

  // 2) Partial PATCH setting ONLY randomizeOnReload: false must immediately re-apply auto profiles
  const beforeFetches = randomFetchCount;
  const disableRes = await engine.handleRequest(
    new Request('http://localhost/api/admin/config', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profiles: { randomizeOnReload: false } }),
    })
  );
  assert.equal(disableRes.status, 200);
  const disableJson = (await disableRes.json()) as {
    config: { profiles: { randomizeOnReload: boolean; defaultMode: string } };
    profileConfig: { mode: string; sourceUsed: string };
    chats: Array<{ name: string }>;
  };
  assert.equal(disableJson.config.profiles.randomizeOnReload, false);
  assert.equal(disableJson.profileConfig.mode, 'auto');
  assert.equal(disableJson.profileConfig.sourceUsed, 'randomuser-api');
  assert.equal(randomFetchCount > beforeFetches, true);
  assert.equal(disableJson.chats[0]?.name, 'SyncGirl1 USA');

  // 3) SYNC-08: windowsLight bottomBarNotice.enabled accepts boolean and rejects non-boolean
  const toggleBottomBarRes = await engine.handleRequest(
    new Request('http://localhost/api/admin/config', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pages: {
          'windows-light-page': {
            bottomBarNotice: { enabled: false },
          },
        },
      }),
    })
  );
  assert.equal(toggleBottomBarRes.status, 200);
  const toggleBottomBarJson = (await toggleBottomBarRes.json()) as {
    config: { pages: { 'windows-light-page': { bottomBarNotice: { enabled: boolean } } } };
  };
  assert.equal(
    toggleBottomBarJson.config.pages['windows-light-page'].bottomBarNotice.enabled,
    false
  );

  const invalidBottomBarRes = await engine.handleRequest(
    new Request('http://localhost/api/admin/config', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pages: {
          'windows-light-page': {
            bottomBarNotice: { enabled: 'no' },
          },
        },
      }),
    })
  );
  assert.equal(invalidBottomBarRes.status, 400);
});

test('USER-PORTAL-ADMIN-SYNC Phase 02 (SYNC-09, ERR-SYNC-04): PATCH /api/admin/config rejects non-existent site.defaultChatId with 400 INVALID_APP_CONFIG and accepts live chat IDs', async () => {
  const { createApiEngine } = await import('./src/core/apiEngine');
  const engine = createApiEngine();

  const invalidChatRes = await engine.handleRequest(
    new Request('http://localhost/api/admin/config', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ site: { defaultChatId: 999 } }),
    })
  );
  assert.equal(invalidChatRes.status, 400);
  const invalidJson = (await invalidChatRes.json()) as { code: string; error: string };
  assert.equal(invalidJson.code, 'INVALID_APP_CONFIG');
  assert.match(invalidJson.error, /defaultChatId \(999\) does not exist/);

  const validChatRes = await engine.handleRequest(
    new Request('http://localhost/api/admin/config', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ site: { defaultChatId: 2 } }),
    })
  );
  assert.equal(validChatRes.status, 200);
  const validJson = (await validChatRes.json()) as { config: { site: { defaultChatId: number } } };
  assert.equal(validJson.config.site.defaultChatId, 2);
});



