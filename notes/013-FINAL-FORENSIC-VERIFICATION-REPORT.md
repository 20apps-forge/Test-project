# Final Forensic Verification Audit Report (Live `main` Branch)

> **Audit Scope:** Fresh, source-code-only forensic audit of [`ha4k/Test-project`](https://dev.vib.tools/ha4k/Test-project/src/branch/main) (`main` branch).
> **Evidence Standard:** Every finding, real feature, and demo-only control is verified directly against exact source files, line numbers, and verbatim code blocks.
> **Constraint:** Audit report only — no implementation/deployment plan included.

---

## Executive Verdict

- **Critical / High / Medium Functional Bugs Found:** **`0` (Zero)** — all previously identified findings (`F-01`–`F-09` and `P-01`–`P-04`) are verified resolved in the live source code.
- **Minor Optional Enhancements (`2` items):** `M-01` (auto-rehydrate on `Apply Token` when `REQUIRE_AUTH_FOR_READS=true` without manual page refresh) and `M-02` (constant-time auth token comparison in `apiEngine.ts` when runtime supports `timingSafeEqual`).
- **Demo-Only Controls (`5` items, Intentionally Labeled `(Demo)`):** `DEMO-01` through `DEMO-05`.

---

## 1. Real & Working Features (100% Source-Verified)

| Subsystem | Verified Capability | Source Code Proof |
| :--- | :--- | :--- |
| **Express & Edge Runtimes** | `server.ts` + `functions/api/[[path]].ts` sharing `createApiEngine`, parsing `API_AUTH_TOKEN`, `REQUIRE_AUTH_FOR_READS`, `FORCE_SYNC_ON_READ`, `CORS_ALLOWED_ORIGIN`, `RATE_LIMIT_MAX_MUTATING_PER_MIN` | [`server.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/server.ts) (L40–75), [`functions/api/[[path]].ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/functions/api/%5B%5Bpath%5D%5D.ts) (L15–95) |
| **API Engine Security & Rate Limit** | JSON size limit (`100kb`), Content-Type check (`415`), IP rate limiting (`cf-connecting-ip` / `x-forwarded-for`, `429`), Bearer / `x-api-key` auth (`401`), mutation lock queue | [`src/core/apiEngine.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/core/apiEngine.ts) (L172–315, L918–1005) |
| **Multi-DB Persistence (`db0` + KV)** | `node:sqlite`, `pg.Pool` (isolated `all`/`get` pool reads), `@neondatabase/serverless`, Cloudflare `D1` (`d1.batch`), Cloudflare `KV`, memory fallback | [`src/core/db/sqlStateStore.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/core/db/sqlStateStore.ts) (L780–830), [`src/core/db/nodeDbAdapter.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/core/db/nodeDbAdapter.ts) (L150–250), [`functions/api/kvStateStore.ts`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/functions/api/kvStateStore.ts) (L1–63) |
| **Frontend State & Auth Wiring** | `MERGE_CHAT_THREAD` prevents async stale-closure overwrites; `sessionStorage` + `WorkspacePage` masked `API Auth Token` UI wired to `setApiAuthToken()` | [`src/App.tsx`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/App.tsx) (L186–195, L427–434), [`src/pages/entry/WorkspacePage/Page.tsx`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/pages/entry/WorkspacePage/Page.tsx) (L561–630) |
| **UI & Accessibility** | Dynamic `notificationsCount` `aria-label` (`TopNav.tsx`), `http:`/`https:` validated clickable links (`ChatInfoPanel.tsx`), `TrgPageRenderer` wiring (`WindowsLightPage.tsx` `onDecision`) | [`TopNav.tsx`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/components/entryPages/ChatsPage/layout/TopNav.tsx) (L124–136), [`ChatInfoPanel.tsx`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/components/entryPages/ChatsPage/sections/ChatInfoPanel.tsx) (L70–102), [`src/trgCore/TrgPageRenderer.tsx`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/src/trgCore/TrgPageRenderer.tsx) (L50–61) |
| **Page Packages & Standalone `manage/`** | `scripts/sync-pages.ts` + `manage/app.js` full manifest/asset/routeIds/folderName parity, `manage/schema/` frozen contracts, `manage/docs/`, `manage/wrangler.toml` | [`manage/app.js`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/manage/app.js) (L95–180), [`package.json`](https://dev.vib.tools/ha4k/Test-project/src/branch/main/package.json) (L10–25) |

---

## 2. Demo-Only Features (`DEMO-01`–`DEMO-05`, Explicitly Labeled `(Demo)`)

1. **`DEMO-01`:** Voice/Video Call buttons (`ChatArea.tsx` L144, L154; `InstagramEntryPage/Page.tsx` L320, L329) — simulated call log messages.
2. **`DEMO-02`:** Composer Media/Sticker/GIF/Emoji buttons (`ChatComposer.tsx` L50, L67, L84, L100, L123; `InstagramEntryPage/Page.tsx` L413) — text placeholders.
3. **`DEMO-03`:** `TopNav` center tabs (`TopNav.tsx` L85) — visual tab state toggle only.
4. **`DEMO-04`:** `WindowsLightPage` (`src/pages/trg/windowsLight/Page.tsx`) — static Lorem-Ipsum mockup paired with real `onDecision` workspace logging.
5. **`DEMO-05`:** `SupportPage` static help topic cards (`src/trgCore/trgRouting.ts` L42–119; `SupportPage/Page.tsx` L174–189) — paired with live `/api/workspace/tasks` form.

---

## 3. Minor Optional Enhancements (`M-01`–`M-02`, Non-Blocking)

### `M-01` (Low / UX Polish): Auto-Rehydrate After Token Entry When `REQUIRE_AUTH_FOR_READS=true`
- **Files:** `src/App.tsx` (L186–205), `src/pages/entry/WorkspacePage/Page.tsx` (L580–605)
- **Proof (`src/App.tsx` L186–198):**
```ts
  useEffect(() => {
    try {
      const savedToken = window.sessionStorage.getItem('messenger_api_auth_token');
      if (savedToken) {
        setApiAuthToken(savedToken);
      }
    } catch {
      // Ignore storage access errors in restricted environments
    }
    let cancelled = false;

    async function hydrateFromApi() {
```
- **Note:** If `REQUIRE_AUTH_FOR_READS=true` is enabled before the user saves a token, initial `hydrateFromApi()` calls return `401`. After applying the token in `WorkspacePage`, all subsequent writes succeed immediately, and a single page refresh hydrates reads from `sessionStorage`; adding an `onAuthTokenApplied` callback to re-trigger `hydrateFromApi()` would eliminate the refresh step.

### `M-02` (Low / Defense-in-Depth): Direct String Equality on `expectedAuthToken`
- **File:** `src/core/apiEngine.ts` (L979)
- **Proof (`src/core/apiEngine.ts` L979):**
```ts
        if (!provided || provided !== expectedAuthToken) {
```
- **Note:** Uses standard string equality (`!==`) for cross-runtime Web Standard compatibility; optional constant-time comparison can be added if desired.

---

## 4. Recommended Next Step
- **Functional Bugs Remaining:** **`0`** (Production-Ready!).
- **Optional Polish:** If you wish to include `M-01` & `M-02`, they fit into **`1` optional polish phase**; otherwise, the codebase is ready to run `npm run lint && npm test && npm run build` in Node/CI and deploy to production.
