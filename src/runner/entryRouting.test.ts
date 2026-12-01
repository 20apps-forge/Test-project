import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACTIVE_ENTRY_PAGE_ID,
  getEntryPageMeta,
  resolveEntryPageId,
} from './entryRouting';
import { buildEntryPopupConfig } from './entryPopup';

test('resolveEntryPageId selects valid entry providers and falls back to default', () => {
  assert.equal(resolveEntryPageId('facebook-messenger'), 'facebook-messenger');
  assert.equal(resolveEntryPageId('instagram-direct'), 'instagram-direct');
  assert.equal(resolveEntryPageId('unknown-provider'), ACTIVE_ENTRY_PAGE_ID);
  assert.equal(getEntryPageMeta('instagram-direct').providerName, 'Instagram Direct');
});

test('buildEntryPopupConfig maps source triggers to target Support pages', () => {
  const privacyPopup = buildEntryPopupConfig({
    entryPageId: 'facebook-messenger',
    sourceTrigger: 'privacy-support',
  });
  assert.equal(privacyPopup.defaultTargetPageId, 'support-privacy');
  assert.equal(privacyPopup.continueLabel, 'Continue');
  assert.ok(privacyPopup.title.includes('Privacy & Safety Support'));

  const igPopup = buildEntryPopupConfig({
    entryPageId: 'instagram-direct',
    sourceTrigger: 'instagram-support',
  });
  assert.equal(igPopup.defaultTargetPageId, 'support-help');
  assert.ok(igPopup.description.includes('Instagram Direct'));
});
