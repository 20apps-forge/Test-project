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
} from './entryPages';
import { SUPPORT_TRG_PAGE_ID, WINDOWS_LIGHT_TRG_PAGE_ID } from './trgpages';

test('all entryPages and trgpages export unique, collision-free Page IDs synced with App.Config', () => {
  assert.equal(CHATS_ENTRY_PAGE_ID, ENTRY_PAGE_IDS.chats);
  assert.equal(INSTAGRAM_ENTRY_PAGE_ID, ENTRY_PAGE_IDS.instagram);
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
  assert.deepEqual(merged.routing.triggerTargetMap, { custom: 'support-account' });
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
  assert.equal(GLOBAL_APP_CONFIG.profiles.randomizeOnReload, false);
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

test('GLOBAL_APP_CONFIG.pages links all four per-page configs and resolveGlobalAppConfig safely merges/falls back', () => {
  assert.equal(GLOBAL_APP_CONFIG.pages['facebook-messenger'].entryPopup.brandTitle, 'facebook.');
  assert.equal(GLOBAL_APP_CONFIG.pages['instagram-direct'].inbox.title, 'Direct Messages');
  assert.equal(
    GLOBAL_APP_CONFIG.pages['support-center'].header.backToEntryLabel,
    'Back to Entry'
  );
  assert.equal(
    GLOBAL_APP_CONFIG.pages['windows-light-page'].mainDialogPopup.confirmLabel,
    'Confirm'
  );

  const merged = resolveGlobalAppConfig({
    pages: {
      'facebook-messenger': {
        entryPopup: { brandTitle: '  Meta Messenger  ' },
        sidebar: { searchPlaceholder: 'Find chats...' },
      },
      'support-center': {
        header: { backToEntryLabel: 'Return to Messenger' },
        overview: { topicsHeading: 'Featured Help Articles' },
      },
      'windows-light-page': {
        mainDialogPopup: { confirmLabel: 'Allow Demo' },
      },
    },
  });

  assert.equal(merged.pages['facebook-messenger'].entryPopup.brandTitle, 'Meta Messenger');
  assert.equal(merged.pages['facebook-messenger'].entryPopup.acceptLabel, 'Accept');
  assert.equal(merged.pages['facebook-messenger'].sidebar.searchPlaceholder, 'Find chats...');
  assert.equal(
    merged.pages['support-center'].header.backToEntryLabel,
    'Return to Messenger'
  );
  assert.equal(
    merged.pages['support-center'].overview.topicsHeading,
    'Featured Help Articles'
  );
  assert.equal(
    merged.pages['windows-light-page'].mainDialogPopup.confirmLabel,
    'Allow Demo'
  );

  // Corrupt / blank / prototype overrides fall back safely
  const fallback = resolveGlobalAppConfig({
    pages: JSON.parse(
      '{"__proto__":{"evil":"x"},"facebook-messenger":{"entryPopup":{"brandTitle":"   ","acceptLabel":123}}}'
    ),
  });
  assert.deepEqual(fallback, GLOBAL_APP_CONFIG);
});

test('validateAppConfigPatch validates nested pages patches and rejects invalid or removed dead fields', () => {
  const validPatch = validateAppConfigPatch({
    pages: {
      'facebook-messenger': {
        entryPopup: { acceptLabel: '  Continue  ' },
      },
      'instagram-direct': {
        thread: { activeSubtitle: 'Online now' },
      },
      'support-center': {
        header: { backToEntryLabel: 'Go Back' },
      },
      'windows-light-page': {
        bottomBarNotice: { backLabel: 'Return' },
      },
    },
  });
  assert.equal(validPatch.ok, true);
  if (validPatch.ok) {
    assert.equal(
      validPatch.patch.pages?.['facebook-messenger']?.entryPopup?.acceptLabel,
      'Continue'
    );
    assert.equal(
      validPatch.patch.pages?.['support-center']?.header?.backToEntryLabel,
      'Go Back'
    );
  }

  assert.equal(validateAppConfigPatch({ pages: 'not-object' }).ok, false);
  assert.equal(validateAppConfigPatch({ pages: { 'unknown-page': {} } }).ok, false);
  assert.equal(
    validateAppConfigPatch(JSON.parse('{"pages":{"__proto__":{"entryPopup":{}}}}')).ok,
    false
  );
  assert.equal(
    validateAppConfigPatch({
      pages: { 'facebook-messenger': { unknownSection: { x: 'y' } } },
    }).ok,
    false
  );
  assert.equal(
    validateAppConfigPatch({
      pages: { 'facebook-messenger': { entryPopup: { unknownField: 'abc' } } },
    }).ok,
    false
  );
  assert.equal(
    validateAppConfigPatch({
      pages: { 'facebook-messenger': { entryPopup: { acceptLabel: '   ' } } },
    }).ok,
    false
  );

  // Phase 03 (AUDIT25-12): removed dead config keys must be rejected
  assert.equal(
    validateAppConfigPatch({ popup: { showWorkspaceShortcut: true } }).ok,
    false
  );
  assert.equal(
    validateAppConfigPatch({
      pages: { 'facebook-messenger': { composer: { placeholder: 'Aa' } } },
    }).ok,
    false
  );
  assert.equal(
    validateAppConfigPatch({
      pages: { 'facebook-messenger': { infoPanel: { muteLabel: 'Mute' } } },
    }).ok,
    false
  );
  assert.equal(
    validateAppConfigPatch({
      pages: { 'instagram-direct': { thread: { sendLabel: 'Send' } } },
    }).ok,
    false
  );
  assert.equal(
    validateAppConfigPatch({
      pages: { 'support-center': { trgPopups: { 'support-notice': { title: 'Hi' } } } },
    }).ok,
    false
  );
  assert.equal(
    validateAppConfigPatch({
      pages: { 'support-center': { form: { submitLabel: 'Send' } } },
    }).ok,
    false
  );
  assert.equal(
    validateAppConfigPatch({
      pages: { 'windows-light-page': { bottomBarNotice: { workspaceLabel: 'Console' } } },
    }).ok,
    false
  );
});

test('Phase 01 (PROD-08): validateAppConfigPatch rejects unknown nested keys inside site, routing, popup, and profiles', () => {
  const badSite = validateAppConfigPatch({
    site: { appName: 'Messenger', unknownSiteField: 123 },
  });
  assert.equal(badSite.ok, false);

  const badRouting = validateAppConfigPatch({
    routing: { defaultView: 'chats', autoRoutingDelayMs: 1000 },
  });
  assert.equal(badRouting.ok, false);

  const badPopup = validateAppConfigPatch({
    popup: { enabled: true, bogusFlag: false },
  });
  assert.equal(badPopup.ok, false);

  const badProfiles = validateAppConfigPatch({
    profiles: { defaultMode: 'auto', extraKey: 'x' },
  });
  assert.equal(badProfiles.ok, false);

  const protoNested = validateAppConfigPatch(
    JSON.parse('{"routing":{"__proto__":{"polluted":true}}}')
  );
  assert.equal(protoNested.ok, false);
});

test('Phase 01 (BUG-01): resolveGlobalAppConfig replaces triggerTargetMap when provided and preserves base map when omitted', () => {
  const replaced = resolveGlobalAppConfig(
    {
      routing: {
        triggerTargetMap: {
          'account-help': 'windows-light',
        },
      },
    },
    GLOBAL_APP_CONFIG
  );

  assert.deepEqual(replaced.routing.triggerTargetMap, {
    'account-help': 'windows-light',
  });
  assert.equal('privacy-support' in replaced.routing.triggerTargetMap, false);
  assert.equal('manual' in replaced.routing.triggerTargetMap, false);

  const preserved = resolveGlobalAppConfig(
    { routing: { activeTrgPageId: 'support-privacy' } },
    GLOBAL_APP_CONFIG
  );
  assert.deepEqual(
    preserved.routing.triggerTargetMap,
    GLOBAL_APP_CONFIG.routing.triggerTargetMap
  );
});

test('CONFIG-SEPARATION Phase 01 (CFG-01): per-page entryPopup mixed fields (enabled, autoShowOnEntry, autoShowDelayMs) validate and resolve independently', () => {
  const valid = validateAppConfigPatch({
    pages: {
      'facebook-messenger': {
        entryPopup: {
          enabled: false,
          autoShowOnEntry: false,
          autoShowDelayMs: 1200.9,
          acceptLabel: '  Continue  ',
        },
      },
      'instagram-direct': {
        entryPopup: {
          enabled: true,
          autoShowOnEntry: false,
          autoShowDelayMs: 4500,
        },
      },
    },
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(
      valid.patch.pages?.['facebook-messenger']?.entryPopup?.enabled,
      false
    );
    assert.equal(
      valid.patch.pages?.['facebook-messenger']?.entryPopup?.autoShowDelayMs,
      1200
    );
    assert.equal(
      valid.patch.pages?.['instagram-direct']?.entryPopup?.autoShowOnEntry,
      false
    );
    assert.equal(
      valid.patch.pages?.['instagram-direct']?.entryPopup?.autoShowDelayMs,
      4500
    );
  }

  const merged = resolveGlobalAppConfig(
    valid.ok ? valid.patch : undefined,
    GLOBAL_APP_CONFIG
  );
  assert.equal(merged.pages['facebook-messenger'].entryPopup.enabled, false);
  assert.equal(
    merged.pages['facebook-messenger'].entryPopup.autoShowOnEntry,
    false
  );
  assert.equal(
    merged.pages['facebook-messenger'].entryPopup.autoShowDelayMs,
    1200
  );
  assert.equal(merged.pages['instagram-direct'].entryPopup.enabled, true);
  assert.equal(
    merged.pages['instagram-direct'].entryPopup.autoShowOnEntry,
    false
  );
  assert.equal(
    merged.pages['instagram-direct'].entryPopup.autoShowDelayMs,
    4500
  );

  // Reject malformed types, out-of-range delays, and forbidden keys
  assert.equal(
    validateAppConfigPatch({
      pages: { 'facebook-messenger': { entryPopup: { enabled: 'yes' } } },
    }).ok,
    false
  );
  assert.equal(
    validateAppConfigPatch({
      pages: { 'instagram-direct': { entryPopup: { autoShowOnEntry: 1 } } },
    }).ok,
    false
  );
  assert.equal(
    validateAppConfigPatch({
      pages: { 'facebook-messenger': { entryPopup: { autoShowDelayMs: -1 } } },
    }).ok,
    false
  );
  assert.equal(
    validateAppConfigPatch({
      pages: { 'instagram-direct': { entryPopup: { autoShowDelayMs: 250000 } } },
    }).ok,
    false
  );
  assert.equal(
    validateAppConfigPatch(
      JSON.parse('{"pages":{"facebook-messenger":{"__proto__":{"x":1}}}}')
    ).ok,
    false
  );
});
