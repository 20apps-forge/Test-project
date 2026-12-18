import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ENTRY_PAGE_IDS,
  GLOBAL_APP_CONFIG,
  resolveGlobalAppConfig,
  TRG_PAGE_IDS,
} from '../App.Config';
import { INSTALLED_TRG_MANIFESTS } from '../generated/pages.manifest.gen';
import {
  ACTIVE_ENTRY_PAGE_ID,
  getEntryPageMeta,
  resolveEntryComponent,
  resolveEntryPageId,
  shouldScheduleAutoTargetRouting,
  shouldSuppressEntryAutoPopup,
} from './entryRouting';
import { buildEntryPopupConfig } from './entryPopup';
import {
  CHATS_POPUP_SESSION_KEY,
  markSessionPopupDismissed as markChatsSessionDismissed,
  readSessionPopupDismissed as readChatsSessionDismissed,
  resolveTimedEntryPopupSettings as resolveChatsTimedPopup,
} from '../pages/entry/ChatsPage/Page';
import {
  INSTAGRAM_POPUP_SESSION_KEY,
  markSessionPopupDismissed as markInstagramSessionDismissed,
  readSessionPopupDismissed as readInstagramSessionDismissed,
  resolveTimedEntryPopupSettings as resolveInstagramTimedPopup,
} from '../pages/entry/InstagramEntryPage/Page';
import {
  VID_OXO_01_ENTRY_PAGE_ID,
  VID_OXO_01_POPUP_SESSION_KEY,
  markSessionPopupDismissed as markVidOxoSessionDismissed,
  readSessionPopupDismissed as readVidOxoSessionDismissed,
  resolveTimedEntryPopupSettings as resolveVidOxoTimedPopup,
} from '../pages/entry/VidOxo01EntryPage/Page';

test('resolveEntryPageId selects valid entry providers and falls back to App.Config default', () => {
  assert.equal(ACTIVE_ENTRY_PAGE_ID, GLOBAL_APP_CONFIG.routing.activeEntryPageId);
  assert.equal(resolveEntryPageId('facebook-messenger'), 'facebook-messenger');
  assert.equal(resolveEntryPageId('instagram-direct'), 'instagram-direct');
  assert.equal(resolveEntryPageId('unknown-provider'), ACTIVE_ENTRY_PAGE_ID);
  assert.equal(
    resolveEntryPageId('unknown-provider', 'instagram-direct'),
    'instagram-direct'
  );
  assert.equal(getEntryPageMeta('instagram-direct').providerName, 'Instagram Direct');
});

test('buildEntryPopupConfig maps source triggers and respects App.Config popup overrides', () => {
  const privacyPopup = buildEntryPopupConfig({
    entryPageId: 'facebook-messenger',
    sourceTrigger: 'privacy-support',
  });
  assert.equal(privacyPopup.enabled, GLOBAL_APP_CONFIG.popup.enabled);
  assert.equal(privacyPopup.defaultTargetPageId, 'support-privacy');
  assert.equal(privacyPopup.continueLabel, GLOBAL_APP_CONFIG.popup.continueLabel);
  assert.ok(privacyPopup.title.includes('Privacy & Safety Support'));

  const igPopup = buildEntryPopupConfig({
    entryPageId: 'instagram-direct',
    sourceTrigger: 'instagram-support',
  });
  assert.equal(igPopup.defaultTargetPageId, 'support-help');
  assert.ok(igPopup.description.includes('Instagram Direct'));
  assert.equal(/follow-up ticket/i.test(igPopup.description), false);

  const customPopup = buildEntryPopupConfig({
    entryPageId: 'facebook-messenger',
    sourceTrigger: 'vip-flow',
    popupConfig: {
      ...GLOBAL_APP_CONFIG.popup,
      enabled: false,
      autoShowOnEntry: false,
      autoShowDelayMs: 1500,
      continueLabel: 'Go Now',
      showTargetSelector: false,
    },
    routingConfig: {
      activeTrgPageId: 'support-help',
      triggerTargetMap: { 'vip-flow': 'support-account' },
    },
  });
  assert.equal(customPopup.enabled, false);
  assert.equal(customPopup.continueLabel, 'Go Now');
  assert.equal(customPopup.showTargetSelector, false);
  assert.equal(customPopup.defaultTargetPageId, 'support-account');

  const demoDeskPopup = buildEntryPopupConfig({
    entryPageId: 'facebook-messenger',
    sourceTrigger: 'manual',
    requestedTrgPageId: 'windows-light',
  });
  assert.equal(/Review help topics/i.test(demoDeskPopup.description), false);
  assert.ok(demoDeskPopup.description.includes('Light theme mockup target page'));
});

