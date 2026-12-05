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
} from './entryRouting';
import { buildEntryPopupConfig } from './entryPopup';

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
