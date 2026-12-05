# `006` — Exact `BEFORE -> AFTER` Code Patch Specification (`PRODUCTION-HARDENING-029-UPDATE`)

- **Locked Baseline:** [`Baseline 42`](../BASELINE/42_PRE_PRODUCTION_HARDENING_029_BASELINE_FREEZE.md) (`2026-12-04`)
- **Rule:** Every patch below uses exact file paths and verbatim line references verified from `Baseline 42`. Execute strictly phase-by-phase after user approval.

---

## PHASE 01 — Core Config, Profile Hydration & Public/Popup Routing Integrity

### Patch 1.1 (`BUG-01`) — `src/App.Config.ts:312-315, 374-387` & `src/core/apiEngine.ts:728`
Fix `triggerTargetMap` deletion resurrection on config merge/save:
- **BEFORE (`src/App.Config.ts:374-387`):**
```ts
    if (isPlainObject(override.routing.triggerTargetMap)) {
      for (const [trigger, targetId] of Object.entries(
        override.routing.triggerTargetMap
      )) {
        const cleanTrigger = trigger.trim();
        if (
          cleanTrigger &&
          !FORBIDDEN_MAP_KEYS.has(cleanTrigger) &&
          isTrgRouteId(targetId)
        ) {
          safeBase.routing.triggerTargetMap[cleanTrigger] = targetId;
        }
      }
    }
```
- **AFTER (`src/App.Config.ts:374-387`):**
```ts
    if (isPlainObject(override.routing.triggerTargetMap)) {
      const nextMap: Record<string, TrgRouteId> = {};
      for (const [trigger, targetId] of Object.entries(
        override.routing.triggerTargetMap
      )) {
        const cleanTrigger = trigger.trim();
        if (
          cleanTrigger &&
          !FORBIDDEN_MAP_KEYS.has(cleanTrigger) &&
          isTrgRouteId(targetId)
        ) {
          nextMap[cleanTrigger] = targetId;
        }
      }
      safeBase.routing.triggerTargetMap = nextMap;
    }
```
*(Verify in `src/App.Config.test.ts` that passing a partial `triggerTargetMap` cleanly replaces the prior map when provided while preserving `base.routing.triggerTargetMap` when `override.routing.triggerTargetMap === undefined`.)*

---

### Patch 1.2 (`BUG-03`) — `src/App.tsx:156-229, 313-341`
Prevent `window.history.replaceState` from stamping default params into the URL and shadowing future Admin server config updates across reloads:
- **BEFORE (`src/App.tsx:313-334`):**
```tsx
  useEffect(() => {
    if (
      !hasHydratedConfig ||
      !appConfig.routing.allowUrlOverride ||
      typeof window === 'undefined' ||
      typeof window.history?.replaceState !== 'function'
    ) {
      return;
    }

    const params = new URLSearchParams(window.location.search);
    params.set('view', state.activeView);
    params.set('entry', state.activeEntryPageId);
    params.set('trg', state.activeTrgPageId);
    params.set('chat', String(state.activeChatId));
```
- **AFTER (`src/App.tsx`):**
Track whether the user explicitly had query overrides on load (`hadInitialUrlParamsRef`) or explicitly interacted in-session (instead of unconditionally stamping all 4 params on initial default load). Keep `?view=&entry=&trg=&chat=` synchronized only when URL params already existed on boot OR after intentional user navigation beyond server defaults, OR clean out matching default query params so server-side Admin changes (`activeEntryPageId`, `activeTrgPageId`, `defaultView`, `defaultChatId`) take effect cleanly on visitor reload!

---

### Patch 1.3 (`BUG-04`) — `src/core/apiEngine.ts:506-507, 540-577` & `src/App.tsx:232-279`
1. Wire `appConfig.profiles` (`defaultMode`, `defaultScope`) into initial backend state in `src/core/apiEngine.ts` when no persisted `profile_state` row overrides it (syncing `defaultMode: 'default'` -> baseline; `'builtin'` -> built-in seeded USA girls; `'auto'` -> remote `fetchRandomUsers` with `builtin-fallback` on demand/hydration without breaking offline unit tests).
2. In `src/App.tsx:236-269`:
- **BEFORE (`src/App.tsx:232-268`):**
```tsx
      const serverIsBaseline =
        !chatsRes.ok ||
        !chatsRes.data.profileConfig ||
        chatsRes.data.profileConfig.sourceUsed === 'baseline-default';
      const shouldRandomizeOnBoot =
        isInitialBoot &&
        hydratedConfig.profiles.randomizeOnReload &&
        hydratedConfig.profiles.defaultMode !== 'default' &&
        serverIsBaseline;
```
- **AFTER:**
Allow `randomizeOnReload: true` to respect `hydratedConfig.profiles.defaultMode` (`'auto'` -> attempt `fetch('https://randomuser.me/api/?nat=us&gender=female&results=...')` within `apiTimeoutMs` using `parseRandomUserResults` + `mergeIdentitiesWithBuiltinFallback`, degrading cleanly to `'builtin-fallback'`; `'builtin'` -> `'builtin-local'`), and document/clarify server-override vs reload-randomization precedence cleanly.