test('Phase 04 (BUG-06): entryRouting & App.tsx decouple ChatsPage static shell and resolveGlobalAppConfig drops uninstalled pages', () => {
  const entryRoutingSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/runner/entryRouting.tsx'),
    'utf8'
  );
  const appSource = fs.readFileSync(
    path.resolve(process.cwd(), 'src/App.tsx'),
    'utf8'
  );
  assert.equal(
    entryRoutingSource.includes("from '../entryPages/ChatsPage'"),
    false,
    'entryRouting.tsx must not statically import CHATS_ENTRY_PAGE_ID'
  );
  assert.equal(
    appSource.includes("from './components/shared'"),
    true,
    'App.tsx must import shared MainLayout instead of ChatsPage/layout'
  );

  // Simulated removal of facebook-messenger picks next installed manifest component
  const DummyIg = () => null;
  const resolved = resolveEntryComponent(
    ENTRY_PAGE_IDS.chats,
    { [ENTRY_PAGE_IDS.instagram]: DummyIg },
    [
      {
        schemaVersion: 1,
        pageId: ENTRY_PAGE_IDS.instagram,
        group: 'entry',
        folderName: 'InstagramEntryPage',
        routeIds: [ENTRY_PAGE_IDS.instagram],
        meta: { title: 'IG', label: 'IG', description: 'IG' },
        assets: { photos: {}, videos: {}, audio: {} },
        config: { pageId: ENTRY_PAGE_IDS.instagram },
      },
    ]
  );
  assert.equal(resolved, DummyIg);

  // Simulated removal of ChatsPage + SupportPage drops them from resolveGlobalAppConfig
  const customOnly = resolveGlobalAppConfig(null, GLOBAL_APP_CONFIG, {
    [ENTRY_PAGE_IDS.instagram]: {
      schemaVersion: 1,
      pageId: ENTRY_PAGE_IDS.instagram,
      group: 'entry',
      folderName: 'InstagramEntryPage',
      routeIds: [ENTRY_PAGE_IDS.instagram],
      meta: { title: 'IG', label: 'IG', description: 'IG' },
      assets: { photos: {}, videos: {}, audio: {} },
      config: { pageId: ENTRY_PAGE_IDS.instagram },
    },
    [TRG_PAGE_IDS.windowsLight]: INSTALLED_TRG_MANIFESTS.find(
      (m) => m.pageId === TRG_PAGE_IDS.windowsLight
    )!,
  });
  assert.equal(ENTRY_PAGE_IDS.chats in customOnly.pages, false);
  assert.equal(TRG_PAGE_IDS.support in customOnly.pages, false);
  assert.equal(customOnly.routing.activeEntryPageId, ENTRY_PAGE_IDS.instagram);
  assert.equal(customOnly.routing.activeTrgPageId, 'windows-light');
  assert.deepEqual(customOnly.routing.triggerTargetMap, { manual: 'windows-light' });
});

