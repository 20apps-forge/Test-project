import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CloudflarePagesEnv,
  createPagesApiHandler,
  onRequest,
} from './[[path]]';

function invokePagesFunction(
  handler: PagesFunction<CloudflarePagesEnv>,
  path: string,
  init?: RequestInit
): Promise<Response> {
  const request = new Request(`https://example.pages.dev${path}`, init);
  const context = {
    request,
    functionPath: path,
    waitUntil: () => {},
    passThroughOnException: () => {},
    next: async () => new Response('Not Found', { status: 404 }),
    env: {},
    params: {},
    data: {},
  } as unknown as Parameters<PagesFunction<CloudflarePagesEnv>>[0];

  return Promise.resolve(handler(context)) as unknown as Promise<Response>;
}

test('Cloudflare Pages Function default onRequest handles /api/health and /api/chats', async () => {
  const healthRes = await invokePagesFunction(onRequest, '/api/health');
  assert.equal(healthRes.status, 200);
  assert.equal(healthRes.headers.get('cache-control'), 'no-store');
  const health = (await healthRes.json()) as {
    ok: boolean;
    service: string;
    runtime: string;
  };
  assert.equal(health.ok, true);
  assert.equal(health.service, 'messenger-clone-api');
  assert.equal(health.runtime, 'cloudflare-pages-functions');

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