---

### Patch 1.4 (`BUG-11`) — Public UI, Trigger Lookup & Navigation Parity
1. **`src/components/entryPages/ChatsPage/sections/ChatListItem.tsx:25`:**
```tsx
// BEFORE:
isOnline={chat.isUnread}
// AFTER:
isOnline={chat.isActive}
```
2. **`src/App.tsx:553-560`:**
```tsx
// BEFORE:
          onAcceptTimedEntryPopup={() => {
            hasAutoRoutedRef.current = true;
            dispatch({
              type: 'SET_TRG_PAGE',
              trgPageId: appConfig.routing.activeTrgPageId,
            });
            dispatch({ type: 'SET_VIEW', view: 'support' });
          }}
// AFTER:
          onAcceptTimedEntryPopup={() => {
            hasAutoRoutedRef.current = true;
            dispatch({
              type: 'SET_TRG_PAGE',
              trgPageId: resolveTargetByTrigger('manual', appConfig.routing),
            });
            dispatch({ type: 'SET_VIEW', view: 'support' });
          }}
```
3. **`src/pages/entry/InstagramEntryPage/Page.tsx:308-310`:**
```tsx
// BEFORE:
              <p className="text-xs text-neutral-500">
                {pageConfig.thread.inactiveSubtitle} · {threadItems.length} messages
              </p>
// AFTER:
              <p className="text-xs text-neutral-500">
                {(activeChat.isActive
                  ? pageConfig.thread.activeSubtitle
                  : pageConfig.thread.inactiveSubtitle)}{' '}
                · {threadItems.length} messages
              </p>
```
4. **`src/pages/trg/windowsLight/Page.tsx:125-129` & `src/components/trgpages/windowsLight/sections/NoticeModels.tsx:72-109`:**
Pass optional `onSelectTrgPage` (e.g. a subtle button/link in `BottomBarNoticeModel` or top bar when `TRG_PAGE_LIST.length > 1`) allowing clean navigation back to `'support-help'` without breaking `WindowsLightPage` mockup styling.

---

### Patch 1.5 (`BUG-14`) — `src/runner/entryPopup.tsx:49-51` & `src/App.tsx:156-229`
1. **`src/runner/entryPopup.tsx:49-51`:**
```tsx
// BEFORE:
    title: `Continue to ${trgMeta.title}`,
    description: `Triggered from ${providerMeta.providerName}. Review help topics in ${trgMeta.category}.`,
// AFTER:
    title: `Continue to ${trgMeta.title}`,
    description: trgMeta.subtitle
      ? `Triggered from ${providerMeta.providerName}. ${trgMeta.subtitle}`
      : `Triggered from ${providerMeta.providerName}. Destination: ${trgMeta.category}.`,
```
2. **`src/App.tsx:156-229`:** After `chatsRes` resolves, re-read `?chat=` from `window.location.search` against `hydratedChats` when `hydratedConfig.routing.allowUrlOverride` is `true`, so non-baseline DB chat IDs are honored on reload.

---

## PHASE 02 — Admin V2 Form Stability, LiveData Concurrency & UI Hardening

### Patch 2.1 (`BUG-02` & `BUG-08`) — `admin/src/components/ConfigSection.tsx:134-196, 225-248, 362-369`
1. **Preserve stable `id` on `mapRows` sync (`ConfigSection.tsx:138-146`):**
   - Only rebuild `mapRows` from `value` when external `serializedValue` genuinely differs from the current committed valid map representation, OR retain existing matching row `id`s instead of resetting `id: i + 1` on every keystroke.
2. **Prevent immediate `+ Add Mapping` Save button lockout (`ConfigSection.tsx:362-369`):**
   - Append the new draft row (`setMapRows(...)`) locally without calling `commitMapRows` immediately; validate and mark error on user input (`onChange`) or blur/remove, keeping **Save Changes** functional until an edited invalid key exists.
3. **Clear/Invalid numeric input sync (`ConfigSection.tsx:227-246`):**
   - Report `raw.trim() === ''` or `!Number.isFinite(Number(raw))` to `onJsonErrorChangeRef.current?.(pathStr, true)` (cleared on valid input or `onBlur` restore) so sticky **Save Changes** never saves stale leftover digits when an admin clears a numeric field.

---