test('CONFIG-SEPARATION Phase 02 (CFG-01, ERR-CFG-03): ChatsPage & InstagramEntryPage resolve timed auto-popup independently per page', () => {
  const globalPopup = {
    ...GLOBAL_APP_CONFIG.popup,
    enabled: true,
    autoShowOnEntry: true,
    autoShowDelayMs: 2500,
    continueLabel: 'Continue',
    showTargetSelector: true,
  };

  // Independent overrides on ChatsPage vs InstagramEntryPage
  const chatsSettings = resolveChatsTimedPopup(
    { enabled: false, autoShowOnEntry: false, autoShowDelayMs: 900 },
    globalPopup
  );
  const igSettings = resolveInstagramTimedPopup(
    { enabled: true, autoShowOnEntry: true, autoShowDelayMs: 4200 },
    globalPopup
  );
  assert.deepEqual(chatsSettings, {
    enabled: false,
    autoShowOnEntry: false,
    autoShowDelayMs: 900,
  });
  assert.deepEqual(igSettings, {
    enabled: true,
    autoShowOnEntry: true,
    autoShowDelayMs: 4200,
  });

  // ERR-CFG-03: nullish fallback & negative/NaN/fractional delay sanitization
  assert.deepEqual(resolveChatsTimedPopup(undefined, globalPopup), {
    enabled: true,
    autoShowOnEntry: true,
    autoShowDelayMs: 2500,
  });
  assert.deepEqual(
    resolveInstagramTimedPopup({ autoShowDelayMs: -150 }, globalPopup),
    { enabled: true, autoShowOnEntry: true, autoShowDelayMs: 0 }
  );
  assert.deepEqual(
    resolveChatsTimedPopup({ autoShowDelayMs: Number.NaN }, globalPopup),
    { enabled: true, autoShowOnEntry: true, autoShowDelayMs: 2500 }
  );
  assert.deepEqual(
    resolveInstagramTimedPopup({ autoShowDelayMs: 1350.9 }, globalPopup),
    { enabled: true, autoShowOnEntry: true, autoShowDelayMs: 1350 }
  );

  // Verify both entry Page.tsx timers wire resolveTimedEntryPopupSettings + disableAutoPopup
  for (const relPath of [
    'src/pages/entry/ChatsPage/Page.tsx',
    'src/pages/entry/InstagramEntryPage/Page.tsx',
  ]) {
    const source = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
    assert.equal(
      source.includes('resolveTimedEntryPopupSettings(pageConfig.entryPopup, popupConfig)'),
      true,
      `${relPath} must read timed popup settings from pageConfig.entryPopup`
    );
    assert.equal(
      source.includes('disableAutoPopup || !entryPopupEnabled || !entryAutoShowOnEntry'),
      true,
      `${relPath} must respect disableAutoPopup and per-page entryPopup flags`
    );
    assert.equal(
      source.includes('!popupConfig.enabled'),
      false,
      `${relPath} must not bypass per-page entryPopup.enabled with global popupConfig.enabled`
    );
  }
});

