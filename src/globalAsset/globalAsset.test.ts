import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  GLOBAL_ASSET_REGISTRY,
  getPageAssetMediaPath,
  getPageAssets,
} from './index';

test('GLOBAL_ASSET_REGISTRY maps all entryPages and trgpages bundles cleanly', () => {
  const chats = getPageAssets('entryPages', 'ChatsPage');
  assert.equal(chats.basePath, 'src/globalAsset/entryPages/ChatsPage');
  assert.equal(
    chats.photos.logo,
    '/src/globalAsset/entryPages/ChatsPage/photos/logo.webp'
  );
  assert.equal(
    fs.existsSync(
      path.resolve(process.cwd(), 'src/globalAsset/entryPages/ChatsPage/photos/logo.webp')
    ),
    true
  );

  const instagram = getPageAssets('entryPages', 'InstagramEntryPage');
  assert.equal(
    instagram.basePath,
    'src/globalAsset/entryPages/InstagramEntryPage'
  );

  const workspace = getPageAssets('entryPages', 'WorkspacePage');
  assert.equal(workspace.basePath, 'src/globalAsset/entryPages/WorkspacePage');

  const support = getPageAssets('trgpages', 'SupportPage');
  assert.equal(support.basePath, 'src/globalAsset/trgpages/SupportPage');

  assert.equal(getPageAssets('entryPages', 'MissingPage' as never), null);
});

test('getPageAssetMediaPath resolves media paths and matching folders exist on disk', () => {
  const mediaTypes = ['photos', 'videos', 'audio'] as const;
  const allBundles = [
    ...Object.values(GLOBAL_ASSET_REGISTRY.entryPages),
    ...Object.values(GLOBAL_ASSET_REGISTRY.trgpages),
  ];

  for (const bundle of allBundles) {
    for (const mediaType of mediaTypes) {
      const folderPath = getPageAssetMediaPath(
        bundle.scope,
        bundle.pageName,
        mediaType
      );
      assert.ok(folderPath);
      assert.equal(
        fs.existsSync(path.resolve(process.cwd(), folderPath)),
        true,
        `Expected directory ${folderPath} to exist`
      );
    }
  }

  assert.equal(
    getPageAssetMediaPath('trgpages', 'SupportPage', 'photos', 'banner.png'),
    'src/globalAsset/trgpages/SupportPage/photos/banner.png'
  );
  assert.equal(
    getPageAssetMediaPath('trgpages', 'UnknownPage', 'audio', 'tone.mp3'),
    null
  );
});
