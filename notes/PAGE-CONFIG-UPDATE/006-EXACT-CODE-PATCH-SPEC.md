# 006 — Exact Code Patch Specification (`Baseline 06` Verified)

Authoritative blueprint for every `page.config.tsx` schema, root `src/App.Config.ts` link, validator contract, and non-breaking optional prop wiring.

---

## 1. Exact Target Paths (Matching Project Layout)

| Page Unique ID | Orchestrator | New File Path | Barrel Export Update |
| :--- | :--- | :--- | :--- |
| `'facebook-messenger'` (`ENTRY_PAGE_IDS.chats`) | `src/entryPages/ChatsPage.tsx` | `src/components/entryPages/ChatsPage/page.config.tsx` | `src/components/entryPages/ChatsPage/index.ts` |
| `'instagram-direct'` (`ENTRY_PAGE_IDS.instagram`) | `src/entryPages/InstagramEntryPage.tsx` | `src/components/entryPages/InstagramEntryPage/page.config.tsx` | `src/components/entryPages/InstagramEntryPage/index.ts` |
| `'workspace-control'` (`ENTRY_PAGE_IDS.workspace`) | `src/entryPages/WorkspacePage.tsx` | `src/components/entryPages/WorkspacePage/page.config.tsx` | `src/components/entryPages/WorkspacePage/index.ts` |
| `'support-center'` (`TRG_PAGE_IDS.support`) | `src/trgpages/SupportPage.tsx` | `src/components/trgpages/SupportPage/page.config.tsx` | `src/components/trgpages/SupportPage/index.ts` |
| `'windows-light-page'` (`TRG_PAGE_IDS.windowsLight`) | `src/trgpages/windowsLight.tsx` | `src/components/trgpages/windowsLight/page.config.tsx` | `src/components/trgpages/windowsLight/index.ts` |

> **Zero-JSX Rule:** Every `page.config.tsx` MUST export only TypeScript interfaces, `const` config objects, and pure merge/resolver functions — **zero JSX, zero React/DOM/CSS imports** so `apiEngine.ts` + Cloudflare Worker bundling stays clean.

---

## 2. Exact Per-Page Config Schemas & Verbatim 1:1 Defaults (Phase 01)

### A. `ChatsPage` (`src/components/entryPages/ChatsPage/page.config.tsx`)
Captures verbatim strings verified in `entryPopup.tsx`, `TopNav.tsx`, `ChatSidebar.tsx`, `ChatArea.tsx`, `ChatComposer.tsx`, `ChatInfoPanel.tsx`:
```ts
export interface ChatsPageConfig {
  pageId: 'facebook-messenger';
  entryPopup: {
    brandTitle: string;
    message: string;
    acceptLabel: string;
    ignoreLabel: string;
    closeAriaLabel: string;
  };
  topNav: {
    searchPlaceholder: string;
    notificationsLabel: string;
  };
  sidebar: {
    title: string;
    searchPlaceholder: string;
    emptyFilterMessage: string;
    resetFiltersLabel: string;
  };
  chatArea: {
    emptySelectionMessage: string;
    inChatSearchPlaceholder: string;
    emptyInChatSearchMessage: string;
    dismissErrorLabel: string;
  };
  composer: {
    placeholder: string;
    sendAriaLabel: string;
    likeAriaLabel: string;
  };
  infoPanel: {
    profileLabel: string;
    muteLabel: string;
    mutedLabel: string;
    searchLabel: string;
    themeAccentText: string;
    emptyMediaText: string;
    openSupportLabel: string;
  };
}
```
Exact defaults: `brandTitle: 'facebook.'`, `acceptLabel: 'Accept'`, `ignoreLabel: 'Ignore'`, `sidebar.title: 'Chats'`, `composer.placeholder: 'Aa'`, `infoPanel.openSupportLabel: 'Open Support Center'`, etc.

### B. `InstagramEntryPage` (`src/components/entryPages/InstagramEntryPage/page.config.tsx`)
Captures verbatim strings verified in `InstagramEntryPage/entryPopup.tsx` and `src/entryPages/InstagramEntryPage.tsx`:
```ts
export interface InstagramPageConfig {
  pageId: 'instagram-direct';
  entryPopup: {
    brandTitle: string;
    message: string;
    acceptLabel: string;
    ignoreLabel: string;
  };
  inbox: {
    title: string;
    searchPlaceholder: string;
    supportButtonLabel: string;
    emptySearchMessage: string;
    resetSearchLabel: string;
  };
  thread: {
    supportCenterLabel: string;
    emptySelectionMessage: string;
    composerPlaceholder: string;
    sendLabel: string;
    inactiveSubtitle: string;
    activeSubtitle: string;
  };
}
```

### C. `WorkspacePage` (`src/components/entryPages/WorkspacePage/page.config.tsx`)
Captures verbatim strings verified in `WorkspacePage/entryPopup.tsx` and `src/entryPages/WorkspacePage.tsx`:
```ts
export interface WorkspacePageConfig {
  pageId: 'workspace-control';
  entryPopup: {
    brandTitle: string;
    message: string;
    acceptLabel: string;
    ignoreLabel: string;
  };
  header: {
    title: string;
    subtitle: string;
    backToChatsLabel: string;
  };
  sections: {
    runnerTitle: string;
    triggerPopupLabel: string;
    openSupportLabel: string;
    runtimeConfigTitle: string;
    runtimeSaveNotice: string;
    saveRuntimeConfigLabel: string;
    profilesTitle: string;
    taskPlaceholder: string;
    addTaskLabel: string;
  };
}
```

