# 006 — Exact Verbatim Code Patch Specification (`USER-PORTAL-AND-ADMIN-CONFIG-SYNC-UPDATE`)

- **Baseline Freeze:** `Baseline 63` (`notes/BASELINE/63_USER_PORTAL_ADMIN_CONFIG_SYNC_BASELINE_FREEZE.md`)
- **Rule:** Every `BEFORE` snippet below is copied verbatim from current source code at `Baseline 63`. Implement Phase 01 first, verify completely, then implement Phase 02.

---

## PHASE 01 — Core Config, Popup & Routing Sync (`SYNC-01`, `SYNC-02`, `SYNC-03`, `SYNC-05`, `SYNC-08`)

### Patch 1.1 (`SYNC-01`) — `src/pages/entry/ChatsPage/Page.tsx` (Lines 70–75)
- **BEFORE:**
```ts
export function resolveTimedEntryPopupSettings(
  entryPopup:
    | Partial<
        Pick<
          ChatsEntryPopupConfig,
          'enabled' | 'autoShowOnEntry' | 'autoShowDelayMs'
        >
      >
    | undefined,
  popupConfig: PopupConfig
): { enabled: boolean; autoShowOnEntry: boolean; autoShowDelayMs: number } {
  const enabled = entryPopup?.enabled ?? popupConfig.enabled;
```
- **AFTER:**
```ts
export function resolveTimedEntryPopupSettings(
  entryPopup:
    | Partial<
        Pick<
          ChatsEntryPopupConfig,
          'enabled' | 'autoShowOnEntry' | 'autoShowDelayMs'
        >
      >
    | undefined,
  popupConfig: PopupConfig
): { enabled: boolean; autoShowOnEntry: boolean; autoShowDelayMs: number } {
  const enabled = popupConfig.enabled && (entryPopup?.enabled ?? true);
```

---

### Patch 1.2 (`SYNC-01` & `SYNC-03`) — `src/pages/entry/InstagramEntryPage/Page.tsx` (Lines 72–76 & 181–188)
- **BEFORE (`lines 72–76`):**
```ts
  popupConfig: PopupConfig
): { enabled: boolean; autoShowOnEntry: boolean; autoShowDelayMs: number } {
  const enabled = entryPopup?.enabled ?? popupConfig.enabled;
```
- **AFTER:**
```ts
  popupConfig: PopupConfig
): { enabled: boolean; autoShowOnEntry: boolean; autoShowDelayMs: number } {
  const enabled = popupConfig.enabled && (entryPopup?.enabled ?? true);
```
- **Note on `lines 182–186`:** `if (onAcceptTimedEntryPopup) { onAcceptTimedEntryPopup(); return; }` already delegates to `App.tsx` in the full app; standalone fallback `onOpenEntryPopup?.('manual')` can be aligned with `ChatsPage` (`Page.tsx:186`) so both Entry Pages behave identically when mounted standalone.

---

### Patch 1.3 (`SYNC-02`) — `src/components/entryPages/ChatsPage/layout/TopNav.tsx` (Lines 113–120)
- **BEFORE:**
```tsx
          badgeCount={notificationsCount}
          aria-label={
            notificationsCount > 0
              ? `Notifications, ${notificationsCount} unread`
              : config.notificationsLabel
          }
          onClick={onNotificationsClick}
```
- **AFTER:**
```tsx
          badgeCount={notificationsCount}
          aria-label={
            notificationsCount > 0
              ? `${config.notificationsLabel}, ${notificationsCount} unread`
              : config.notificationsLabel
          }
          onClick={onNotificationsClick}
```

---

### Patch 1.4 (`SYNC-03`) — `src/App.tsx` (Lines 676–683)
- **BEFORE:**
```tsx
          onAcceptTimedEntryPopup={() => {
            hasAutoRoutedRef.current = true;
            dispatch({
              type: 'SET_TRG_PAGE',
              trgPageId: resolveTargetByTrigger('manual', appConfig.routing),
            });
            dispatch({ type: 'SET_VIEW', view: 'support' });
          }}
```
- **AFTER:**
```tsx
          onAcceptTimedEntryPopup={() => {
            hasAutoRoutedRef.current = true;
            dispatch({
              type: 'SET_TRG_PAGE',
              trgPageId: appConfig.routing.activeTrgPageId,
            });
            dispatch({ type: 'SET_VIEW', view: 'support' });
          }}
```

---

