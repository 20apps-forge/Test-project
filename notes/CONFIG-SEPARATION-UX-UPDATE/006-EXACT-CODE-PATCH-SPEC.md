# 006 — Exact Code Patch Specification (`CONFIG-SEPARATION-UX-UPDATE`)

- **Baseline Reference:** [`../BASELINE/57_POST_ADMIN_SIDEBAR_DROPDOWN_PRE_CONFIG_REORG_BASELINE_FREEZE.md`](../BASELINE/57_POST_ADMIN_SIDEBAR_DROPDOWN_PRE_CONFIG_REORG_BASELINE_FREEZE.md) (`Baseline 57`)
- **Rule:** All `BEFORE` blocks below are verified verbatim against live disk files at `Baseline 57`. Execute strictly phase-by-phase in order **`Phase 01 -> Phase 02 -> Phase 03 -> Phase 04`**.

---

## Phase 01 — Core Schema, Mixed-Type `entryPopup` Validator & Manifest Sync

### 1.1 `/src/components/entryPages/ChatsPage/page.config.tsx`
- **Lines `9–15`, `63–70`, `100–141` (`BEFORE`):**
```ts
export interface ChatsEntryPopupConfig {
  brandTitle: string;
  message: string;
  acceptLabel: string;
  ignoreLabel: string;
  closeAriaLabel: string;
}
...
  entryPopup: {
    brandTitle: 'facebook.',
    message:
      'Welcome to Messenger Workspace. Continue to the Support Center to browse help topics, or ignore to keep chatting.',
    acceptLabel: 'Accept',
    ignoreLabel: 'Ignore',
    closeAriaLabel: 'Close popup',
  },
...
  safe.entryPopup = mergeTextSection(safe.entryPopup, override.entryPopup);
```
- **Patch (`AFTER`):**
  1. Add `enabled: boolean; autoShowOnEntry: boolean; autoShowDelayMs: number;` to `ChatsEntryPopupConfig` and set defaults `{ enabled: true, autoShowOnEntry: true, autoShowDelayMs: 2500 }` in `CHATS_PAGE_CONFIG.entryPopup`.
  2. Replace `mergeTextSection(safe.entryPopup, ...)` with pure-JSON `mergeEntryPopupSection(safe.entryPopup, override.entryPopup)`: merges boolean `enabled` & `autoShowOnEntry`, bounded finite integer `autoShowDelayMs` (`0 <= v <= 120000`), and trimmed non-empty strings.
  3. Zero imports / JSX / DOM references (preserves `pageConfig.test.ts` pure-JSON invariant!).

### 1.2 `/src/components/entryPages/InstagramEntryPage/page.config.tsx`
- **Lines `9–14`, `46–52`, `89–109` (`BEFORE`):**
```ts
export interface InstagramEntryPopupConfig {
  brandTitle: string;
  message: string;
  acceptLabel: string;
  ignoreLabel: string;
}
...
  entryPopup: {
    brandTitle: 'Instagram',
    message:
      'Continue to review Direct Messaging notifications, account support options, and conversation settings.',
    acceptLabel: 'Accept',
    ignoreLabel: 'Ignore',
  },
...
  safe.entryPopup = mergeTextSection(safe.entryPopup, override.entryPopup);
```
- **Patch (`AFTER`):**
  1. Add `enabled: boolean; autoShowOnEntry: boolean; autoShowDelayMs: number;` to `InstagramEntryPopupConfig` and `{ enabled: true, autoShowOnEntry: true, autoShowDelayMs: 2500 }` in `INSTAGRAM_PAGE_CONFIG.entryPopup`.
  2. Add pure-JSON `mergeEntryPopupSection(safe.entryPopup, override.entryPopup)`.

### 1.3 `/src/pages/entry/ChatsPage/page.manifest.json` & `/src/pages/entry/InstagramEntryPage/page.manifest.json` + Codegen
- **Patch (`AFTER`):** Add `"enabled": true, "autoShowOnEntry": true, "autoShowDelayMs": 2500` inside `config.entryPopup` of both manifests, then run `npm run pages:sync` to regenerate `/src/generated/pages.manifest.gen.ts`.