### D. `SupportPage` (`src/components/trgpages/SupportPage/page.config.tsx`)
Centralizes `SUPPORT_TRG_POPUPS` verbatim from `SupportPage/trgPopup.tsx:18-38` plus `SupportPage.tsx` headings/labels:
```ts
export interface SupportPopupCopy {
  id: 'support-notice' | 'ticket-confirm';
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
}

export interface SupportPageConfig {
  pageId: 'support-center';
  trgPopups: Record<'support-notice' | 'ticket-confirm', SupportPopupCopy>;
  header: {
    sectionPrefix: string;
    workspaceTasksLabel: string;
    backToEntryLabel: string;
  };
  overview: {
    topicsHeading: string;
  };
  form: {
    heading: string;
    description: string;
    subjectPlaceholder: string;
    detailsPlaceholder: string;
    emptySubjectError: string;
    submitLabel: string;
    viewInWorkspaceLabel: string;
  };
}
```

### E. `windowsLight` (`src/components/trgpages/windowsLight/page.config.tsx`)
Centralizes all 2 `trgPopups`, 2 `noticeModels`, and empty/feedback copy verbatim from `windowsLight/trgPopup.tsx`, `NoticeModels.tsx`, and `src/trgpages/windowsLight.tsx`:
```ts
export interface WindowsLightPageConfig {
  pageId: 'windows-light-page';
  topBannerPopup: {
    title: string;
    paragraph1: string;
    paragraph2: string;
    closeAriaLabel: string;
  };
  mainDialogPopup: {
    headerTitle: string;
    headline: string;
    subHeadline: string;
    bodyText: string;
    footerBrand: string;
    denyLabel: string;
    confirmLabel: string;
    denyFeedback: string;
    allowFeedback: string;
    closeAriaLabel: string;
  };
  floatingCardNotice: {
    brandName: string;
    subtitle: string;
    actionLabel: string;
    closeAriaLabel: string;
  };
  bottomBarNotice: {
    noticeText: string;
    workspaceLabel: string;
    backLabel: string;
  };
  emptyState: {
    closedMessage: string;
    reopenLabel: string;
  };
}
```

---

## 3. Root `src/App.Config.ts` Link & Validation Contract (Phase 02)

1. Import all 5 page configs extensionlessly into `src/App.Config.ts` and expose:
   ```ts
   export interface AppPagesConfig {
     [ENTRY_PAGE_IDS.chats]: ChatsPageConfig;
     [ENTRY_PAGE_IDS.instagram]: InstagramPageConfig;
     [ENTRY_PAGE_IDS.workspace]: WorkspacePageConfig;
     [TRG_PAGE_IDS.support]: SupportPageConfig;
     [TRG_PAGE_IDS.windowsLight]: WindowsLightPageConfig;
   }
   ```
2. Extend `GlobalAppConfig` with `pages: AppPagesConfig`, `PartialGlobalAppConfig` with `pages?: PartialAppPagesConfig`, and `ALLOWED_TOP_LEVEL_KEYS` with `'pages'`.
3. Update `resolveGlobalAppConfig()` to invoke each page's safe merger (`resolveChatsPageConfig`, `resolveInstagramPageConfig`, `resolveWorkspacePageConfig`, `resolveSupportPageConfig`, `resolveWindowsLightPageConfig`).
4. Update `validateAppConfigPatch()` to validate `{ pages: { [pageId]: partialPatch } }` cleanly:
   - Reject unknown page IDs or non-object section patches (`400 INVALID_APP_CONFIG`).
   - Reject empty/whitespace-only strings or invalid section keys (`__proto__`, `constructor`, `prototype`).
   - Leave existing `{ site, routing, popup, profiles }` patches 100% unchanged!
5. Update `functions/tsconfig.json` if needed so `tsc -p functions/tsconfig.json --noEmit` cleanly parses extensionless `.tsx` data modules while `wrangler pages functions build` keeps `0` React/JSX code in the Worker bundle.

---

## 4. Non-Breaking Component Optional-Prop Wiring Contract (Phase 03)

Every UI consumer switches cleanly using fallback defaults:
```tsx
// Example: src/components/entryPages/ChatsPage/entryPopup.tsx
export interface ChatsEntryPopupProps {
  isOpen: boolean;
  config?: ChatsPageConfig['entryPopup'];
  onAccept: () => void;
  onIgnore: () => void;
}
// Inside render:
const copy = config ?? CHATS_PAGE_CONFIG.entryPopup;
```
- `src/App.tsx`: passes `pagesConfig={appConfig.pages}` cleanly to `EntryPageRenderer`, `TrgPageRenderer`, and `WorkspacePage` (`appConfig.pages[ENTRY_PAGE_IDS.workspace]`).
- `ChatsPage.tsx` passes `appConfig.pages['facebook-messenger']` to `ChatsEntryPopup`, `ChatSidebar`, `ChatArea`, `ChatComposer`, `ChatInfoPanel`; `TopNav.tsx` receives `topNavConfig?: ChatsPageConfig['topNav']`.
- `SupportPage.tsx` reads `SUPPORT_TRG_POPUPS` defaults from `SupportPage/page.config.tsx` (`SupportTrgPopup` keeps existing exports & 100% test compatibility).
- `windowsLight.tsx` passes `config?.topBannerPopup`, `config?.mainDialogPopup`, `config?.floatingCardNotice`, `config?.bottomBarNotice`, `config?.emptyState` cleanly.