### Patch 1.5 (`SYNC-05`) — `src/core/apiEngine.ts` (Lines 1046–1065 & 2094–2108)
- **BEFORE (`lines 1046–1065`):**
```ts
      if (patchedProfiles) {
        hasAppliedInitialConfiguredProfiles = true;
        if (
          !appConfig.profiles.randomizeOnReload &&
          (patchedProfiles.defaultMode !== undefined ||
            patchedProfiles.defaultScope !== undefined)
        ) {
          const transformed = await applyProfileTransform(
            appConfig.profiles.defaultMode,
            appConfig.profiles.defaultScope,
            undefined,
            routeContext?.prefetchedRandomUsers
          );
          chats = transformed.nextChats;
          profileConfig = transformed.nextProfileConfig;
        } else if (patchedProfiles.randomizeOnReload === true) {
          chats = restoreDefaultChatProfiles(chats, CHAT_LIST);
          profileConfig = createDefaultProfileConfig();
        }
      }
```
- **AFTER:**
```ts
      if (patchedProfiles) {
        hasAppliedInitialConfiguredProfiles = true;
        if (
          !appConfig.profiles.randomizeOnReload &&
          (patchedProfiles.defaultMode !== undefined ||
            patchedProfiles.defaultScope !== undefined ||
            patchedProfiles.randomizeOnReload === false)
        ) {
          const transformed = await applyProfileTransform(
            appConfig.profiles.defaultMode,
            appConfig.profiles.defaultScope,
            undefined,
            routeContext?.prefetchedRandomUsers
          );
          chats = transformed.nextChats;
          profileConfig = transformed.nextProfileConfig;
        } else if (patchedProfiles.randomizeOnReload === true) {
          chats = restoreDefaultChatProfiles(chats, CHAT_LIST);
          profileConfig = createDefaultProfileConfig();
        }
      }
```
- **BEFORE (`lines 2094–2108`):**
```ts
            } else if (method === 'PATCH' && pathname === '/api/admin/config') {
              const validation = validateAppConfigPatch(rawBody);
              if (
                validation.ok &&
                validation.patch.profiles &&
                validation.patch.profiles.defaultMode === 'auto' &&
                validation.patch.profiles.randomizeOnReload !== true
              ) {
                prefetchedRandomUsersScope =
                  validation.patch.profiles.defaultScope ??
                  appConfig.profiles.defaultScope;
                prefetchedRandomUsers = await prefetchAutoProfilesOutsideLock(
                  prefetchedRandomUsersScope
                );
              }
```
- **AFTER:**
```ts
            } else if (method === 'PATCH' && pathname === '/api/admin/config') {
              const validation = validateAppConfigPatch(rawBody);
              if (validation.ok && validation.patch.profiles) {
                const nextMode =
                  validation.patch.profiles.defaultMode ??
                  appConfig.profiles.defaultMode;
                const nextRandomize =
                  validation.patch.profiles.randomizeOnReload ??
                  appConfig.profiles.randomizeOnReload;
                const triggersProfileSync =
                  validation.patch.profiles.defaultMode !== undefined ||
                  validation.patch.profiles.defaultScope !== undefined ||
                  validation.patch.profiles.randomizeOnReload === false;
                if (nextMode === 'auto' && !nextRandomize && triggersProfileSync) {
                  prefetchedRandomUsersScope =
                    validation.patch.profiles.defaultScope ??
                    appConfig.profiles.defaultScope;
                  prefetchedRandomUsers = await prefetchAutoProfilesOutsideLock(
                    prefetchedRandomUsersScope
                  );
                }
              }
```

---

### Patch 1.6 (`SYNC-08`) — `windowsLight` `bottomBarNotice.enabled` + `allowEscapeClose`
1. **`src/pages/trg/windowsLight/page.manifest.json` (`lines 62–65`):**
   - **BEFORE:**
   ```json
    "bottomBarNotice": {
      "noticeText": "Notice: Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
      "alertNoticeText": "Alert: Immediate Attention Required"
    },
   ```
   - **AFTER:**
   ```json
    "bottomBarNotice": {
      "enabled": true,
      "noticeText": "Notice: Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
      "alertNoticeText": "Alert: Immediate Attention Required"
    },
   ```
2. **`src/components/trgpages/windowsLight/page.config.tsx` (`lines 42–45`, `105–109`, `202–205`):**
   - Add `enabled: boolean;` to `WindowsLightBottomBarConfig` and `enabled: true,` to `WINDOWS_LIGHT_PAGE_CONFIG.bottomBarNotice`.
   - Replace `mergeTextSection(safe.bottomBarNotice, override.bottomBarNotice)` with `mergeMixedSection(safe.bottomBarNotice, override.bottomBarNotice)` (and remove now-unused `mergeTextSection` helper if no longer referenced).
3. **`src/pages/trg/windowsLight/Page.tsx` (`lines 358–421`):**
   - Pass `allowEscapeClose={dismissPolicy.allowEscapeClose && !isMainDialogOpen}` to `TopBannerTrgPopup` and `FloatingCardNoticeModel` (with `TopBannerTrgPopup` closing before `FloatingCardNoticeModel`, or closing both cleanly when main dialog is closed).
   - Change `<BottomBarNoticeModel isOpen={true} config={pageConfig.bottomBarNotice} />` to `<BottomBarNoticeModel isOpen={pageConfig.bottomBarNotice.enabled} config={pageConfig.bottomBarNotice} />`.
4. **`src/components/trgpages/windowsLight/trgPopup.tsx` & `sections/NoticeModels.tsx`:**
   - Add optional `allowEscapeClose?: boolean` prop to `TopBannerTrgPopupProps` and `FloatingCardNoticeModelProps` and register a `keydown` `'Escape'` `useEffect` listener when `isOpen && allowEscapeClose && onClose`.
