import test from 'node:test';
import assert from 'node:assert/strict';
import { GLOBAL_APP_CONFIG, TRG_PAGE_IDS } from '../App.Config';
import {
  ACTIVE_TRG_PAGE_ID,
  resolveTargetByTrigger,
  resolveTargetPage,
  TRG_PAGE_LIST,
} from './trgRouting';

test('resolveTargetPage returns requested support variant with componentPageId and falls back safely', () => {
  assert.equal(ACTIVE_TRG_PAGE_ID, GLOBAL_APP_CONFIG.routing.activeTrgPageId);

  const privacy = resolveTargetPage('support-privacy');
  assert.equal(privacy.id, 'support-privacy');
  assert.equal(privacy.componentPageId, TRG_PAGE_IDS.support);
  assert.equal(privacy.category, 'Privacy & Safety');

  const windowsLight = resolveTargetPage('windows-light');
  assert.equal(windowsLight.id, 'windows-light');
  assert.equal(windowsLight.componentPageId, TRG_PAGE_IDS.windowsLight);

  const fallback = resolveTargetPage('non-existent-id');
  assert.equal(fallback.id, ACTIVE_TRG_PAGE_ID);
  assert.equal(
    resolveTargetPage('non-existent-id', 'support-account').id,
    'support-account'
  );
  assert.ok(TRG_PAGE_LIST.length >= 4);
});

test('resolveTargetByTrigger maps entry triggers via App.Config and supports runtime overrides', () => {
  assert.equal(ACTIVE_TRG_PAGE_ID, 'windows-light');
  assert.equal(resolveTargetByTrigger('privacy-support'), 'support-privacy');
  assert.equal(resolveTargetByTrigger('account-help'), 'support-account');
  assert.equal(resolveTargetByTrigger('instagram-support'), 'support-help');
  assert.equal(resolveTargetByTrigger('manual'), ACTIVE_TRG_PAGE_ID);
  assert.equal(resolveTargetByTrigger(undefined), ACTIVE_TRG_PAGE_ID);

  // Runtime DB config override test
  assert.equal(
    resolveTargetByTrigger('promo-banner', {
      activeTrgPageId: 'support-privacy',
      triggerTargetMap: { 'promo-banner': 'support-account' },
    }),
    'support-account'
  );
  assert.equal(
    resolveTargetByTrigger('unmapped-trigger', {
      activeTrgPageId: 'support-privacy',
      triggerTargetMap: {},
    }),
    'support-privacy'
  );
});
