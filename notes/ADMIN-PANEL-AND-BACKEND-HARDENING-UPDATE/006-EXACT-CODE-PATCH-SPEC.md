# `006` — Exact Verbatim `BEFORE -> AFTER` Code Patch Specification (`Baseline 62`)

> Every `BEFORE` snippet below is copied verbatim from inspected source files in `Baseline 62` with exact file path and line numbers. Zero runtime code has been edited yet.

---

## Phase 01 — Admin Backend Route Parity, Reset/Rollback Sync & Hardening

### `ADMIN-BE-01`: Add `GET /api/admin/config` (`src/core/apiEngine.ts:875-888`)
- **File:** `src/core/apiEngine.ts` (`875-888`)
- **BEFORE:**
```ts
    if (pathname === '/api/config') {
      if (method === 'GET') {
        return respondCachedJson({ config: appConfig }, 'cfg');
      }
      if (method === 'PATCH') {
        return respondError(
          403,
          'Public config mutations are disabled; use /api/admin/config',
          'ADMIN_ONLY'
        );
      }
    }

    if (method === 'PATCH' && pathname === '/api/admin/config') {
```
- **AFTER:**
```ts
    if (pathname === '/api/config') {
      if (method === 'GET') {
        return respondCachedJson({ config: appConfig }, 'cfg');
      }
      if (method === 'PATCH') {
        return respondError(
          403,
          'Public config mutations are disabled; use /api/admin/config',
          'ADMIN_ONLY'
        );
      }
    }

    if (method === 'GET' && pathname === '/api/admin/config') {
      return respondCachedJson(
        {
          config: appConfig,
          chats,
          threadsByChatId: buildThreadsRecord(),
          profileConfig,
          configRevision: computeFnv1aHex(JSON.stringify(appConfig)),
        },
        'admin-cfg',
        true
      );
    }

    if (method === 'PATCH' && pathname === '/api/admin/config') {
```

### `ADMIN-BE-03`: Prevent No-Op `PATCH /api/admin/config` History Pollution (`src/core/apiEngine.ts:899-934`)
- **File:** `src/core/apiEngine.ts` (`899-934`)
- **BEFORE:**
```ts
      const prevConfig = appConfig;
      const prevHistory = configHistory;
      const prevChats = chats;
      const prevProfileConfig = profileConfig;
      pushConfigHistory(prevConfig);
      appConfig = resolveGlobalAppConfig(validation.patch, appConfig);
```
- **AFTER:**
```ts
      const prevConfig = appConfig;
      const nextConfig = resolveGlobalAppConfig(validation.patch, appConfig);
      const patchedProfiles = validation.patch.profiles;
      const triggersProfileTransform = Boolean(
        patchedProfiles &&
          ((!nextConfig.profiles.randomizeOnReload &&
            (patchedProfiles.defaultMode !== undefined ||
              patchedProfiles.defaultScope !== undefined)) ||
            patchedProfiles.randomizeOnReload === true)
      );
      if (JSON.stringify(nextConfig) === JSON.stringify(prevConfig) && !triggersProfileTransform) {
        return respondJson({
          config: appConfig,
          chats,
          profileConfig,
          configRevision: computeFnv1aHex(JSON.stringify(appConfig)),
          unchanged: true,
        });
      }
      const prevHistory = configHistory;
      const prevChats = chats;
      const prevProfileConfig = profileConfig;
      pushConfigHistory(prevConfig);
      appConfig = nextConfig;
```

### `ADMIN-BE-02`: Sync `chats` & `profileConfig` in `POST /api/admin/config/rollback` & `/reset` (`src/core/apiEngine.ts:960-1000`)
- **File:** `src/core/apiEngine.ts` (`960-1000`)
- **BEFORE:**
```ts
      const prevConfig = appConfig;
      const prevHistory = configHistory;
      pushConfigHistory(prevConfig);
      appConfig = resolveGlobalAppConfig(targetEntry.config, GLOBAL_APP_CONFIG);
      const persistErr = await persistState(corsHeaders);
      if (persistErr) {
        appConfig = prevConfig;
        configHistory = prevHistory;
        return persistErr;
      }
      return respondJson({
        config: appConfig,
        restoredFromId: targetEntry.id,
        history: configHistory,
      });
    }
...
    if (method === 'POST' && pathname === '/api/admin/config/reset') {
      const prevConfig = appConfig;
      const prevHistory = configHistory;
      pushConfigHistory(prevConfig);
      appConfig = resolveGlobalAppConfig({}, GLOBAL_APP_CONFIG);
      const persistErr = await persistState(corsHeaders);
      if (persistErr) {
        appConfig = prevConfig;
        configHistory = prevHistory;
        return persistErr;
      }
      return respondJson({ config: appConfig });
    }
```
- **AFTER:**
  - Extract a helper `syncProfilesAfterConfigChange(prevConfig, nextConfig, prefetchedPayload)` inside `createApiEngine` so when `prevConfig.profiles` differs from `nextConfig.profiles` (or resets to `'default'`/`randomizeOnReload: true`), `chats` and `profileConfig` transform or restore `restoreDefaultChatProfiles(chats, CHAT_LIST)` atomically inside `rollback` & `reset` (with rollback of `chats` + `profileConfig` if `persistState` fails) and both endpoints return `{ config: appConfig, chats, profileConfig, configRevision, ... }`.