5. **Run `npm run pages:sync`** to regenerate `src/generated/pages.manifest.gen.ts` (bringing total synced config leaf keys from `105` to `106`).

---

## PHASE 02 — Admin UX, Page-Aware Preview & Validation Sync (`SYNC-04`, `SYNC-06`, `SYNC-07`, `SYNC-09`)

### Patch 2.1 (`SYNC-09` Backend) — `src/core/apiEngine.ts` (Lines 1011–1018)
- **BEFORE:**
```ts
      const validation = validateAppConfigPatch(payload);
      if (!validation.ok) {
        return respondError(400, validation.error, 'INVALID_APP_CONFIG');
      }
      const revisionConflictErr = checkConfigRevisionConflict();
```
- **AFTER:**
```ts
      const validation = validateAppConfigPatch(payload);
      if (!validation.ok) {
        return respondError(400, validation.error, 'INVALID_APP_CONFIG');
      }
      if (
        validation.patch.site?.defaultChatId !== undefined &&
        !chats.some((c) => c.id === validation.patch.site!.defaultChatId)
      ) {
        return respondError(
          400,
          `Referenced site.defaultChatId (${validation.patch.site.defaultChatId}) does not exist in chats`,
          'INVALID_APP_CONFIG'
        );
      }
      const revisionConflictErr = checkConfigRevisionConflict();
```

---

### Patch 2.2 (`SYNC-09` Admin UI) — `admin/src/components/ConfigSection.tsx` & `admin/src/App.tsx`
- Pass `chats?: AdminChat[]` into `ConfigSectionProps` and `SettingControlProps` (provided from `admin/src/App.tsx` on `messaging-defaults`).
- Inside `SettingControl` (`ConfigSection.tsx`), when `pathStr === 'site.defaultChatId'` and `chats && chats.length > 0`, render a compact `<Select>` listing each chat (`#${chat.id} — ${chat.name}`) calling `onUpdatePath(pathParts, Number(e.target.value))`. If the current value isn't in `chats`, include a fallback option so it stays visible until changed.

---

### Patch 2.3 (`SYNC-04`) — `admin/src/components/LiveDataSection.tsx` & `admin/src/App.tsx`
- Add optional props to `LiveDataSectionProps`:
  ```ts
  randomizeOnReload?: boolean;
  profileDefaultMode?: 'default' | 'auto' | 'builtin';
  onOpenProfileDefaults?: () => void;
  ```
- In `admin/src/App.tsx`, pass:
  ```tsx
  randomizeOnReload={Boolean(draftConfig?.profiles?.randomizeOnReload)}
  profileDefaultMode={draftConfig?.profiles?.defaultMode || 'auto'}
  onOpenProfileDefaults={() => setActiveSection('messaging-defaults')}
  ```
- In `LiveDataSection.tsx` (`tab === 'chats'`, directly above the `USA Girls Profiles` `<Card>`), when `randomizeOnReload && profileDefaultMode !== 'default'`, render a compact zero-radius warning bar using existing `Card` / `Badge` / `Button` (`--ui-warn-soft`, `--ui-warn`):
  > "Reload randomization is active (`randomizeOnReload: true`). Custom chat names and seeded profiles are overwritten client-side on User Portal reload." + compact `[Open Profile Defaults]` button.

---

### Patch 2.4 (`SYNC-06`) — `admin/src/components/LivePreviewPane.tsx` & `admin/src/App.tsx`
- Add `activeSection?: string` and `schema?: AdminSchema | null` props to `LivePreviewPaneProps` (`admin/src/App.tsx:1094-1100`).
- Add helper `resolveSectionPreviewQuery(activeSection, schema)` returning:
  - `page:<entryId>` -> `entry=${encodeURIComponent(entryId)}`
  - `page:<trgId>` -> `view=support&trg=${encodeURIComponent(firstRouteId)}` (e.g. `support-help` for `support-center`, `windows-light` for `windows-light-page`)
  - default -> `''` (Global root `/`)
- Add compact `<Select compact autoWidth aria-label="Preview route">` in `LivePreviewPane` header with `auto` (`Auto: <current label>`), `root` (`Global Default (/)`), plus each installed Entry and Target route, and build `previewUrl = `${base}/${query ? `?${query}&` : '?'}_preview_ts=${previewNonce}``.

---

### Patch 2.5 (`SYNC-07`) — `admin/src/components/JsonInspectorSection.tsx` (Lines 16–40 & 178–190)
- Extend `stripSchemaVersion` (or add `stripDisplayOnlyKeys`) so the formatted baseline JSON in `JsonInspectorSection` omits deprecated legacy `popup.autoShowOnEntry` and `popup.autoShowDelayMs` (matching `Global App Config` form).
- If the user pastes `popup.autoShowOnEntry` or `popup.autoShowDelayMs` into the raw editor, display a compact warning banner noting that entry popup timing is controlled per-page under `pages.<entryPageId>.entryPopup` and strip those dead keys cleanly before applying or warn clearly.