test('POPUP-SETTINGS-HYBRID Phase 02 (POP-01, POP-02, ERR-POP-03..04): EntryPopup & Entry Pages wire shared popup UX defaults and safe sessionStorage', () => {
  // 1. buildEntryPopupConfig exposes shared UX defaults & custom overrides
  const defaultEntryPopup = buildEntryPopupConfig({
    entryPageId: 'facebook-messenger',
    sourceTrigger: 'manual',
  });
  assert.equal(defaultEntryPopup.cancelLabel, 'Cancel');
  assert.equal(defaultEntryPopup.closeOnBackdropClick, false);
  assert.equal(defaultEntryPopup.backdropBlur, true);
  assert.equal(defaultEntryPopup.showCloseIcon, true);

  const customEntryPopup = buildEntryPopupConfig({
    entryPageId: 'instagram-direct',
    sourceTrigger: 'instagram-support',
    popupConfig: {
      ...GLOBAL_APP_CONFIG.popup,
      cancelLabel: 'Dismiss',
      closeOnBackdropClick: true,
      backdropBlur: false,
      showCloseIcon: false,
    },
  });
  assert.equal(customEntryPopup.cancelLabel, 'Dismiss');
  assert.equal(customEntryPopup.closeOnBackdropClick, true);
  assert.equal(customEntryPopup.backdropBlur, false);
  assert.equal(customEntryPopup.showCloseIcon, false);

  // Blank/corrupt cancelLabel safely falls back to default
  const fallbackEntryPopup = buildEntryPopupConfig({
    entryPageId: 'facebook-messenger',
    popupConfig: {
      ...GLOBAL_APP_CONFIG.popup,
      cancelLabel: '   ',
    },
  });
  assert.equal(fallbackEntryPopup.cancelLabel, GLOBAL_APP_CONFIG.popup.cancelLabel);

  // 2. ERR-POP-03: safe sessionStorage read/write & throwing storage resilience
  const memMap = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => memMap.get(k) ?? null,
    setItem: (k: string, v: string) => {
      memMap.set(k, v);
    },
  };
  assert.equal(readChatsSessionDismissed(CHATS_POPUP_SESSION_KEY, mockStorage), false);
  markChatsSessionDismissed(CHATS_POPUP_SESSION_KEY, mockStorage);
  assert.equal(readChatsSessionDismissed(CHATS_POPUP_SESSION_KEY, mockStorage), true);

  assert.equal(
    readInstagramSessionDismissed(INSTAGRAM_POPUP_SESSION_KEY, mockStorage),
    false
  );
  markInstagramSessionDismissed(INSTAGRAM_POPUP_SESSION_KEY, mockStorage);
  assert.equal(
    readInstagramSessionDismissed(INSTAGRAM_POPUP_SESSION_KEY, mockStorage),
    true
  );

  const throwingStorage = {
    getItem: () => {
      throw new Error('SecurityError: storage blocked');
    },
    setItem: () => {
      throw new Error('SecurityError: storage blocked');
    },
  };
  assert.equal(readChatsSessionDismissed(CHATS_POPUP_SESSION_KEY, throwingStorage), false);
  assert.doesNotThrow(() =>
    markChatsSessionDismissed(CHATS_POPUP_SESSION_KEY, throwingStorage)
  );
  assert.equal(
    readInstagramSessionDismissed(INSTAGRAM_POPUP_SESSION_KEY, null),
    false
  );
  assert.doesNotThrow(() =>
    markInstagramSessionDismissed(INSTAGRAM_POPUP_SESSION_KEY, null)
  );

  // 3. ERR-POP-04: verify popup components forward UX props and keep accessible dismiss buttons + Escape
  const entryPopupSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/runner/entryPopup.tsx'),
    'utf8'
  );
  assert.equal(entryPopupSrc.includes('config.closeOnBackdropClick'), true);
  assert.equal(entryPopupSrc.includes('config.backdropBlur'), true);
  assert.equal(entryPopupSrc.includes('config.showCloseIcon'), true);
  assert.equal(entryPopupSrc.includes('{config.cancelLabel}'), true);

  const chatsPopupSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/entryPages/ChatsPage/entryPopup.tsx'),
    'utf8'
  );
  assert.equal(chatsPopupSrc.includes('closeOnBackdropClick'), true);
  assert.equal(chatsPopupSrc.includes('backdropBlur'), true);
  assert.equal(chatsPopupSrc.includes('showCloseIcon'), true);
  assert.equal(chatsPopupSrc.includes("event.key === 'Escape'"), true);
  assert.equal(chatsPopupSrc.includes('{config.ignoreLabel}'), true);

  const igPopupSrc = fs.readFileSync(
    path.resolve(
      process.cwd(),
      'src/components/entryPages/InstagramEntryPage/entryPopup.tsx'
    ),
    'utf8'
  );
  assert.equal(igPopupSrc.includes('closeOnBackdropClick'), true);
  assert.equal(igPopupSrc.includes('backdropBlur'), true);
  assert.equal(igPopupSrc.includes('showCloseIcon'), true);
  assert.equal(igPopupSrc.includes('closeAriaLabel'), true);
  assert.equal(igPopupSrc.includes("event.key === 'Escape'"), true);
  assert.equal(igPopupSrc.includes('{config.ignoreLabel}'), true);
});

test('GLOBAL-POPUP-DISMISS-LOCK: EntryPopup and Entry Pages honor lockPopup, showIgnoreButton, and allowEscapeClose', () => {
  const lockedConfig = buildEntryPopupConfig({
    entryPageId: 'facebook-messenger',
    sourceTrigger: 'manual',
    popupConfig: {
      ...GLOBAL_APP_CONFIG.popup,
      lockPopup: true,
      closeOnBackdropClick: true,
      showCloseIcon: true,
      showIgnoreButton: true,
      allowEscapeClose: true,
    },
  });
  assert.equal(lockedConfig.lockPopup, true);
  assert.equal(lockedConfig.closeOnBackdropClick, false);
  assert.equal(lockedConfig.showCloseIcon, false);
  assert.equal(lockedConfig.showIgnoreButton, false);
  assert.equal(lockedConfig.allowEscapeClose, false);

  const granularConfig = buildEntryPopupConfig({
    entryPageId: 'instagram-direct',
    sourceTrigger: 'instagram-support',
    popupConfig: {
      ...GLOBAL_APP_CONFIG.popup,
      lockPopup: false,
      showIgnoreButton: false,
      allowEscapeClose: false,
    },
  });
  assert.equal(granularConfig.lockPopup, false);
  assert.equal(granularConfig.showIgnoreButton, false);
  assert.equal(granularConfig.allowEscapeClose, false);

  for (const relPath of [
    'src/runner/entryPopup.tsx',
    'src/components/entryPages/ChatsPage/entryPopup.tsx',
    'src/components/entryPages/InstagramEntryPage/entryPopup.tsx',
  ]) {
    const src = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
    assert.equal(src.includes('showIgnoreButton'), true, `${relPath} must wire showIgnoreButton`);
    assert.equal(src.includes('allowEscapeClose'), true, `${relPath} must wire allowEscapeClose`);
  }

  for (const relPath of [
    'src/pages/entry/ChatsPage/Page.tsx',
    'src/pages/entry/InstagramEntryPage/Page.tsx',
  ]) {
    const src = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
    assert.equal(src.includes('resolvePopupDismissPolicy(popupConfig)'), true);
    assert.equal(src.includes('showCloseIcon={dismissPolicy.showCloseIcon}'), true);
    assert.equal(src.includes('showIgnoreButton={dismissPolicy.showIgnoreButton}'), true);
    assert.equal(src.includes('allowEscapeClose={dismissPolicy.allowEscapeClose}'), true);
  }
});