### `ADMIN-BE-04`: Validate Explicit Non-Integer `seed` & Sync Missed-Call `lastMsg` on Rename (`src/core/apiEngine.ts:1084-1095, 1220-1231`)
- **File:** `src/core/apiEngine.ts` (`1084-1095`)
- **BEFORE:**
```ts
      const prevChatState = { ...chat };
      if (nextName !== undefined) chat.name = nextName;
      if (nextUnread !== undefined) chat.isUnread = nextUnread;
      if (nextMuted !== undefined) chat.isMuted = nextMuted;
      if (nextBlueDot !== undefined) chat.hasBlueDot = nextBlueDot;
```
- **AFTER:**
```ts
      const prevChatState = { ...chat };
      if (nextName !== undefined) {
        chat.name = nextName;
        if (chat.isMissedCall) {
          chat.lastMsg = `You missed a call from ${nextName}.`;
        }
      }
      if (nextUnread !== undefined) chat.isUnread = nextUnread;
      if (nextMuted !== undefined) chat.isMuted = nextMuted;
      if (nextBlueDot !== undefined) chat.hasBlueDot = nextBlueDot;
```
- **File:** `src/core/apiEngine.ts` (`1220-1230`)
- **BEFORE:**
```ts
      const hasExplicitSeed =
        typeof body.seed === 'number' && Number.isFinite(body.seed);
```
- **AFTER:**
```ts
      if (
        body.seed !== undefined &&
        (typeof body.seed !== 'number' || !Number.isSafeInteger(body.seed))
      ) {
        return respondError(
          400,
          'Invalid seed. Expected a safe integer.',
          'INVALID_SEED'
        );
      }
      const hasExplicitSeed = typeof body.seed === 'number';
```

### `ADMIN-BE-05`: Keep External `fetchRandomUsers` Outside `withMutationLock` (`src/core/apiEngine.ts:578-656, 1855-1865`)
- Update `applyProfileTransform` to accept an optional `prefetchedPayload?: { ok: boolean; data?: unknown }` parameter and prefetch `fetchRandomUsers` outside `withMutationLock` whenever `POST /api/admin/chats/profiles`, `PATCH /api/admin/config`, or `POST /api/admin/config/rollback|reset` requires `mode === 'auto'`, so concurrent Task/Chat/Config writes never block behind external `randomuser.me` network calls.

### `ADMIN-BE-06`: Bounded String Lengths in `validateAppConfigPatch` (`src/App.Config.ts:690-995`)
- Add `MAX_SHORT_LABEL_LEN = 200` (`site.appName`, `popup.continueLabel`, `popup.cancelLabel`, `routing.triggerTargetMap` keys) and `MAX_SECTION_TEXT_LEN = 2000` (`validateTextSectionPatch` fields) returning `400 INVALID_APP_CONFIG` when exceeded.

---

## Phase 02 — Admin API Client Parity, Conflict Guard & Static Hardening

### `ADMIN-BE-07` + `ADMIN-UI-06` (`src/core/apiEngine.ts`, `admin/src/api.ts`, `admin/src/types.ts`, `admin/src/App.tsx`, `server.ts`)
1. **`src/core/apiEngine.ts`:** Accept optional `If-Match` / `baseConfigRevision` on `PATCH /api/admin/config`, `POST /api/admin/config/reset`, and `POST /api/admin/config/rollback`. If provided and `!== currentRevision`, return HTTP `409 CONFIG_REVISION_CONFLICT`.
2. **`admin/src/api.ts:209-301`:**
   - **BEFORE:** `connectAndSync` calls `/api/config` (`L217`) and `/api/chats` (`L227`).
   - **AFTER:** `connectAndSync` fetches `/api/admin/config` directly (alongside `/api/admin/health`, `/api/admin/schema`, `/api/admin/config/history`, `/api/admin/tasks`) and stores `configRevision` in `SyncedAdminSnapshot`; `saveConfigPatch`, `resetConfigToDefaults`, and `rollbackConfigSnapshot` send `If-Match` when `expectedRevision` is known; `fetchConfigHistory` stops swallowing errors silently (`AdminApiError` / connection errors surface visibly or propagate to alert state).
