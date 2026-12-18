import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { ENTRY_PAGE_IDS, TRG_PAGE_IDS } from '../App.Config';
import {
  INSTALLED_ENTRY_MANIFESTS,
  INSTALLED_TRG_MANIFESTS,
} from '../generated/pages.manifest.gen';
import { validatePageManifest } from '../core/pageManifest';
import {
  CHATS_PAGE_CONFIG,
  resolveChatsPageConfig,
} from './entryPages/ChatsPage/page.config';
import {
  INSTAGRAM_PAGE_CONFIG,
  resolveInstagramPageConfig,
} from './entryPages/InstagramEntryPage/page.config';
import {
  VID_OXO_01_PAGE_CONFIG,
  resolveVidOxo01PageConfig,
} from './entryPages/VidOxo01EntryPage/page.config';
import {
  SUPPORT_PAGE_CONFIG,
  resolveSupportPageConfig,
} from './trgpages/SupportPage/page.config';
import {
  WINDOWS_LIGHT_PAGE_CONFIG,
  resolveWindowsLightPageConfig,
} from './trgpages/windowsLight/page.config';

const PAGE_CONFIG_FILES = [
  'src/components/entryPages/ChatsPage/page.config.tsx',
  'src/components/entryPages/InstagramEntryPage/page.config.tsx',
  'src/components/entryPages/VidOxo01EntryPage/page.config.tsx',
  'src/components/trgpages/SupportPage/page.config.tsx',
  'src/components/trgpages/windowsLight/page.config.tsx',
] as const;