### 1.4 `/src/App.Config.ts`
- **Lines `895–921` (`BEFORE`):**
```ts
    if (pageId === ENTRY_PAGE_IDS.chats) {
      const res = validateSimpleSectionsPage(
        rawPage,
        {
          entryPopup: CHATS_PAGE_CONFIG.entryPopup,
          topNav: CHATS_PAGE_CONFIG.topNav,
          sidebar: CHATS_PAGE_CONFIG.sidebar,
          chatArea: CHATS_PAGE_CONFIG.chatArea,
          infoPanel: CHATS_PAGE_CONFIG.infoPanel,
        },
        pageId
      );
      if (!res.ok) return res;
      pagesPatch[ENTRY_PAGE_IDS.chats] = res.patch;
    } else if (pageId === ENTRY_PAGE_IDS.instagram) {
      const res = validateSimpleSectionsPage(
        rawPage,
        {
          entryPopup: INSTAGRAM_PAGE_CONFIG.entryPopup,
          inbox: INSTAGRAM_PAGE_CONFIG.inbox,
          thread: INSTAGRAM_PAGE_CONFIG.thread,
        },
        pageId
      );
      if (!res.ok) return res;
      pagesPatch[ENTRY_PAGE_IDS.instagram] = res.patch;
```
- **Patch (`AFTER`):**
  - Add `validateEntryPopupPatch(rawSection, baseSection, pathPrefix)` that enforces:
    - Unknown / forbidden keys rejected
    - `enabled` (`boolean`), `autoShowOnEntry` (`boolean`), `autoShowDelayMs` (`number` finite `0..120000`, stored `Math.trunc`)
    - String keys (`brandTitle`, `message`, `acceptLabel`, `ignoreLabel`, `closeAriaLabel`) remain non-empty trimmed strings.
  - Extract `entryPopup` from `rawPage` cleanly before delegating remaining sections (`topNav`/`sidebar`/`chatArea`/`infoPanel` and `inbox`/`thread`) to `validateSimpleSectionsPage(...)`, merging `entryPopup` back into `res.patch` without losing section validation for unknown keys or prototype keys.
- **Tests (`src/App.Config.test.ts` & `src/components/pageConfig.test.ts`):** Verify valid mixed `entryPopup` patches, reject out-of-range delays / wrong primitive types, preserve strict rejection of dead keys, and verify 1:1 manifest parity.

---

## Phase 02 — Entry Pages Per-Page Timed Auto-Popup Wiring

### 2.1 `/src/pages/entry/ChatsPage/Page.tsx`
- **Lines `107–136` (`BEFORE`):**
```tsx
  useEffect(() => {
    if (
      disableAutoPopup ||
      !popupConfig.enabled ||
      !popupConfig.autoShowOnEntry
    ) {
      setIsTimedPopupOpen(false);
      return;
    }
    if (hasHandledTimedPopupRef.current || isTimedPopupOpen) {
      return;
    }

    const delayMs = Math.max(0, popupConfig.autoShowDelayMs);
    const timerId = window.setTimeout(() => {
      if (!hasHandledTimedPopupRef.current) {
        setIsTimedPopupOpen(true);
      }
    }, delayMs);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [
    disableAutoPopup,
    popupConfig.enabled,
    popupConfig.autoShowOnEntry,
    popupConfig.autoShowDelayMs,
    isTimedPopupOpen,
  ]);
```
- **Patch (`AFTER`):**
```tsx
  const entryPopupEnabled =
    pageConfig.entryPopup.enabled ?? popupConfig.enabled;
  const entryAutoShowOnEntry =
    pageConfig.entryPopup.autoShowOnEntry ?? popupConfig.autoShowOnEntry;
  const entryAutoShowDelayMs =
    pageConfig.entryPopup.autoShowDelayMs ?? popupConfig.autoShowDelayMs;

  useEffect(() => {
    if (disableAutoPopup || !entryPopupEnabled || !entryAutoShowOnEntry) {
      setIsTimedPopupOpen(false);
      return;
    }
    if (hasHandledTimedPopupRef.current || isTimedPopupOpen) {
      return;
    }

    const delayMs = Math.max(0, entryAutoShowDelayMs);
    const timerId = window.setTimeout(() => {
      if (!hasHandledTimedPopupRef.current) {
        setIsTimedPopupOpen(true);
      }
    }, delayMs);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [
    disableAutoPopup,
    entryPopupEnabled,
    entryAutoShowOnEntry,
    entryAutoShowDelayMs,
    isTimedPopupOpen,
  ]);
```

### 2.2 `/src/pages/entry/InstagramEntryPage/Page.tsx`
- **Lines `63–90` (`BEFORE`):** Identical timed popup `useEffect` reading `popupConfig.enabled`, `popupConfig.autoShowOnEntry`, and `popupConfig.autoShowDelayMs`.
- **Patch (`AFTER`):** Apply the identical per-page `pageConfig.entryPopup` resolution (`entryPopupEnabled`, `entryAutoShowOnEntry`, `entryAutoShowDelayMs`) so `InstagramEntryPage` auto-popup runs independently from `ChatsPage`.

---

## Phase 03 — Admin Control Center V2 UX Separation

### 3.1 `/admin/src/types.ts`
- **Lines `90–96` (`BEFORE`):**
```ts
export type AdminSection =
  | 'overview'
  | 'global'
  | `page:${string}`
  | 'live-data'
  | 'history'
  | 'json-inspector';
```
- **Patch (`AFTER`):** Add `| 'messaging'` cleanly to `AdminSection`.

