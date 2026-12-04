import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PageManifestJson,
  resolveConfigFromShape,
  validateConfigPatchAgainstShape,
  validatePageManifest,
} from './pageManifest';

const SAMPLE_CONFIG = {
  pageId: 'demo-page',
  header: {
    title: 'Demo Title',
    maxItems: 10,
    showBadge: true,
  },
  popups: {
    notice: {
      id: 'notice',
      message: 'Default notice',
    },
  },
};

test('resolveConfigFromShape merges valid nested overrides and falls back on invalid types', () => {
  const merged = resolveConfigFromShape(SAMPLE_CONFIG, {
    pageId: 'hijack-id',
    header: {
      title: '  Updated Title  ',
      maxItems: 'not-a-number',
      showBadge: false,
    },
    popups: {
      notice: {
        id: 'hijack-popup',
        message: 'Custom notice',
      },
    },
  });

  assert.equal(merged.pageId, 'demo-page');
  assert.equal(merged.header.title, 'Updated Title');
  assert.equal(merged.header.maxItems, 10);
  assert.equal(merged.header.showBadge, false);
  assert.equal(merged.popups.notice.id, 'notice');
  assert.equal(merged.popups.notice.message, 'Custom notice');
});

test('validateConfigPatchAgainstShape accepts valid partial patches and rejects unknown or prototype keys', () => {
  const okRes = validateConfigPatchAgainstShape(
    SAMPLE_CONFIG,
    {
      header: { title: 'New Title', maxItems: 25, showBadge: false },
    },
    'pages.demo-page'
  );
  assert.equal(okRes.ok, true);

  const badType = validateConfigPatchAgainstShape(
    SAMPLE_CONFIG,
    { header: { maxItems: '25' } },
    'pages.demo-page'
  );
  assert.equal(badType.ok, false);

  const unknownKey = validateConfigPatchAgainstShape(
    SAMPLE_CONFIG,
    { header: { unknownField: 'x' } },
    'pages.demo-page'
  );
  assert.equal(unknownKey.ok, false);

  const protoAttack = validateConfigPatchAgainstShape(
    SAMPLE_CONFIG,
    JSON.parse('{"__proto__":{"polluted":true}}'),
    'pages.demo-page'
  );
  assert.equal(protoAttack.ok, false);
});

test('validatePageManifest accepts valid JSON manifest and rejects malformed manifests', () => {
  const valid: PageManifestJson = {
    schemaVersion: 1,
    pageId: 'demo-page',
    group: 'entry',
    folderName: 'DemoPage',
    routeIds: ['demo-page'],
    meta: {
      title: 'Demo Page',
      label: 'Demo',
      description: 'Sample manifest',
      providerName: 'Demo Provider',
    },
    assets: { photos: {}, videos: {}, audio: {} },
    config: SAMPLE_CONFIG,
  };

  assert.equal(validatePageManifest(valid).ok, true);
  assert.equal(validatePageManifest({ ...valid, schemaVersion: 2 }).ok, false);
  assert.equal(validatePageManifest({ ...valid, pageId: 'bad id!' }).ok, false);
  assert.equal(validatePageManifest({ ...valid, group: 'other' }).ok, false);
  assert.equal(
    validatePageManifest({ ...valid, folderName: '../badFolder' }).ok,
    false
  );
  assert.equal(validatePageManifest({ ...valid, routeIds: [] }).ok, false);
  assert.equal(
    validatePageManifest({ ...valid, routeIds: ['demo-page', 'demo-page'] }).ok,
    false
  );
  assert.equal(
    validatePageManifest({
      ...valid,
      config: { ...SAMPLE_CONFIG, pageId: 'mismatched-page-id' },
    }).ok,
    false
  );
  assert.equal(
    validatePageManifest({ ...valid, extraRootProp: true }).ok,
    false
  );
  assert.equal(
    validatePageManifest({
      ...valid,
      meta: { ...valid.meta, extraMetaProp: 'x' },
    }).ok,
    false
  );
  assert.equal(
    validatePageManifest({
      ...valid,
      meta: { ...valid.meta, category: '   ' },
    }).ok,
    false
  );
  assert.equal(
    validatePageManifest({
      ...valid,
      assets: { ...valid.assets, extraAssetMap: {} },
    }).ok,
    false
  );
  assert.equal(
    validatePageManifest({
      ...valid,
      config: JSON.parse(
        '{"pageId":"demo-page","nested":{"__proto__":{"polluted":true}}}'
      ),
    }).ok,
    false
  );
  assert.equal(
    validatePageManifest({
      ...valid,
      config: {
        ...SAMPLE_CONFIG,
        nested: { constructor: { prototype: {} } },
      },
    }).ok,
    false
  );
});

