import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  CHATS_LOCAL_AVATAR_POOL,
  GLOBAL_ASSET_REGISTRY,
  getChatsAvatarPool,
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

  const support = getPageAssets('trgpages', 'SupportPage');
  assert.equal(support.basePath, 'src/globalAsset/trgpages/SupportPage');

  const windowsLight = getPageAssets('trgpages', 'windowsLight');
  assert.equal(windowsLight.basePath, 'src/globalAsset/trgpages/windowsLight');
  assert.deepEqual(Object.keys(windowsLight.photos).sort(), [
    'bg',
    'closeIcon',
    'deviceIcon',
    'icon',
    'lockIcon',
    'logo',
    'reopenIcon',
    'shieldIcon',
  ]);
  for (const [assetKey, assetUrl] of Object.entries(windowsLight.photos)) {
    const absAssetPath = path.resolve(
      process.cwd(),
      assetUrl.replace(/^\/+/, '')
    );
    assert.equal(
      fs.existsSync(absAssetPath),
      true,
      `Expected windowsLight asset ${assetKey} at ${absAssetPath} to exist`
    );
    const bytes = fs.readFileSync(absAssetPath);
    if (assetUrl.endsWith('.png')) {
      assert.equal(bytes[0], 0x89, `Invalid PNG header byte 0 in ${assetKey}`);
      assert.equal(bytes[1], 0x50, `Invalid PNG header byte 1 in ${assetKey}`);
      assert.equal(bytes[2], 0x4e, `Invalid PNG header byte 2 in ${assetKey}`);
      assert.equal(bytes[3], 0x47, `Invalid PNG header byte 3 in ${assetKey}`);
    } else if (assetUrl.endsWith('.svg')) {
      assert.match(bytes.toString('utf8'), /<svg\b/i);
    }
  }
  assert.ok(
    fs.statSync(
      path.resolve(
        process.cwd(),
        'src/globalAsset/trgpages/windowsLight/photos/bg.png'
      )
    ).size > 50_000,
    'Downloaded windowsLight bg.png must be present on disk'
  );

  assert.equal(
    windowsLight.audio.bgMusic,
    '/src/globalAsset/trgpages/windowsLight/audio/win.mp3'
  );
  const absWinMp3 = path.resolve(
    process.cwd(),
    windowsLight.audio.bgMusic.replace(/^\/+/, '')
  );
  assert.equal(
    fs.existsSync(absWinMp3),
    true,
    'Downloaded windowsLight win.mp3 must exist on disk'
  );
  const mp3Bytes = fs.readFileSync(absWinMp3);
  assert.ok(mp3Bytes.length > 10_000, 'win.mp3 must be a non-empty MP3 file');
  const hasId3Header =
    mp3Bytes[0] === 0x49 && mp3Bytes[1] === 0x44 && mp3Bytes[2] === 0x33;
  const hasMpegSyncHeader = mp3Bytes[0] === 0xff && (mp3Bytes[1] & 0xe0) === 0xe0;
  assert.equal(
    hasId3Header || hasMpegSyncHeader,
    true,
    'win.mp3 must begin with a valid ID3 or MPEG audio frame sync header'
  );

  assert.equal(getPageAssets('entryPages', 'WorkspacePage' as never), null);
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

test('getChatsAvatarPool registers 12 unique local girl avatars existing on disk as valid JPEGs', () => {
  const pool = getChatsAvatarPool();
  assert.equal(pool, CHATS_LOCAL_AVATAR_POOL);
  assert.equal(pool.length, 12);
  assert.equal(new Set(pool).size, 12);

  const contentHashes = new Set<string>();
  for (const urlPath of pool) {
    assert.match(
      urlPath,
      /^\/src\/globalAsset\/entryPages\/ChatsPage\/photos\/avatars\/girl-\d{2}\.jpg$/
    );
    const absPath = path.resolve(process.cwd(), urlPath.replace(/^\/+/, ''));
    assert.equal(fs.existsSync(absPath), true, `Missing avatar file: ${absPath}`);
    const bytes = fs.readFileSync(absPath);
    assert.ok(bytes.length > 1000, `Avatar file too small: ${absPath}`);
    assert.equal(bytes[0], 0xff, `Invalid JPEG SOI byte 0 in ${absPath}`);
    assert.equal(bytes[1], 0xd8, `Invalid JPEG SOI byte 1 in ${absPath}`);
    contentHashes.add(crypto.createHash('sha256').update(bytes).digest('hex'));
  }

  assert.equal(contentHashes.size, 12, 'All 12 local girl avatars must be unique images');
});