### Patch 2.2 (`BUG-07`) — `admin/src/components/LiveDataSection.tsx:128-196, 320-365, 632-690`
1. **Selective `taskDrafts` Cleanup (`lines 128-134`):**
   - Remove `${t.status}` from `tasksSyncKey` cleanup nuke; instead reconcile `taskDrafts` by keeping drafts for existing task IDs (clearing a row's draft only when that row's `Save` completes or on explicit `syncNonce` refresh).
2. **Per-Row Concurrency Busy Guards:**
   - Track `busyChatIds: Record<number, boolean>` and `busyTaskIds: Record<number, boolean>` so `Unread`/`Blue Dot`/`Muted`/`Save` and Task `Status`/`Save` buttons show disabled/loading state while a PATCH is in flight.
3. **Empty Submission Validation Feedback:**
   - Pass `onValidationError?: (msg: string) => void` (wired to `setAlert({ type: 'error', message })` in `admin/src/App.tsx`) and show inline/toast error when submitting blank Message, Task Title, Chat Rename, or Task Edit Title instead of silently returning or firing `400` API calls.

---

### Patch 2.3 (`BUG-10` Admin & `BUG-13` Admin `selectedChatId`)
1. **`admin/src/components/ErrorBoundary.tsx` & `admin/src/main.tsx:6-10`:** Wrap `<App />` in `<ErrorBoundary>` with clean `--radius: 0rem` `"Segoe UI"` recovery UI (`Reload Control Center`).
2. **`admin/vite.config.ts:16-19`:**
```ts
  build: {
    outDir: path.resolve(ADMIN_DIR, 'dist'),
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react': ['react', 'react-dom'],
          'vendor-icons': ['lucide-react'],
        },
      },
    },
  },
```
*(Note: Vite v8 uses Rolldown under `build.rolldownOptions` or `build.rollupOptions` compat — verify zero `>500 kB` chunk warning via `npm run build:admin`.)*
3. **`admin/{package.json,package-lock.json,wrangler.toml,index.html}`:** Replace `"test-project-admin"` / `Test-project` with `"messenger-clone-admin"` / `Messenger Clone` cleanly.
4. **`admin/src/App.tsx:105, 190-192`:** Initialize `selectedChatId` to `snap.config.site.defaultChatId` on initial connect when `snap.chats.some((c) => c.id === snap.config.site.defaultChatId)`.

---

## PHASE 03 — Backend Security, Edge Adapters, DB Query/Cache Optimization & Infra

### Patch 3.1 (`BUG-05`) — `functions/api/[[path]].ts:108-136` & `src/core/apiEngine.ts:256-295`
1. **Cloudflare Edge Fail-Closed Admin Default (`functions/api/[[path]].ts:118-136`):**
   - In `resolveEnvEngineOptions(env)`, default `requireAdminAuth` to `true` on Cloudflare Pages Workers unless `parsedAllowUnauthAdmin === true` or explicit test override (`engineOptions.requireAdminAuth === false`), ensuring unauthenticated `/api/admin/*` stays locked out (`503 ADMIN_AUTH_NOT_CONFIGURED`) even in memory mode until `API_AUTH_TOKEN` is set.
2. **Streaming Body Byte Limit (`src/core/apiEngine.ts:273-293`):**
   - When `request` includes a readable stream (`body?.getReader` in standard `Request`), read chunks cumulatively and abort as soon as total bytes exceed `MAX_JSON_BODY_BYTES` (`100 KB`), avoiding full RAM buffering on chunked oversized payloads.

---

### Patch 3.2 (`BUG-09`) — Persistence, Health Lock, `pg` Tx, Neon Timeouts & KV Revision
1. **Non-Blocking Health Probes (`src/core/apiEngine.ts:1595, 1669`):**
   - Invoke `persistence.ping()` directly (guarded by `Promise.race` `3000ms` timeout) instead of queuing behind `withMutationLock()`, preventing slow writes or hung connections from stalling health checks.
2. **`pg` Pool Transaction Read Fix (`src/core/db/nodeDbAdapter.ts:236, 242`):**
   - Change `runQuery(rawSql, boundParams, false)` -> `runQuery(rawSql, boundParams, Boolean(txClient))` in `.all()` and `.get()` so reads inside an open transaction execute on the pinned `txClient`.
3. **Differential Upserts / Prunes on D1 & `config_history` (`src/core/db/sqlStateStore.ts:477-497, 660-813`):**
   - Replace full-table `DELETE FROM` on D1 (`page_configs`, `config_history`, `chats`, `chat_messages`, `workspace_tasks`) and `DELETE FROM config_history` on non-D1 with stale-row pruning (`NOT IN` when non-empty) + upsert (`ON CONFLICT DO UPDATE`), drastically reducing write amplification.