### 3.2 `/admin/src/components/Sidebar.tsx`
- **Lines `60–66`, `178–180`, `229–231`, `285–325` (`BEFORE`):**
  `system` holds `2` items (`overview`, `global`).
- **Patch (`AFTER`):**
  1. Include `activeSection === 'messaging'` in `openGroups.system`, `lastAutoExpandedRef` target group check, and `systemActive`.
  2. Update `System` badge count `2` -> `3` and add the 3rd submenu button (`activeSection === 'messaging'`, icon `MessageSquareCode` or `SlidersHorizontal` / `Users`, label **`Chat & Profile Defaults`**) inside `id="sidebar-group-system"`.

### 3.3 `/admin/src/App.tsx`
- **Lines `46–52`, `373–390`, `463–471`, `514–537` (`BEFORE`):**
  - `STATIC_SECTIONS` includes `'overview'`, `'global'`, `'live-data'`, `'history'`, `'json-inspector'`.
  - `globalSections` passes all top-level keys (`site`, `routing`, `popup`, `profiles`) straight to `ConfigSection`.
- **Patch (`AFTER`):**
  1. Add `'messaging'` to `STATIC_SECTIONS`.
  2. Set `showConfigActions = activeSection === 'global' || activeSection === 'messaging' || activeSection.startsWith('page:');`.
  3. Add `else if (activeSection === 'messaging') { sectionTitle = 'Chat & Profile Defaults'; }`.
  4. Derive clean scoped view objects + targeted save patches:
     - **For `'global'` (`Global App Config`):**
       - View `targetObj`:
         ```ts
         const globalTargetObj = draftConfig
           ? {
               site: { appName: draftConfig.site?.appName ?? '' },
               routing: draftConfig.routing || {},
               entryRedirectPopup: {
                 enabled: draftConfig.popup?.enabled ?? true,
                 continueLabel: draftConfig.popup?.continueLabel ?? 'Continue',
                 showTargetSelector: draftConfig.popup?.showTargetSelector ?? true,
               },
             }
           : {};
         ```
         *(Wait — or keep key name `popup` with filtered keys `{ enabled, continueLabel, showTargetSelector }` + label mapping in `ConfigSection` `formatConfigLabel` / card header so `onUpdatePath(['popup', key], val)` mutates `draftConfig.popup[key]` directly without path remapping! Filtering `popup` to `{ enabled, continueLabel, showTargetSelector }` keeps `onUpdatePath` paths `['site', 'appName']`, `['routing', ...]`, `['popup', ...]` 100% native!)*
       - Save patch on `'global'`:
         ```ts
         void handleSaveConfigPatch({
           site: { appName: draftConfig?.site?.appName },
           routing: draftConfig?.routing || {},
           popup: {
             enabled: draftConfig?.popup?.enabled,
             continueLabel: draftConfig?.popup?.continueLabel,
             showTargetSelector: draftConfig?.popup?.showTargetSelector,
           },
         });
         ```
     - **For `'messaging'` (`Chat & Profile Defaults`):**
       - View `targetObj`:
         ```ts
         const messagingTargetObj = draftConfig
           ? {
               site: { defaultChatId: draftConfig.site?.defaultChatId ?? 4 },
               profiles: draftConfig.profiles || {},
             }
           : {};
         ```
         *(Uses native paths `['site', 'defaultChatId']` and `['profiles', ...]` so `getEnumOptions('profiles.defaultMode')` & `getEnumOptions('profiles.defaultScope')` continue matching automatically in `ConfigSection.tsx`!)*
       - Save patch on `'messaging'`:
         ```ts
         void handleSaveConfigPatch({
           site: { defaultChatId: draftConfig?.site?.defaultChatId },
           profiles: draftConfig?.profiles || {},
         });
         ```
  5. Rebuild `/admin/dist/*` via `npm run build:admin`.

---

## Phase 04 — Regression Tests, Docs Sync & `Baseline 58` Freeze

- **Targets:**
  - `/scripts/adminApp.test.ts`: Assert `'messaging'` nav entry (`Chat & Profile Defaults`) in `Sidebar.tsx`, separation of `'global'` vs `'messaging'` fields/patches in `admin/src/App.tsx`, and built `admin/dist/` asset sync.
  - `/docs/reference/configuration.md` & `/project/changelog/phase-and-update-logs.md` & `/MEMORY.md`: Document per-page `entryPopup` timing flags + separated Admin `Global App Config` vs `Chat & Profile Defaults`.
  - Freeze `/notes/BASELINE/58_POST_CONFIG_SEPARATION_UX_BASELINE_FREEZE.md` after passing the full verification gate.
