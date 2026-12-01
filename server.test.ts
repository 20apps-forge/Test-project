import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { AddressInfo } from 'node:net';
import { createApiApp } from './server';

async function withServer(
  run: (baseUrl: string) => Promise<void>
): Promise<void> {
  const app = createApiApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  try {
    await run(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
}

test('GET /api/health and /api/chats return valid baseline payloads', async () => {
  await withServer(async (baseUrl) => {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = (await healthRes.json()) as { ok: boolean };
    assert.equal(healthJson.ok, true);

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
