import test from 'node:test';
import assert from 'node:assert/strict';
import { GLOBAL_APP_CONFIG, TRG_PAGE_IDS } from '../App.Config';
import {
  ACTIVE_TRG_PAGE_ID,
  mergeInstalledTargetManifests,
  resolveTargetByTrigger,
  resolveTargetPage,
  TRG_PAGE_LIST,
  TRG_PAGE_REGISTRY,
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
  assert.equal(TRG_PAGE_LIST.length, Object.keys(TRG_PAGE_REGISTRY).length);
});

test('mergeInstalledTargetManifests appends newly installed target manifests before list snapshot', () => {
  const clonedRegistry = { ...TRG_PAGE_REGISTRY } as Record<
    string,
    (typeof TRG_PAGE_LIST)[number]
  >;
  mergeInstalledTargetManifests(clonedRegistry, [
    {
      schemaVersion: 1,
      pageId: 'billing-help-page',
      group: 'trg',
      folderName: 'BillingHelpPage',
      routeIds: ['billing-help', 'billing-refund'],
      meta: {
        title: 'Billing Help',
        label: 'Billing',
        description: 'Billing and refund target page',
        category: 'Payments',
        responseEta: 'Under 5 min',
      },
      assets: { photos: {}, videos: {}, audio: {} },
      config: { pageId: 'billing-help-page' },
    },
  ]);

  const dynamicList = Object.values(clonedRegistry);
  assert.ok(dynamicList.some((p) => String(p.id) === 'billing-help'));
  assert.ok(dynamicList.some((p) => String(p.id) === 'billing-refund'));
  assert.equal(String(clonedRegistry['billing-help']?.componentPageId), 'billing-help-page');
  assert.equal(clonedRegistry['billing-help']?.category, 'Payments');
  assert.equal(clonedRegistry['billing-help']?.responseEta, 'Under 5 min');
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
