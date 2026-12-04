import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyChatProfiles,
  cycleWorkspaceTask,
  deleteWorkspaceTask,
  fetchChats,
  markChatRead,
  sendChatMessage,
  setApiAuthToken,
  toggleChatMute,
  updateAppConfig,
} from './apiClient';
import { extractSafeHttpUrl } from '../components/entryPages/ChatsPage/sections/ChatInfoPanel';

type RecordedFetchCall = {
  url: string;
  init: RequestInit;
};

function installMockFetch(
  handler: (url: string, init: RequestInit) => Response
): { calls: RecordedFetchCall[]; restore: () => void } {
  const originalFetch = globalThis.fetch;
  const calls: RecordedFetchCall[] = [];

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : String(input);
    const requestInit = init ?? {};
    calls.push({ url, init: requestInit });
    return handler(url, requestInit);
  }) as typeof fetch;

  return {
    calls,
    restore: () => {
      globalThis.fetch = originalFetch;
    },
  };
}

function getHeader(headers: HeadersInit | undefined, key: string): string | undefined {
  if (!headers) return undefined;
  const lower = key.toLowerCase();
  if (headers instanceof Headers) {
    return headers.get(key) ?? undefined;
  }
  if (Array.isArray(headers)) {
    const match = headers.find(([k]) => k.toLowerCase() === lower);
    return match?.[1];
  }
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === lower) return v;
  }
  return undefined;
}

test('PROD-14: apiClient omits Content-Type on bodyless GET/PATCH/DELETE and sends it when body is present', async () => {
  setApiAuthToken(null);
  const mock = installMockFetch((_url, _init) =>
    new Response(JSON.stringify({ ok: true, chats: [], threadsByChatId: {}, chat: { id: 1 }, task: { id: 1 }, deletedId: 1, tasks: [], config: {} }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  );

  try {
    await fetchChats();
    await markChatRead(1);
    await toggleChatMute(1);
    await cycleWorkspaceTask(2);
    await deleteWorkspaceTask(2);
    await sendChatMessage(1, 'hello');
    await updateAppConfig({ site: { defaultChatId: 1 } });
    await applyChatProfiles({ mode: 'builtin', scope: 'all', seed: 123 });

    assert.equal(mock.calls.length, 8);

    // Bodyless calls: indices 0..4
    for (let i = 0; i < 5; i += 1) {
      assert.equal(
        getHeader(mock.calls[i].init.headers, 'Content-Type'),
        undefined,
        `Expected no Content-Type on bodyless call #${i} (${mock.calls[i].url})`
      );
      assert.equal(mock.calls[i].init.body, undefined);
    }

    // Body calls: indices 5..7
    for (let i = 5; i < 8; i += 1) {
      assert.equal(
        getHeader(mock.calls[i].init.headers, 'Content-Type'),
        'application/json',
        `Expected application/json Content-Type on body call #${i} (${mock.calls[i].url})`
      );
      assert.equal(typeof mock.calls[i].init.body, 'string');
    }
  } finally {
    mock.restore();
    setApiAuthToken(null);
  }
});

test('PROD-07: apiClient preserves HTTP status, code, and error message on 401/429 and sends Bearer token', async () => {
  setApiAuthToken('secret-token-123');
  let callCount = 0;
  const mock = installMockFetch(() => {
    callCount += 1;
    if (callCount === 1) {
      return new Response(
        JSON.stringify({
          error: 'Unauthorized. Provide a valid Bearer token.',
          code: 'UNAUTHORIZED',
        }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return new Response(
      JSON.stringify({
        error: 'Rate limit exceeded. Retry later.',
        code: 'RATE_LIMITED',
      }),
      { status: 429, headers: { 'Content-Type': 'application/json' } }
    );
  });

  try {
    const unauth = await applyChatProfiles({ mode: 'builtin', scope: 'all' });
    assert.equal(unauth.ok, false);
    if (!unauth.ok) {
      assert.equal(unauth.status, 401);
      assert.equal(unauth.code, 'UNAUTHORIZED');
      assert.match(unauth.error, /Unauthorized/i);
    }
    assert.equal(
      getHeader(mock.calls[0].init.headers, 'Authorization'),
      'Bearer secret-token-123'
    );

    const rateLimited = await applyChatProfiles({ mode: 'builtin', scope: 'all' });
    assert.equal(rateLimited.ok, false);
    if (!rateLimited.ok) {
      assert.equal(rateLimited.status, 429);
      assert.equal(rateLimited.code, 'RATE_LIMITED');
      assert.match(rateLimited.error, /Rate limit/i);
    }
  } finally {
    mock.restore();
    setApiAuthToken(null);
  }
});

test('PROD-14: extractSafeHttpUrl extracts clean embedded http/https URLs and rejects unsafe schemes or non-URLs', () => {
  assert.equal(
    extractSafeHttpUrl('https://example.com/path?a=1&b=2'),
    'https://example.com/path?a=1&b=2'
  );
  assert.equal(
    extractSafeHttpUrl('Check the docs at https://example.com/docs/v1.'),
    'https://example.com/docs/v1'
  );
  assert.equal(
    extractSafeHttpUrl('See (http://internal.test:8080/status?ok=1)!'),
    'http://internal.test:8080/status?ok=1'
  );
  assert.equal(extractSafeHttpUrl('javascript:alert(1)'), null);
  assert.equal(extractSafeHttpUrl('data:text/html,<script>alert(1)</script>'), null);
  assert.equal(extractSafeHttpUrl('http is a protocol, not a URL'), null);
  assert.equal(extractSafeHttpUrl(undefined), null);
  assert.equal(extractSafeHttpUrl(''), null);
});
