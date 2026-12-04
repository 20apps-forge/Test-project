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
  WORKSPACE_PAGE_CONFIG,
  resolveWorkspacePageConfig,
} from './entryPages/WorkspacePage/page.config';
import {
  SUPPORT_PAGE_CONFIG,
  resolveSupportPageConfig,
} from './trgpages/SupportPage/page.config';
import { SUPPORT_TRG_POPUPS } from './trgpages/SupportPage/trgPopup';
import {
  WINDOWS_LIGHT_PAGE_CONFIG,
  resolveWindowsLightPageConfig,
} from './trgpages/windowsLight/page.config';

const PAGE_CONFIG_FILES = [
  'src/components/entryPages/ChatsPage/page.config.tsx',
  'src/components/entryPages/InstagramEntryPage/page.config.tsx',
  'src/components/entryPages/WorkspacePage/page.config.tsx',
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
    WORKSPACE_PAGE_CONFIG,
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
  assert.equal(WORKSPACE_PAGE_CONFIG.pageId, ENTRY_PAGE_IDS.workspace);
  assert.equal(SUPPORT_PAGE_CONFIG.pageId, TRG_PAGE_IDS.support);
  assert.equal(WINDOWS_LIGHT_PAGE_CONFIG.pageId, TRG_PAGE_IDS.windowsLight);

  assert.equal(CHATS_PAGE_CONFIG.entryPopup.brandTitle, 'facebook.');
  assert.equal(/lorem ipsum/i.test(CHATS_PAGE_CONFIG.entryPopup.message), false);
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
  assert.equal(WORKSPACE_PAGE_CONFIG.entryPopup.brandTitle, 'Workspace');
  assert.deepEqual(SUPPORT_PAGE_CONFIG.trgPopups, SUPPORT_TRG_POPUPS);
  assert.equal(
    WINDOWS_LIGHT_PAGE_CONFIG.topBannerPopup.title,
    'DemoDesk — Lorem Ipsum Notice Banner'
  );
});

test('all installed page.manifest.json manifests are valid, unique, and 100% JSON-serializable', () => {
  const allManifests = [...INSTALLED_ENTRY_MANIFESTS, ...INSTALLED_TRG_MANIFESTS];
  assert.ok(allManifests.length >= 5, 'Expected at least 5 installed manifests');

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
    composer: { placeholder: 'Write a message...' },
  });
  assert.equal(chatsMerged.entryPopup.acceptLabel, 'Continue');
  assert.equal(chatsMerged.entryPopup.brandTitle, CHATS_PAGE_CONFIG.entryPopup.brandTitle);
  assert.equal(chatsMerged.composer.placeholder, 'Write a message...');

  const igMerged = resolveInstagramPageConfig({
    entryPopup: { message: 'Custom IG Notice' },
  });
  assert.equal(igMerged.entryPopup.message, 'Custom IG Notice');
  assert.equal(igMerged.entryPopup.acceptLabel, 'Accept');

  const wsMerged = resolveWorkspacePageConfig({
    sections: { addTaskLabel: 'Create Task' },
  });
  assert.equal(wsMerged.sections.addTaskLabel, 'Create Task');

  const supportMerged = resolveSupportPageConfig({
    trgPopups: {
      'support-notice': { title: 'Custom Support Notice', confirmLabel: '' },
    },
  });
  assert.equal(
    supportMerged.trgPopups['support-notice'].title,
    'Custom Support Notice'
  );
  assert.equal(supportMerged.trgPopups['support-notice'].confirmLabel, 'Continue');
  assert.deepEqual(
    supportMerged.trgPopups['ticket-confirm'],
    SUPPORT_PAGE_CONFIG.trgPopups['ticket-confirm']
  );

  const wlMerged = resolveWindowsLightPageConfig({
    topBannerPopup: { title: 'Updated Banner' },
    bottomBarNotice: { backLabel: 'Return' },
  });
  assert.equal(wlMerged.topBannerPopup.title, 'Updated Banner');
  assert.equal(wlMerged.bottomBarNotice.backLabel, 'Return');
  assert.equal(
    wlMerged.mainDialogPopup.confirmLabel,
    WINDOWS_LIGHT_PAGE_CONFIG.mainDialogPopup.confirmLabel
  );

  // Malformed/corrupt overrides must safely fall back to defaults
  assert.deepEqual(resolveChatsPageConfig(null), CHATS_PAGE_CONFIG);
  assert.deepEqual(resolveInstagramPageConfig([] as never), INSTAGRAM_PAGE_CONFIG);
  assert.deepEqual(resolveWorkspacePageConfig(undefined), WORKSPACE_PAGE_CONFIG);
  assert.deepEqual(resolveSupportPageConfig('bad' as never), SUPPORT_PAGE_CONFIG);
  assert.deepEqual(
    resolveWindowsLightPageConfig({ emptyState: 123 as never }),
    WINDOWS_LIGHT_PAGE_CONFIG
  );
});