test('AUTO-TRG-ROUTING-ENTRY-POPUP-FIX: Auto Target Routing runs independently and never hides Entry Page popups', () => {
  // Before config hydration completes, suppress premature default-delay popup
  assert.equal(
    shouldSuppressEntryAutoPopup({ hasHydratedConfig: false, autoTrgRouting: false }),
    true
  );
  assert.equal(
    shouldSuppressEntryAutoPopup({ hasHydratedConfig: false, autoTrgRouting: true }),
    true
  );

  // After config hydration completes, Entry Page popups MUST stay enabled even when Auto Target Routing is ON
  assert.equal(
    shouldSuppressEntryAutoPopup({ hasHydratedConfig: true, autoTrgRouting: false }),
    false
  );
  assert.equal(
    shouldSuppressEntryAutoPopup({ hasHydratedConfig: true, autoTrgRouting: true }),
    false
  );

  // Auto Target Routing timer arms only after hydration, on entry ('chats') view, when enabled and not yet routed
  assert.equal(
    shouldScheduleAutoTargetRouting({
      hasHydratedConfig: false,
      autoTrgRouting: true,
      activeView: 'chats',
      hasAutoRouted: false,
    }),
    false
  );
  assert.equal(
    shouldScheduleAutoTargetRouting({
      hasHydratedConfig: true,
      autoTrgRouting: true,
      activeView: 'chats',
      hasAutoRouted: false,
    }),
    true
  );
  assert.equal(
    shouldScheduleAutoTargetRouting({
      hasHydratedConfig: true,
      autoTrgRouting: false,
      activeView: 'chats',
      hasAutoRouted: false,
    }),
    false
  );
  assert.equal(
    shouldScheduleAutoTargetRouting({
      hasHydratedConfig: true,
      autoTrgRouting: true,
      activeView: 'support',
      hasAutoRouted: false,
    }),
    false
  );
  assert.equal(
    shouldScheduleAutoTargetRouting({
      hasHydratedConfig: true,
      autoTrgRouting: true,
      activeView: 'chats',
      hasAutoRouted: true,
    }),
    false
  );

  // Regression guard: src/App.tsx must never pass disableAutoPopup={appConfig.routing.autoTrgRouting}
  const appSource = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');
  assert.equal(
    appSource.includes('disableAutoPopup={appConfig.routing.autoTrgRouting}'),
    false,
    'App.tsx must not suppress Entry Page popups when autoTrgRouting is enabled'
  );
  assert.equal(
    appSource.includes('shouldSuppressEntryAutoPopup('),
    true,
    'App.tsx must use shouldSuppressEntryAutoPopup'
  );
  assert.equal(
    appSource.includes('shouldScheduleAutoTargetRouting('),
    true,
    'App.tsx must use shouldScheduleAutoTargetRouting'
  );
});