test('validateConfigPatchAgainstShape and resolveConfigFromShape harden array config values against prototype keys and type mismatches (AUDIT20-16)', () => {
  const ARRAY_CONFIG = {
    pageId: 'array-page',
    tags: ['alpha', 'beta'],
    counts: [1, 2],
    flags: [true],
    cards: [{ id: 'c1', label: 'Card 1', weight: 10 }],
    untypedList: [] as unknown[],
  };

  // Valid typed arrays pass and trim strings
  const validPatch = validateConfigPatchAgainstShape(
    ARRAY_CONFIG,
    {
      tags: ['  one ', 'two'],
      counts: [5, 10],
      flags: [false, true],
      cards: [{ id: 'c2', label: '  Card 2 ', weight: 20 }],
    },
    'pages.array-page'
  );
  assert.equal(validPatch.ok, true);
  if (validPatch.ok) {
    assert.deepEqual(validPatch.patch.tags, ['one', 'two']);
    assert.deepEqual(validPatch.patch.cards, [
      { id: 'c2', label: 'Card 2', weight: 20 },
    ]);
  }

  // Prototype keys inside array elements rejected (both typed and untyped arrays)
  const protoInUntyped = validateConfigPatchAgainstShape(
    ARRAY_CONFIG,
    JSON.parse('{"untypedList":[{"__proto__":{"polluted":true}}]}'),
    'pages.array-page'
  );
  assert.equal(protoInUntyped.ok, false);

  const ctorInCards = validateConfigPatchAgainstShape(
    ARRAY_CONFIG,
    { cards: [{ constructor: { prototype: {} } }] },
    'pages.array-page'
  );
  assert.equal(ctorInCards.ok, false);

  // Element type mismatches rejected
  assert.equal(
    validateConfigPatchAgainstShape(
      ARRAY_CONFIG,
      { tags: ['ok', 123] },
      'pages.array-page'
    ).ok,
    false
  );
  assert.equal(
    validateConfigPatchAgainstShape(
      ARRAY_CONFIG,
      { tags: ['   '] },
      'pages.array-page'
    ).ok,
    false
  );
  assert.equal(
    validateConfigPatchAgainstShape(
      ARRAY_CONFIG,
      { counts: [1, Number.NaN] },
      'pages.array-page'
    ).ok,
    false
  );
  assert.equal(
    validateConfigPatchAgainstShape(
      ARRAY_CONFIG,
      { flags: [true, 'false'] },
      'pages.array-page'
    ).ok,
    false
  );
  assert.equal(
    validateConfigPatchAgainstShape(
      ARRAY_CONFIG,
      { cards: [{ id: 'c3', unknownField: 'nope' }] },
      'pages.array-page'
    ).ok,
    false
  );

  // resolveConfigFromShape safely falls back on forbidden keys or invalid element types
  const resolved = resolveConfigFromShape(
    ARRAY_CONFIG,
    JSON.parse(
      '{"tags":["valid",123],"counts":[9,8],"untypedList":[{"__proto__":{"polluted":true}}],"cards":[{"id":"c9","label":"  Custom ","weight":42}]}'
    )
  );
  assert.deepEqual(resolved.tags, ['alpha', 'beta']);
  assert.deepEqual(resolved.counts, [9, 8]);
  assert.deepEqual(resolved.untypedList, []);
  assert.deepEqual(resolved.cards, [{ id: 'c9', label: 'Custom', weight: 42 }]);
});
