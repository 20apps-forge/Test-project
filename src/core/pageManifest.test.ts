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