3. **`admin/src/App.tsx`:** Wrap mutation/sync error handling in a shared helper so any `401` / `403` invokes `handleDisconnect()` / clears `admin-v2-session` + sets `authGateError` and returns to `AuthGate`.
4. **`server.ts:253-282`:**
   - **BEFORE:** When `enableAdminStatic` is `false`, `/admin*` falls through to `app.get('*', ...)` (`L297`).
   - **AFTER:** Add explicit `else` branch:
     ```ts
     } else {
       app.use('/admin', (_req, res) => {
         res.status(404).type('text/plain').send('Admin UI is disabled');
       });
     }
     ```

### `ADMIN-UI-07` (`vite.config.ts:180-188`)
- **BEFORE:**
```ts
            const filePath =
              fs.existsSync(target) && fs.statSync(target).isFile()
                ? target
                : path.join(adminDistDir, 'index.html');
```
- **AFTER:**
```ts
            const hasFile = fs.existsSync(target) && fs.statSync(target).isFile();
            if (!hasFile && (rel.startsWith('assets/') || path.extname(rel) !== '')) {
              res.statusCode = 404;
              res.setHeader('Content-Type', 'text/plain; charset=utf-8');
              res.end('Asset not found');
              return;
            }
            const filePath = hasFile ? target : path.join(adminDistDir, 'index.html');
```

---

## Phase 03 — Admin UI State Safety, Validation, LiveData UX & `1440px` Preview Fidelity

### `ADMIN-UI-01` + `ADMIN-BE-02` UI Sync (`admin/src/App.tsx:332-660`)
- Track `lastSyncedConfig` alongside `draftConfig`, compute a clean minimal structural diff `buildConfigPatchDiff(lastSyncedConfig, draftConfig)` for `Save Changes` so **all edited sections** are saved together without losing edits made in previous sections; clear only saved sections / update `lastSyncedConfig` + `chats` + `profileConfig` + `configRevision` from `res`.
- Aggregate `jsonInspectorDirty` + `liveDataDirty` into `hasUnsavedChanges` shown in `TopBar` and guarded via `window.addEventListener('beforeunload', ...)`.

### `ADMIN-UI-02` (`admin/src/components/JsonInspectorSection.tsx:18-80`)
- Parse `rawText` on edit; show live inline syntax/object validation bar + pass `invalid={Boolean(syntaxError)}` & `aria-invalid` to `<Textarea>`; notify `App.tsx` of JSON dirty/error state; only sync `rawText` from `draftConfig` when JSON draft is not manually diverged (or on explicit `Reset to Current Config` / successful save); disable `Apply & Save JSON` when invalid JSON or unchanged (`rawText.trim() === JSON.stringify(draftConfig, null, 2).trim()`).

### `ADMIN-UI-03` (`admin/src/components/ConfigSection.tsx:181-417`)
- Enforce exact numeric range rules matching `App.Config.ts`:
  - `apiTimeoutMs`: integer in `500..60000`
  - `*DelayMs`: integer in `0..120000`
  - `defaultChatId`: positive safe integer `>= 1`
  Show inline range message (`aria-invalid="true"`) and register `onJsonErrorChangeRef.current?.(pathStr, true)` so `Save Changes` stays disabled on out-of-range numbers.
- If user adds a mapping row (`Add Mapping`), mark/validate blank key cleanly or allow explicit delete, and render unknown persisted value `<option>` fallback in `enumOpts` `<Select>`.

### `ADMIN-UI-04` (`admin/src/components/LivePreviewPane.tsx:33-98`)
- Measure preview container body width via `ResizeObserver` (`containerWidth`); when `viewport === 'desktop'` (`1440px`), compute `scale = Math.min(1, containerWidth / 1440)` and render a `width: 1440px`, `height: containerHeight / scale` frame scaled via `transform: scale(${scale}); transformOrigin: 'top left'` inside an outer wrapper of size `1440 * scale` × `containerHeight`, ensuring the Public Messenger genuinely renders its 3-column desktop view!

### `ADMIN-UI-05` (`admin/src/components/LiveDataSection.tsx:215-515`)
- In `handleProfilesSubmit`, if `trimmedSeed !== ''` and `(!Number.isFinite(parsedSeed) || !Number.isSafeInteger(parsedSeed))`, call `onValidationError?.('Seed must be a safe whole integer.')` and abort submit.
- In `Messages` tab, disable `Send Message` + render placeholder `<option value="">No chats available</option>` when `chats.length === 0`.
- Show subtle modified badge/border on edited chat names (`draftName !== chat.name`) & edited tasks, toggle row `Save` button `variant` (`primary` when modified, `secondary` when unchanged), and report unsaved row count to `App.tsx`.

---

## Phase 04 — Docs, `MEMORY.md` & Regression Parity (`ADOC-01`–`05`)
- Update `MEMORY.md` (`7` SQL tables, `403 ADMIN_ONLY` public writes, exact `/api/admin/health` & `/api/admin/config` fields), `project/architecture/server-and-api.md`, `docs/api/http-and-edge-api.md`, `docs/reference/configuration.md` (`11` shared popup controls), `docs/guides/cloudflare-deployment.md` (`sessionStorage`), and `docs/development/testing.md`.
