import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { GLOBAL_APP_CONFIG, TRG_PAGE_IDS } from '../App.Config';
import { resolveTrgComponent } from './TrgPageRenderer';
import {
  ACTIVE_TRG_PAGE_ID,
  BUILTIN_TRG_ROUTE_METADATA,
  buildTargetRegistry,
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

test('buildTargetRegistry includes only routes from installed target manifests and drops uninstalled built-in routes (AUDIT20-12)', () => {
  const onlySupport = buildTargetRegistry([
    {
      schemaVersion: 1,
      pageId: TRG_PAGE_IDS.support,
      group: 'trg',
      folderName: 'SupportPage',
      routeIds: ['support-help', 'support-privacy', 'support-account'],
      meta: {
        title: 'Support',
        label: 'Support',
        description: 'Support target page',
      },
      assets: { photos: {}, videos: {}, audio: {} },
      config: { pageId: TRG_PAGE_IDS.support },
    },
  ]);

  assert.deepEqual(Object.keys(onlySupport).sort(), [
    'support-account',
    'support-help',
    'support-privacy',
  ]);
  assert.equal(
    Object.prototype.hasOwnProperty.call(onlySupport, 'windows-light'),
    false
  );
  assert.equal(
    onlySupport['support-help']?.title,
    BUILTIN_TRG_ROUTE_METADATA['support-help'].title
  );
  assert.ok((onlySupport['support-help']?.topics.length ?? 0) > 0);

  const onlyCustom = buildTargetRegistry([
    {
      schemaVersion: 1,
      pageId: 'custom-trg',
      group: 'trg',
      folderName: 'CustomTrg',
      routeIds: ['custom-route'],
      meta: {
        title: 'Custom Target',
        label: 'Custom',
        description: 'Custom target page',
        category: 'Custom Cat',
        responseEta: 'Instant',
      },
      assets: { photos: {}, videos: {}, audio: {} },
      config: { pageId: 'custom-trg' },
    },
  ]);

  assert.deepEqual(Object.keys(onlyCustom), ['custom-route']);
  assert.equal(onlyCustom['custom-route']?.title, 'Custom Target');
  assert.equal(onlyCustom['custom-route']?.category, 'Custom Cat');
  assert.equal(onlyCustom['custom-route']?.responseEta, 'Instant');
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

test('Phase 04 (BUG-06): TrgPageRenderer decouples SUPPORT_TRG_PAGE_ID import and falls back to installed manifests', () => {
  const rendererSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/trgCore/TrgPageRenderer.tsx'),
    'utf8'
  );
  assert.equal(
    rendererSrc.includes("from '../trgpages'"),
    false,
    'TrgPageRenderer.tsx must not statically import SUPPORT_TRG_PAGE_ID'
  );

  const DummyWindowsLight = () => null;
  const resolved = resolveTrgComponent(
    TRG_PAGE_IDS.support,
    { [TRG_PAGE_IDS.windowsLight]: DummyWindowsLight },
    [
      {
        schemaVersion: 1,
        pageId: TRG_PAGE_IDS.windowsLight,
        group: 'trg',
        folderName: 'windowsLight',
        routeIds: ['windows-light'],
        meta: { title: 'DemoDesk', label: 'DemoDesk', description: 'Mockup' },
        assets: { photos: {}, videos: {}, audio: {} },
        config: { pageId: TRG_PAGE_IDS.windowsLight },
      },
    ]
  );
  assert.equal(resolved, DummyWindowsLight);
});
