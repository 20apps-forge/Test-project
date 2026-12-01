import assert from 'node:assert/strict';
import test from 'node:test';
import {
  resolveWindowsLightBackground,
  WINDOWS_LIGHT_FALLBACK_BG_URL,
} from './backgroundResolver';
import { WINDOWS_LIGHT_NOTICE_MODELS } from './sections';
import { WINDOWS_LIGHT_TRG_POPUPS } from './trgPopup';

test('resolveWindowsLightBackground uses remote fallback URL when no globalAsset bg.* file exists', () => {
  const result = resolveWindowsLightBackground({});
  assert.equal(result.source, 'remote-fallback');
  assert.equal(result.src, WINDOWS_LIGHT_FALLBACK_BG_URL);
});

test('resolveWindowsLightBackground prefers local globalAsset bg.<ext> built-in background over fallback URL', () => {
  const pngRes = resolveWindowsLightBackground({
    '/src/globalAsset/trgpages/windowsLight/photos/bg.png': '/assets/bg.png',
  });
  assert.equal(pngRes.source, 'globalAsset-builtin');
  assert.equal(pngRes.src, '/assets/bg.png');

  const priorityRes = resolveWindowsLightBackground({
    '/src/globalAsset/trgpages/windowsLight/bg.jpg': '/assets/bg.jpg',
    '/src/globalAsset/trgpages/windowsLight/photos/bg.webp': '/assets/bg.webp',
  });
  assert.equal(priorityRes.source, 'globalAsset-builtin');
  assert.equal(priorityRes.src, '/assets/bg.webp');

  const ignoredOtherFile = resolveWindowsLightBackground({
    '/src/globalAsset/trgpages/windowsLight/photos/other.png': '/assets/other.png',
  });
  assert.equal(ignoredOtherFile.source, 'remote-fallback');
  assert.equal(ignoredOtherFile.src, WINDOWS_LIGHT_FALLBACK_BG_URL);
});

test('windowsLight registers 2 trgPopups and 2 distinct noticeModels', () => {
  assert.equal(Object.keys(WINDOWS_LIGHT_TRG_POPUPS).length, 2);
  assert.equal(Object.keys(WINDOWS_LIGHT_NOTICE_MODELS).length, 2);
});
