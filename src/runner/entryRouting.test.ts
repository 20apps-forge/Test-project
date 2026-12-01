import test from 'node:test';
import assert from 'node:assert/strict';
import { GLOBAL_APP_CONFIG } from '../App.Config';
import {
  ACTIVE_ENTRY_PAGE_ID,
  ALL_ENTRY_PAGE_IDS,
  getEntryPageMeta,
  resolveEntryPageId,
} from './entryRouting';
import { buildEntryPopupConfig } from './entryPopup';

test('resolveEntryPageId selects valid entry providers and falls back to App.Config default', () => {
  assert.equal(ACTIVE_ENTRY_PAGE_ID, GLOBAL_APP_CONFIG.routing.activeEntryPageId);
  assert.equal(ALL_ENTRY_PAGE_IDS.workspace, 'workspace-control');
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

  const customPopup = buildEntryPopupConfig({
    entryPageId: 'facebook-messenger',
    sourceTrigger: 'vip-flow',
    popupConfig: {
      enabled: false,
      autoShowOnEntry: false,
      autoShowDelayMs: 1500,
      continueLabel: 'Go Now',
      showTargetSelector: false,
      showWorkspaceShortcut: false,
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
});
