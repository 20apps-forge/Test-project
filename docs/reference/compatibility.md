# Compatibility & Limitations

---

## 1. Runtime & Toolchain Support Matrix

| Layer | Requirement / Target | Verified Environment |
| :--- | :--- | :--- |
| Node.js | `>=22.12.0` (`engines.node`, `.nvmrc`: `22`) | Tested on Node `v22.23.5`. Older Node 18/20 releases are unsupported due to Vite 8 engine bounds and native `fetch`/Web `Request` assumptions. |
| Bun | Optional lockfile manager (`bun.lock`) | Tested on Bun `1.4.4` (`--frozen-lockfile --dry-run` + `bun audit`). |
| Cloudflare Pages | `compatibility_date = "2026-11-29"` (`wrangler.toml`) | `wrangler pages functions build` compiles `61.6 kB` Worker bundle with `0` `node:` imports. |
| Browser Engines | Modern ES2022 evergreen browsers (Chromium, Firefox, Safari) | Uses ES2022, `AbortController`, CSS `::-webkit-scrollbar` + Firefox `@supports (-moz-appearance: none)` fallback, and system `"Segoe UI"` font stack fallback. |
| OS Platforms | Linux, macOS, Windows | Verified on Linux (`x86_64`). `Segoe UI` falls back to `system-ui, -apple-system, "Helvetica Neue", sans-serif` on non-Windows OSes. |

---

## 2. Documented Limitations & Current Gaps

1. **Volatile In-Memory API Store:** `createApiEngine()` resets all runtime config overrides, chat read/mute states, posted messages, profile state, and workspace tasks whenever the Node server restarts or a Cloudflare Worker isolate cold-starts. No D1, KV, Postgres, or SQLite adapter is wired yet.
2. **No Authentication / CORS Middleware:** `/api/*` endpoints assume same-origin SPA consumption and do not enforce auth tokens or emit `Access-Control-Allow-*` headers.
3. **One-Way URL Override Reading:** `?entry=...&trg=...&view=...` parameters initialize state on boot, but in-app navigation does not update `window.location.search` via `history.pushState`.
4. **Remote Upstream Dependency for `mode: 'auto'`:** Live profile hydration depends on outbound HTTPS access to `https://randomuser.me/api/`. Restricted environments automatically degrade to `builtin-fallback` within `appConfig.profiles.apiTimeoutMs` (`3000ms` default).
5. **Unverified Remote `cf:deploy`:** Local `cf:build` and direct Worker `fetch()` execution are verified, while live `wrangler pages deploy dist` against a real Cloudflare account has not been executed in this sandbox.
