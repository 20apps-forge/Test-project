import assert from 'node:assert/strict';
import test from 'node:test';
import {
  APP_CONFIG_SCHEMA_VERSION,
  ENTRY_PAGE_IDS,
  GLOBAL_APP_CONFIG,
  PROVIDER_ENTRY_PAGE_IDS,
  resolveGlobalAppConfig,
  TRG_PAGE_IDS,
  TRG_ROUTE_IDS,
  validateAppConfigPatch,
} from './App.Config';
import {
  CHATS_ENTRY_PAGE_ID,
  INSTAGRAM_ENTRY_PAGE_ID,
  WORKSPACE_ENTRY_PAGE_ID,
} from './entryPages';
import { SUPPORT_TRG_PAGE_ID, WINDOWS_LIGHT_TRG_PAGE_ID } from './trgpages';

test('all entryPages and trgpages export unique, collision-free Page IDs synced with App.Config', () => {
  assert.equal(CHATS_ENTRY_PAGE_ID, ENTRY_PAGE_IDS.chats);
  assert.equal(INSTAGRAM_ENTRY_PAGE_ID, ENTRY_PAGE_IDS.instagram);
  assert.equal(WORKSPACE_ENTRY_PAGE_ID, ENTRY_PAGE_IDS.workspace);
  assert.equal(SUPPORT_TRG_PAGE_ID, TRG_PAGE_IDS.support);
  assert.equal(WINDOWS_LIGHT_TRG_PAGE_ID, TRG_PAGE_IDS.windowsLight);

  const allUniqueIds = [
    ...Object.values(ENTRY_PAGE_IDS),
    ...Object.values(TRG_PAGE_IDS),
    ...Object.values(TRG_ROUTE_IDS),
  ];
  assert.equal(
    new Set(allUniqueIds).size,
    allUniqueIds.length,
    'Every entry page ID, target page ID, and target route ID must be globally unique'
  );
  assert.deepEqual([...PROVIDER_ENTRY_PAGE_IDS], [
    'facebook-messenger',
    'instagram-direct',
  ]);
});

test('GLOBAL_APP_CONFIG is 100% JSON-serializable for future Database storage', () => {
  const serialized = JSON.stringify(GLOBAL_APP_CONFIG);
  const parsed = JSON.parse(serialized);
  assert.deepEqual(parsed, GLOBAL_APP_CONFIG);
  assert.equal(parsed.schemaVersion, APP_CONFIG_SCHEMA_VERSION);
});

test('resolveGlobalAppConfig merges valid DB overrides and safely falls back on invalid values', () => {
  const merged = resolveGlobalAppConfig({
    site: { appName: 'Custom Portal', defaultChatId: 2 },
    routing: {
      activeEntryPageId: 'instagram-direct',
      activeTrgPageId: 'support-privacy',
      allowUrlOverride: false,
      autoTrgRouting: true,
      autoTrgRoutingDelayMs: 3500,
      triggerTargetMap: { custom: 'support-account' },
    },
    popup: {
      enabled: false,
      autoShowOnEntry: false,
      autoShowDelayMs: 4200,
      continueLabel: 'Proceed',
    },
    profiles: {
      defaultMode: 'builtin',
      defaultScope: 'direct',
      randomizeOnReload: false,
      apiTimeoutMs: 4500,
    },
  });

  assert.equal(merged.site.appName, 'Custom Portal');
  assert.equal(merged.site.defaultChatId, 2);
  assert.equal(merged.routing.activeEntryPageId, 'instagram-direct');
  assert.equal(merged.routing.activeTrgPageId, 'support-privacy');
  assert.equal(merged.routing.allowUrlOverride, false);
  assert.equal(merged.routing.autoTrgRouting, true);
  assert.equal(merged.routing.autoTrgRoutingDelayMs, 3500);
  assert.equal(merged.routing.triggerTargetMap.custom, 'support-account');
  assert.equal(merged.routing.triggerTargetMap['privacy-support'], 'support-privacy');
  assert.equal(merged.popup.enabled, false);
  assert.equal(merged.popup.autoShowOnEntry, false);
  assert.equal(merged.popup.autoShowDelayMs, 4200);
  assert.equal(merged.popup.continueLabel, 'Proceed');
  assert.equal(merged.profiles.defaultMode, 'builtin');
  assert.equal(merged.profiles.defaultScope, 'direct');
  assert.equal(merged.profiles.randomizeOnReload, false);
  assert.equal(merged.profiles.apiTimeoutMs, 4500);

  // Corrupt DB values must safely fall back without throwing
  const safeFallback = resolveGlobalAppConfig({
    site: { appName: '   ', defaultChatId: -5 },
    routing: {
      defaultView: 'invalid-view' as never,
      activeEntryPageId: 'unknown-entry' as never,
      activeTrgPageId: 'unknown-trg' as never,
      autoTrgRouting: 'yes' as never,
      autoTrgRoutingDelayMs: -50,
    },
    popup: {
      autoShowDelayMs: -100,
    },
    profiles: {
      defaultMode: 'bogus' as never,
      apiTimeoutMs: 50,
    },
  });

  assert.deepEqual(safeFallback, GLOBAL_APP_CONFIG);
});