test('USER-PORTAL-ADMIN-SYNC Phase 01 (SYNC-01, SYNC-02, SYNC-03): global popup.enabled master gate, TopNav notificationsLabel interpolation, and activeTrgPageId Accept routing', () => {
  // SYNC-01: global popup.enabled = false must disable timed entry popups even when per-page entryPopup.enabled is true
  const disabledGlobalPopup = { ...GLOBAL_APP_CONFIG.popup, enabled: false };
  const enabledGlobalPopup = { ...GLOBAL_APP_CONFIG.popup, enabled: true };

  assert.equal(
    resolveChatsTimedPopup({ enabled: true, autoShowOnEntry: true, autoShowDelayMs: 500 }, disabledGlobalPopup).enabled,
    false
  );
  assert.equal(
    resolveInstagramTimedPopup({ enabled: true, autoShowOnEntry: true, autoShowDelayMs: 500 }, disabledGlobalPopup).enabled,
    false
  );
  assert.equal(
    resolveChatsTimedPopup(undefined, disabledGlobalPopup).enabled,
    false
  );
  // When global popup.enabled is true, per-page enabled still toggles independently
  assert.equal(
    resolveChatsTimedPopup({ enabled: false }, enabledGlobalPopup).enabled,
    false
  );
  assert.equal(
    resolveInstagramTimedPopup({ enabled: true }, enabledGlobalPopup).enabled,
    true
  );

  // SYNC-02: ChatsPage TopNav interpolates config.notificationsLabel when unread > 0
  const topNavSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/entryPages/ChatsPage/layout/TopNav.tsx'),
    'utf8'
  );
  assert.equal(
    topNavSrc.includes('`${config.notificationsLabel}, ${notificationsCount} unread`'),
    true,
    'TopNav.tsx must interpolate config.notificationsLabel when notificationsCount > 0'
  );

  // SYNC-03: App.tsx timed Entry Popup Accept routes directly to appConfig.routing.activeTrgPageId
  const appSource = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');
  assert.equal(
    appSource.includes('trgPageId: appConfig.routing.activeTrgPageId,'),
    true,
    'App.tsx onAcceptTimedEntryPopup must route to appConfig.routing.activeTrgPageId'
  );
  assert.equal(
    appSource.includes("resolveTargetByTrigger('manual', appConfig.routing)"),
    false,
    'App.tsx onAcceptTimedEntryPopup must not bypass activeTrgPageId via manual trigger'
  );
});

test('VID-OXO-01-ENTRY-PAGE-UPDATE Phase 02 (VID-03, ERR-VID-03): vid-oxo-01 routing, metadata, timed popup clamping, and sessionStorage guards', () => {
  assert.equal(VID_OXO_01_ENTRY_PAGE_ID, 'vid-oxo-01');
  assert.equal(resolveEntryPageId('vid-oxo-01'), 'vid-oxo-01');
  assert.equal(getEntryPageMeta('vid-oxo-01').providerName, 'VidOxo 01');

  const disabledGlobal = { ...GLOBAL_APP_CONFIG.popup, enabled: false };
  const enabledGlobal = { ...GLOBAL_APP_CONFIG.popup, enabled: true };
  assert.equal(
    resolveVidOxoTimedPopup({ enabled: true, autoShowOnEntry: true, autoShowDelayMs: 1200 }, disabledGlobal)
      .enabled,
    false
  );
  assert.deepEqual(
    resolveVidOxoTimedPopup({ enabled: true, autoShowOnEntry: true, autoShowDelayMs: 999999 }, enabledGlobal),
    { enabled: true, autoShowOnEntry: true, autoShowDelayMs: 120000 }
  );
  assert.deepEqual(
    resolveVidOxoTimedPopup({ enabled: true, autoShowOnEntry: false, autoShowDelayMs: -10 }, enabledGlobal),
    { enabled: true, autoShowOnEntry: false, autoShowDelayMs: 0 }
  );

  // ERR-VID-03: guarded sessionStorage helpers
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };
  assert.equal(readVidOxoSessionDismissed(VID_OXO_01_POPUP_SESSION_KEY, mockStorage), false);
  markVidOxoSessionDismissed(VID_OXO_01_POPUP_SESSION_KEY, mockStorage);
  assert.equal(readVidOxoSessionDismissed(VID_OXO_01_POPUP_SESSION_KEY, mockStorage), true);

  const throwingStorage = {
    getItem: () => {
      throw new Error('Blocked');
    },
    setItem: () => {
      throw new Error('Blocked');
    },
  };
  assert.equal(readVidOxoSessionDismissed(VID_OXO_01_POPUP_SESSION_KEY, throwingStorage), false);
  assert.doesNotThrow(() =>
    markVidOxoSessionDismissed(VID_OXO_01_POPUP_SESSION_KEY, throwingStorage)
  );
});