test('all five page.config.tsx files are pure JSON-serializable TypeScript with zero JSX/React/DOM imports', () => {
  for (const relPath of PAGE_CONFIG_FILES) {
    const absPath = path.resolve(process.cwd(), relPath);
    assert.ok(fs.existsSync(absPath), `Expected ${relPath} to exist on disk`);
    const source = fs.readFileSync(absPath, 'utf8');
    const hasImports = /^\s*import\s+/m.test(source);
    const hasJsxMarkup =
      /(?:return|=>)\s*\(?\s*<[A-Za-z/>]/.test(source) ||
      /<\/[A-Za-z][\w.-]*>/.test(source);
    const hasDomGlobals = /\b(window|document)\./.test(source);
    assert.equal(
      hasImports || hasJsxMarkup || hasDomGlobals,
      false,
      `${relPath} must stay pure JSON data (zero imports, zero JSX, zero DOM refs)`
    );
  }

  const allConfigs = [
    CHATS_PAGE_CONFIG,
    INSTAGRAM_PAGE_CONFIG,
    VID_OXO_01_PAGE_CONFIG,
    SUPPORT_PAGE_CONFIG,
    WINDOWS_LIGHT_PAGE_CONFIG,
  ];
  for (const cfg of allConfigs) {
    assert.deepEqual(JSON.parse(JSON.stringify(cfg)), cfg);
  }
});

test('per-page configs preserve unique App.Config Page IDs and 1:1 default copy parity', () => {
  assert.equal(CHATS_PAGE_CONFIG.pageId, ENTRY_PAGE_IDS.chats);
  assert.equal(INSTAGRAM_PAGE_CONFIG.pageId, ENTRY_PAGE_IDS.instagram);
  assert.equal(SUPPORT_PAGE_CONFIG.pageId, TRG_PAGE_IDS.support);
  assert.equal(WINDOWS_LIGHT_PAGE_CONFIG.pageId, TRG_PAGE_IDS.windowsLight);

  assert.equal(CHATS_PAGE_CONFIG.entryPopup.brandTitle, 'facebook.');
  assert.equal(/lorem ipsum/i.test(CHATS_PAGE_CONFIG.entryPopup.message), false);
  assert.equal(/follow-up task/i.test(CHATS_PAGE_CONFIG.entryPopup.message), false);
  const chatsManifest = INSTALLED_ENTRY_MANIFESTS.find(
    (m) => m.pageId === ENTRY_PAGE_IDS.chats
  );
  assert.equal(
    (chatsManifest?.config as { entryPopup?: { message?: string } } | undefined)
      ?.entryPopup?.message,
    CHATS_PAGE_CONFIG.entryPopup.message
  );
  assert.equal(CHATS_PAGE_CONFIG.topNav.notificationsLabel, 'Notifications');
  assert.equal(
    (
      chatsManifest?.config as
        | { topNav?: { notificationsLabel?: string } }
        | undefined
    )?.topNav?.notificationsLabel,
    'Notifications'
  );
  assert.equal(INSTAGRAM_PAGE_CONFIG.entryPopup.brandTitle, 'Instagram');
  assert.equal(INSTAGRAM_PAGE_CONFIG.entryPopup.closeAriaLabel, 'Close notice');
  assert.equal(SUPPORT_PAGE_CONFIG.header.sectionPrefix, 'Support Center');
  assert.equal('backToEntryLabel' in SUPPORT_PAGE_CONFIG.header, false);
  assert.equal(
    WINDOWS_LIGHT_PAGE_CONFIG.topBannerPopup.title,
    'DemoDesk — Lorem Ipsum Notice Banner'
  );
  assert.equal('backLabel' in WINDOWS_LIGHT_PAGE_CONFIG.bottomBarNotice, false);
});

test('all installed page.manifest.json manifests are valid, unique, and 100% JSON-serializable', () => {
  const allManifests = [...INSTALLED_ENTRY_MANIFESTS, ...INSTALLED_TRG_MANIFESTS];
  assert.ok(allManifests.length >= 4, 'Expected at least 4 installed manifests');

  const seenIds = new Set<string>();
  const seenRoutes = new Set<string>();
  for (const manifest of allManifests) {
    const res = validatePageManifest(manifest);
    assert.equal(res.ok, true, `Manifest ${manifest.pageId} must be valid`);
    assert.equal(seenIds.has(manifest.pageId), false, `Duplicate pageId ${manifest.pageId}`);
    seenIds.add(manifest.pageId);
    for (const route of manifest.routeIds) {
      assert.equal(seenRoutes.has(route), false, `Duplicate routeId ${route}`);
      seenRoutes.add(route);
    }
    assert.deepEqual(JSON.parse(JSON.stringify(manifest)), manifest);
  }

  const sample = allManifests[0];
  assert.equal(
    validatePageManifest({ ...sample, routeIds: [] }).ok,
    false,
    'Empty routeIds must be rejected'
  );
  assert.equal(
    validatePageManifest({
      ...sample,
      routeIds: [sample.routeIds[0], sample.routeIds[0]],
    }).ok,
    false,
    'Duplicate routeIds inside manifest must be rejected'
  );
  assert.equal(
    validatePageManifest({
      ...sample,
      folderName: 'Invalid/Folder',
    }).ok,
    false,
    'Invalid folderName characters must be rejected'
  );
  assert.equal(
    validatePageManifest({
      ...sample,
      config: { ...sample.config, pageId: 'wrong-page-id' },
    }).ok,
    false,
    'Mismatched config.pageId must be rejected'
  );
});

test('per-page resolvers merge valid partial overrides and safely reject invalid values', () => {
  const chatsMerged = resolveChatsPageConfig({
    entryPopup: { acceptLabel: '  Continue  ', brandTitle: '   ' },
    sidebar: { searchPlaceholder: 'Find a conversation...' },
  });
  assert.equal(chatsMerged.entryPopup.acceptLabel, 'Continue');
  assert.equal(chatsMerged.entryPopup.brandTitle, CHATS_PAGE_CONFIG.entryPopup.brandTitle);
  assert.equal(chatsMerged.sidebar.searchPlaceholder, 'Find a conversation...');

  const igMerged = resolveInstagramPageConfig({
    entryPopup: { message: 'Custom IG Notice', closeAriaLabel: '  Dismiss dialog  ' },
  });
  assert.equal(igMerged.entryPopup.message, 'Custom IG Notice');
  assert.equal(igMerged.entryPopup.acceptLabel, 'Accept');
  assert.equal(igMerged.entryPopup.closeAriaLabel, 'Dismiss dialog');

  const supportMerged = resolveSupportPageConfig({
    header: { sectionPrefix: '  Help Portal  ' },
    overview: { topicsHeading: 'Popular Topics' },
  });
  assert.equal(supportMerged.header.sectionPrefix, 'Help Portal');
  assert.equal(supportMerged.overview.topicsHeading, 'Popular Topics');
  assert.equal(
    resolveSupportPageConfig({ header: { sectionPrefix: '   ' } }).header.sectionPrefix,
    SUPPORT_PAGE_CONFIG.header.sectionPrefix
  );

  const wlMerged = resolveWindowsLightPageConfig({
    topBannerPopup: { title: 'Updated Banner' },
    bottomBarNotice: { alertNoticeText: '  Alert: Custom Warning  ' },
  });
  assert.equal(wlMerged.topBannerPopup.title, 'Updated Banner');
  assert.equal(wlMerged.bottomBarNotice.alertNoticeText, 'Alert: Custom Warning');
  assert.equal(
    wlMerged.mainDialogPopup.confirmLabel,
    WINDOWS_LIGHT_PAGE_CONFIG.mainDialogPopup.confirmLabel
  );

  // Malformed/corrupt overrides must safely fall back to defaults
  assert.deepEqual(resolveChatsPageConfig(null), CHATS_PAGE_CONFIG);
  assert.deepEqual(resolveInstagramPageConfig([] as never), INSTAGRAM_PAGE_CONFIG);
  assert.deepEqual(resolveSupportPageConfig('bad' as never), SUPPORT_PAGE_CONFIG);
  assert.deepEqual(
    resolveWindowsLightPageConfig({ emptyState: 123 as never }),
    WINDOWS_LIGHT_PAGE_CONFIG
  );

  // Phase 01 (CFG-01): per-page entryPopup timing/enablement defaults & mixed fallback guards
  assert.equal(CHATS_PAGE_CONFIG.entryPopup.enabled, true);
  assert.equal(CHATS_PAGE_CONFIG.entryPopup.autoShowOnEntry, true);
  assert.equal(CHATS_PAGE_CONFIG.entryPopup.autoShowDelayMs, 2500);
  assert.equal(INSTAGRAM_PAGE_CONFIG.entryPopup.enabled, true);
  assert.equal(INSTAGRAM_PAGE_CONFIG.entryPopup.autoShowOnEntry, true);
  assert.equal(INSTAGRAM_PAGE_CONFIG.entryPopup.autoShowDelayMs, 2500);

  const chatsManifestPopup = (
    INSTALLED_ENTRY_MANIFESTS.find((m) => m.pageId === ENTRY_PAGE_IDS.chats)?.config as
      | { entryPopup?: Record<string, unknown> }
      | undefined
  )?.entryPopup;
  assert.equal(chatsManifestPopup?.enabled, CHATS_PAGE_CONFIG.entryPopup.enabled);
  assert.equal(
    chatsManifestPopup?.autoShowOnEntry,
    CHATS_PAGE_CONFIG.entryPopup.autoShowOnEntry
  );
  assert.equal(
    chatsManifestPopup?.autoShowDelayMs,
    CHATS_PAGE_CONFIG.entryPopup.autoShowDelayMs
  );

  const igManifestPopup = (
    INSTALLED_ENTRY_MANIFESTS.find((m) => m.pageId === ENTRY_PAGE_IDS.instagram)?.config as
      | { entryPopup?: Record<string, unknown> }
      | undefined
  )?.entryPopup;
  assert.equal(igManifestPopup?.enabled, INSTAGRAM_PAGE_CONFIG.entryPopup.enabled);
  assert.equal(
    igManifestPopup?.autoShowOnEntry,
    INSTAGRAM_PAGE_CONFIG.entryPopup.autoShowOnEntry
  );
  assert.equal(
    igManifestPopup?.autoShowDelayMs,
    INSTAGRAM_PAGE_CONFIG.entryPopup.autoShowDelayMs
  );
  assert.equal(
    igManifestPopup?.closeAriaLabel,
    INSTAGRAM_PAGE_CONFIG.entryPopup.closeAriaLabel
  );

  const corruptPopupFallback = resolveChatsPageConfig({
    entryPopup: {
      enabled: 'bad' as never,
      autoShowOnEntry: 1 as never,
      autoShowDelayMs: 999999,
      brandTitle: '   ',
    },
  });
  assert.deepEqual(corruptPopupFallback.entryPopup, CHATS_PAGE_CONFIG.entryPopup);

  // POPUP-SETTINGS-HYBRID Phase 01: windowsLight popup controls parity & mixed-type resolver
  assert.equal(WINDOWS_LIGHT_PAGE_CONFIG.topBannerPopup.enabled, true);
  assert.equal(WINDOWS_LIGHT_PAGE_CONFIG.mainDialogPopup.enabled, true);
  assert.equal(WINDOWS_LIGHT_PAGE_CONFIG.mainDialogPopup.autoShowDelayMs, 0);
  assert.equal(WINDOWS_LIGHT_PAGE_CONFIG.mainDialogPopup.confirmActionFeedback, true);
  assert.equal(WINDOWS_LIGHT_PAGE_CONFIG.floatingCardNotice.enabled, true);
  assert.equal(WINDOWS_LIGHT_PAGE_CONFIG.emptyState.showReopenButton, true);

  const wlManifestCfg = INSTALLED_TRG_MANIFESTS.find(
    (m) => m.pageId === TRG_PAGE_IDS.windowsLight
  )?.config as
    | {
        topBannerPopup?: Record<string, unknown>;
        mainDialogPopup?: Record<string, unknown>;
        floatingCardNotice?: Record<string, unknown>;
        emptyState?: Record<string, unknown>;
      }
    | undefined;
  assert.equal(
    wlManifestCfg?.topBannerPopup?.enabled,
    WINDOWS_LIGHT_PAGE_CONFIG.topBannerPopup.enabled
  );
  assert.equal(
    wlManifestCfg?.mainDialogPopup?.enabled,
    WINDOWS_LIGHT_PAGE_CONFIG.mainDialogPopup.enabled
  );
  assert.equal(
    wlManifestCfg?.mainDialogPopup?.autoShowDelayMs,
    WINDOWS_LIGHT_PAGE_CONFIG.mainDialogPopup.autoShowDelayMs
  );
  assert.equal(
    wlManifestCfg?.mainDialogPopup?.confirmActionFeedback,
    WINDOWS_LIGHT_PAGE_CONFIG.mainDialogPopup.confirmActionFeedback
  );
  assert.equal(
    wlManifestCfg?.floatingCardNotice?.enabled,
    WINDOWS_LIGHT_PAGE_CONFIG.floatingCardNotice.enabled
  );
  assert.equal(
    wlManifestCfg?.emptyState?.showReopenButton,
    WINDOWS_LIGHT_PAGE_CONFIG.emptyState.showReopenButton
  );

  const wlMixedMerged = resolveWindowsLightPageConfig({
    topBannerPopup: { enabled: false },
    mainDialogPopup: {
      enabled: false,
      autoShowDelayMs: 2400.7,
      confirmActionFeedback: false,
    },
    floatingCardNotice: { enabled: false },
    emptyState: { showReopenButton: false },
  });
  assert.equal(wlMixedMerged.topBannerPopup.enabled, false);
  assert.equal(wlMixedMerged.mainDialogPopup.enabled, false);
  assert.equal(wlMixedMerged.mainDialogPopup.autoShowDelayMs, 2400);
  assert.equal(wlMixedMerged.mainDialogPopup.confirmActionFeedback, false);
  assert.equal(wlMixedMerged.floatingCardNotice.enabled, false);
  assert.equal(wlMixedMerged.emptyState.showReopenButton, false);

  const wlCorruptFallback = resolveWindowsLightPageConfig({
    topBannerPopup: { enabled: 'no' as never, title: '   ' },
    mainDialogPopup: {
      enabled: 1 as never,
      autoShowDelayMs: 999999,
      confirmActionFeedback: 'yes' as never,
    },
    floatingCardNotice: { enabled: null as never },
    emptyState: { showReopenButton: 0 as never },
  });
  assert.deepEqual(wlCorruptFallback, WINDOWS_LIGHT_PAGE_CONFIG);
});

test('VID-OXO-01-ENTRY-PAGE-UPDATE (VID-01, VID-02, ERR-VID-01..02): VidOxo01 manifest 1:1 parity, zero empty strings, numeric bounds clamping, and array sanitization', () => {
  assert.equal(VID_OXO_01_PAGE_CONFIG.pageId, 'vid-oxo-01');
  const vidOxoManifest = INSTALLED_ENTRY_MANIFESTS.find(
    (m) => m.pageId === 'vid-oxo-01'
  );
  assert.ok(vidOxoManifest, 'vid-oxo-01 must be registered in INSTALLED_ENTRY_MANIFESTS');
  assert.deepEqual(vidOxoManifest.config, VID_OXO_01_PAGE_CONFIG);

  // Verify zero empty strings anywhere inside manifest.config
  const inspectStrings = (val: unknown, trail: string): void => {
    if (typeof val === 'string') {
      assert.ok(val.trim().length > 0, `Empty string forbidden at ${trail}`);
    } else if (Array.isArray(val)) {
      val.forEach((item, idx) => inspectStrings(item, `${trail}[${idx}]`));
    } else if (val && typeof val === 'object') {
      for (const [k, v] of Object.entries(val)) {
        inspectStrings(v, `${trail}.${k}`);
      }
    }
  };
  inspectStrings(vidOxoManifest.config, 'vid-oxo-01.config');

  // ERR-VID-01: Numeric clamping bounds & invalid/NaN fallback
  const clamped = resolveVidOxo01PageConfig({
    layout: {
      contentWidthPercent: 20,
      maxWidthPx: 99999,
      desktopColumns: 12,
      tabletColumns: 0,
      portraitColumns: 99,
      mobileColumns: -5,
      cardRadiusPx: 100,
    },
    videoGrid: {
      videosPerPage: 500,
    },
    entryPopup: {
      autoShowDelayMs: 999999,
    },
  });
  assert.equal(clamped.layout.contentWidthPercent, 50);
  assert.equal(clamped.layout.maxWidthPx, 2400);
  assert.equal(clamped.layout.desktopColumns, 6);
  assert.equal(clamped.layout.tabletColumns, 1);
  assert.equal(clamped.layout.portraitColumns, 4);
  assert.equal(clamped.layout.mobileColumns, 1);
  assert.equal(clamped.layout.cardRadiusPx, 24);
  assert.equal(clamped.videoGrid.videosPerPage, 100);
  assert.equal(
    clamped.entryPopup.autoShowDelayMs,
    VID_OXO_01_PAGE_CONFIG.entryPopup.autoShowDelayMs
  );

  // ERR-VID-02: Array item partial merge & corrupt array fallback
  const arrayMerged = resolveVidOxo01PageConfig({
    topBar: {
      links: [{ id: 'custom-top', label: 'CUSTOM LINK' }],
    },
    navBar: {
      items: [{ label: 'MY FEED', category: 'all' }],
    },
    videoGrid: {
      videos: [{ title: 'Custom Upload Title' }],
    },
  });
  assert.equal(arrayMerged.topBar.links.length, 1);
  assert.equal(arrayMerged.topBar.links[0]?.label, 'CUSTOM LINK');
  assert.equal(
    arrayMerged.topBar.links[0]?.trigger,
    VID_OXO_01_PAGE_CONFIG.topBar.links[0].trigger
  );
  assert.equal(arrayMerged.navBar.items[0]?.label, 'MY FEED');
  assert.equal(arrayMerged.videoGrid.videos[0]?.title, 'Custom Upload Title');
  assert.equal(
    arrayMerged.videoGrid.videos[0]?.owner,
    VID_OXO_01_PAGE_CONFIG.videoGrid.videos[0].owner
  );

  const corruptArrays = resolveVidOxo01PageConfig({
    topBar: { links: ['bad-item' as never] },
    navBar: { items: 'not-an-array' as never },
    videoGrid: { videos: [null as never] },
  });
  assert.deepEqual(corruptArrays.topBar.links, VID_OXO_01_PAGE_CONFIG.topBar.links);
  assert.deepEqual(corruptArrays.navBar.items, VID_OXO_01_PAGE_CONFIG.navBar.items);
  assert.deepEqual(
    corruptArrays.videoGrid.videos,
    VID_OXO_01_PAGE_CONFIG.videoGrid.videos
  );
});