4. **Neon HTTP Timeout (`src/core/db/nodeDbAdapter.ts:268-277` & `functions/api/edgeDbAdapter.ts:140-154`):**
   - Wrap Neon HTTP queries/transactions with an `AbortController` / `Promise.race` `10000ms` timeout guard cleanly returning timeout failure rather than hanging indefinitely.
5. **KV Concurrency Revision (`functions/api/kvStateStore.ts:27-62`):**
   - Attach monotonic `_rev` / `updatedAt` sequence tracking on KV snapshot payloads and verify no silent overwrite regresses sequence inside single isolate queues cleanly.

---

### Patch 3.3 (`BUG-10` Infra & `BUG-13` API/SPA)
1. **`src/core/apiEngine.ts:954-960, 1118-1130`:** Compute `ETag` (`"chats-<fnv1a>"` and `"msgs-<id>-<fnv1a>"`) + `If-None-Match` -> `304 Not Modified` parity matching `GET /api/config`.
2. **`src/App.tsx:175-184`:** Concatenate both `configRes` and `chatsRes` errors when both fail during boot hydration instead of masking `chatsRes.error`.
3. **`server.ts:253-273` & `public/_headers`:** Add optional `ENABLE_ADMIN_STATIC=true` support in production Express (serving `admin/dist` at `/admin/` safely behind `CORS_ALLOWED_ORIGIN`) and clarify `public/_headers` CSP `frame-ancestors` guidance cleanly.

---

## PHASE 04 — Modular Page Decoupling, `/manage/` Parity & Full Docs/Metadata Sync

### Patch 4.1 (`BUG-06`) — Generic Page Discovery & Decoupled Shell
1. Extract neutral `MainLayout` into `src/components/shared/MainLayout.tsx` (re-exported via `src/components/shared/index.ts`), updating `src/App.tsx:14` so removing `ChatsPage` never breaks shell layout compilation.
2. Replace hardcoded `CHATS_ENTRY_PAGE_ID` fallback in `src/runner/entryRouting.tsx:13, 102` and `SUPPORT_TRG_PAGE_ID` fallback in `src/trgCore/TrgPageRenderer.tsx:4, 31` with pure manifest-derived `INSTALLED_ENTRY_MANIFESTS[0]?.pageId` / `INSTALLED_TRG_MANIFESTS[0]?.componentPageId` + `Object.values(...)[0]`.
3. Refactor `src/App.Config.ts:279-307, 819-879` page config resolution & validation to iterate installed `PAGE_MANIFESTS` entries first (using static typed schemas cleanly only when installed or unified shape validation via `resolveConfigFromShape` / `validateConfigPatchAgainstShape`), ensuring `npm run lint` and `npm run build` succeed cleanly even if built-in pages are removed via `/manage/`.

### Patch 4.2 (`BUG-12`) — `/manage/` Session Editor & Status Parity (`manage/app.js`, `manage/index.html`)
1. Allow editing `m.meta` (`title`, `label`, `category`, `providerName`, `description`) alongside `m.config` inside `openPageDetail()` / save handler in `manage/app.js`.
2. Update `renderConfigFilesTable()` (`manage/app.js:397-412`) so the status column reflects only files `/manage/` actually modifies (`src/generated/pages.manifest.gen.ts`, `src/generated/pages.ui.gen.ts`), marking `src/App.Config.ts` and `src/core/db/schema.ts` accurately as `Core (Read-only reference)`.
3. Enrich `loadLiveDevRuntimeStatus()` to show active `storageMode` + installed page count parity cleanly.

### Patch 4.3 (`DOC-01`–`DOC-08`) — Full Repository Docs & Metadata Synchronization
- `metadata.json`: Remove unused `"MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API"` from `majorCapabilities` (`[]`).
- `docs/reference/compatibility.md`: Document active Bearer/`X-Api-Key` Auth, fail-closed Admin defaults, and conditional URL sync behavior.
- `docs/api/modules.md` & `docs/getting-started/quickstart.md`: Remove deleted `WorkspacePage` / public write SDK claims, document `7` SQL tables + `21` reducer actions + `/api/admin/*` endpoints.
- `docs/guides/configuration.md`: Fix `apiTimeoutMs` range (`500..60000`).
- `docs/development/testing.md`, `docs/coverage-and-qa-report.md`, `project/modules/data-and-testing.md`: Sync exact post-Phase-04 test count & test file inventory (`17+` files).
- `project/architecture/{server-and-api,state-and-routing}.md`: Sync standalone Admin V2 + `/api/admin/*` + `config_history` + read-only public contract.
- `manage/docs/{02,03}-*.md`, `manage/{AGENTS.md,agent-index.json}` & `admin/CLOUDFLARE-DEPLOY.md`: Replace `onOpenWorkspace` examples with valid props, replace `ha4k/Test-project` references, and document exact Cloudflare fail-closed rules.
