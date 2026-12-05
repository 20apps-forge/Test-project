# Quickstart Examples

All commands and TypeScript examples on this page were executed and verified against the current codebase.

## 1. Local Full-Stack Development (Express + Vite)

```bash
npm run dev
```

Verify the running API:

```bash
curl -sS http://127.0.0.1:3000/api/health
```

Verified response:
```json
{"ok":true,"service":"messenger-clone-api","storageMode":"memory","storageHealthy":true,"timestamp":"2026-12-05T05:49:08.836Z"}
```

## 2. Production Node.js Build & Run

```bash
npm run build
npm start
```

## 3. Cloudflare Pages & Functions Local Build

```bash
npm run cf:build
# Or build all 3 Cloudflare Pages surfaces (Public + Functions, Admin V2, Page Manager):
npm run cf:build:all
# Optional: initialize local Cloudflare D1 SQLite schema (7 tables):
npm run cf:d1:init
```

Produces:
- Static site output in `dist/` (`_routes.json`, `_headers` with optional `ADMIN_FRAME_ANCESTORS` CSP transform, `index.html`, split JS/CSS chunks, and `dist/src/{assets,globalAsset,pages}/` media).
- Compiled Pages Functions Worker in `.wrangler/functions-dist/index.js` (`~407 kB`, `0` `node:` imports).
- Standalone Admin V2 bundle in `admin/dist/` and verified static Page Manager in `manage/`. See [`docs/guides/cloudflare-deployment.md`](../guides/cloudflare-deployment.md) for the complete 3-project deployment guide.

## 4. Programmatic Web-Standard API Engine (`createApiEngine`)

Use `createApiEngine` directly in unit tests, Edge runtimes, or custom Node servers without starting a TCP socket:

```ts
import { createApiEngine } from './src/core/apiEngine';

async function main() {
  const engine = createApiEngine({
    runtimeLabel: 'docs-verification',
    initialAppConfig: {
      routing: { autoTrgRouting: true, autoTrgRoutingDelayMs: 1500 },
    },
    fetchRandomUsers: async () => ({
      results: [
        {
          name: { first: 'Ava', last: 'Brooks' },
          picture: {
            medium: 'https://randomuser.me/api/portraits/med/women/12.jpg',
          },
        },
      ],
    }),
  });

  const healthRes = await engine.handleRequest(
    new Request('https://local.test/api/admin/health')
  );
  const health = await healthRes.json();

  const profileRes = await engine.handleRequest(
    new Request('https://local.test/api/admin/chats/profiles', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'auto', scope: 'direct', seed: 42 }),
    })
  );
  const profileData = await profileRes.json();

  console.log(health.ok, health.runtime);
  console.log(profileData.profileConfig.sourceUsed, profileData.chats[0].name);
}

main();
```

Verified execution output (`npx --yes tsx`):
```text
true docs-verification
randomuser-api Ava Brooks
```
