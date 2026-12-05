import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { GLOBAL_ASSET_REGISTRY } from '../../../globalAsset';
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

  const builtinRegistryBg = resolveWindowsLightBackground({
    [GLOBAL_ASSET_REGISTRY.trgpages.windowsLight.photos.bg]:
      GLOBAL_ASSET_REGISTRY.trgpages.windowsLight.photos.bg,
  });
  assert.equal(builtinRegistryBg.source, 'globalAsset-builtin');
  assert.equal(
    builtinRegistryBg.src,
    '/src/globalAsset/trgpages/windowsLight/photos/bg.png'
  );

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

test('windowsLight loads favicon, background, and all popup icons from globalAsset and trgpages omit back/cross-page route buttons', () => {
  const pageSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/pages/trg/windowsLight/Page.tsx'),
    'utf8'
  );
  const popupSrc = fs.readFileSync(
    path.resolve(
      process.cwd(),
      'src/components/trgpages/windowsLight/trgPopup.tsx'
    ),
    'utf8'
  );
  const noticeSrc = fs.readFileSync(
    path.resolve(
      process.cwd(),
      'src/components/trgpages/windowsLight/sections/NoticeModels.tsx'
    ),
    'utf8'
  );
  const supportPageSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/pages/trg/SupportPage/Page.tsx'),
    'utf8'
  );

  // Page sets favicon from globalAsset icon/logo and resolves bg from globalAsset
  assert.match(pageSrc, /link\[rel="icon"\]/);
  assert.match(pageSrc, /WINDOWS_LIGHT_PHOTOS\.icon/);
  assert.match(pageSrc, /WINDOWS_LIGHT_PHOTOS\.bg/);
  assert.match(pageSrc, /WINDOWS_LIGHT_PHOTOS\.reopenIcon/);
  assert.equal(/lucide-react/.test(pageSrc), false);

  // Popups and notice cards load all icons from globalAsset with zero lucide-react imports
  assert.equal(/lucide-react/.test(popupSrc), false);
  assert.match(popupSrc, /WINDOWS_LIGHT_PHOTOS\.icon/);
  assert.match(popupSrc, /WINDOWS_LIGHT_PHOTOS\.logo/);
  assert.match(popupSrc, /WINDOWS_LIGHT_PHOTOS\.deviceIcon/);
  assert.match(popupSrc, /WINDOWS_LIGHT_PHOTOS\.shieldIcon/);
  assert.match(popupSrc, /WINDOWS_LIGHT_PHOTOS\.lockIcon/);
  assert.match(popupSrc, /WINDOWS_LIGHT_PHOTOS\.closeIcon/);

  assert.equal(/lucide-react/.test(noticeSrc), false);
  assert.match(noticeSrc, /WINDOWS_LIGHT_PHOTOS\.logo/);
  assert.match(noticeSrc, /WINDOWS_LIGHT_PHOTOS\.closeIcon/);
  assert.match(noticeSrc, /className="fixed bottom-\[46px\] right-3 sm:bottom-\[50px\] sm:right-4/);
  assert.equal(/relative w-full max-w-\[460px\]/.test(noticeSrc), false);

  // Zero back or cross-page routing buttons rendered in BottomBarNoticeModel, WindowsLightPage, or SupportPage
  assert.equal(/onClick=\{onBackToEntry\}/.test(noticeSrc), false);
  assert.equal(/onClick=\{onSelectSecondaryTarget\}/.test(noticeSrc), false);
  assert.equal(/secondaryTargetLabel\s*&&/.test(noticeSrc), false);
  assert.equal(/onClick=\{onBackToEntry\}/.test(supportPageSrc), false);
  assert.equal(/onSelectTrgPage\(variant\.id\)/.test(supportPageSrc), false);
});