test('validateAppConfigPatch accepts valid patches and rejects unregistered Page IDs or bad types', () => {
  const okRes = validateAppConfigPatch({
    routing: {
      activeEntryPageId: 'instagram-direct',
      activeTrgPageId: 'support-account',
      autoTrgRouting: true,
      autoTrgRoutingDelayMs: 2500,
    },
    popup: { autoShowOnEntry: true, autoShowDelayMs: 3000 },
    profiles: { defaultMode: 'builtin', randomizeOnReload: false },
  });
  assert.equal(okRes.ok, true);

  const badAutoRoutingFlag = validateAppConfigPatch({
    routing: { autoTrgRouting: 'on' },
  });
  assert.equal(badAutoRoutingFlag.ok, false);

  const badAutoRoutingDelayNeg = validateAppConfigPatch({
    routing: { autoTrgRoutingDelayMs: -10 },
  });
  assert.equal(badAutoRoutingDelayNeg.ok, false);

  const badAutoRoutingDelayHigh = validateAppConfigPatch({
    routing: { autoTrgRoutingDelayMs: 250000 },
  });
  assert.equal(badAutoRoutingDelayHigh.ok, false);

  const badPopupDelayNegative = validateAppConfigPatch({
    popup: { autoShowDelayMs: -1 },
  });
  assert.equal(badPopupDelayNegative.ok, false);

  const badPopupDelayTooHigh = validateAppConfigPatch({
    popup: { autoShowDelayMs: 500000 },
  });
  assert.equal(badPopupDelayTooHigh.ok, false);

  const badPopupAutoShow = validateAppConfigPatch({
    popup: { autoShowOnEntry: 'yes' },
  });
  assert.equal(badPopupAutoShow.ok, false);

  const badEntry = validateAppConfigPatch({
    routing: { activeEntryPageId: 'tiktok-dm' },
  });
  assert.equal(badEntry.ok, false);

  const badTrg = validateAppConfigPatch({
    routing: { activeTrgPageId: 'unknown-page' },
  });
  assert.equal(badTrg.ok, false);

  const badTimeout = validateAppConfigPatch({
    profiles: { apiTimeoutMs: 999999 },
  });
  assert.equal(badTimeout.ok, false);

  const badRoot = validateAppConfigPatch('not-an-object');
  assert.equal(badRoot.ok, false);

  const badSection = validateAppConfigPatch({ routng: { defaultView: 'chats' } });
  assert.equal(badSection.ok, false);

  const badTriggerKey = validateAppConfigPatch({
    routing: { triggerTargetMap: { constructor: 'support-help' } },
  });
  assert.equal(badTriggerKey.ok, false);
});
