import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { GLOBAL_ASSET_REGISTRY } from '../../../globalAsset';
import {
  resolveWindowsLightBackground,
  WINDOWS_LIGHT_FALLBACK_BG_URL,
} from './backgroundResolver';
import {
  resolveWindowsLightAudio,
  WINDOWS_LIGHT_FALLBACK_AUDIO_URL,
} from './audioResolver';
import { WINDOWS_LIGHT_NOTICE_MODELS } from './sections';
import { WINDOWS_LIGHT_TRG_POPUPS } from './trgPopup';
import { WINDOWS_LIGHT_PAGE_CONFIG } from './page.config';
import { resolveWindowsLightPopupDefaults } from '../../../pages/trg/windowsLight/Page';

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

test('POPUP-SETTINGS-HYBRID Phase 03 (POP-03, ERR-POP-05): windowsLight popup controls, delay clamping, TrgPageRenderer forwarding & showCloseIcon', () => {
  // 1. Default values from WINDOWS_LIGHT_PAGE_CONFIG
  const defaults = resolveWindowsLightPopupDefaults(WINDOWS_LIGHT_PAGE_CONFIG);
  assert.deepEqual(defaults, {
    topBannerEnabled: true,
    mainDialogEnabled: true,
    mainDialogDelayMs: 0,
    confirmActionFeedback: true,
    floatingNoticeEnabled: true,
    bottomBarEnabled: true,
    showReopenButton: true,
  });

  // 2. Custom overrides + truncation/clamping
  const custom = resolveWindowsLightPopupDefaults({
    ...WINDOWS_LIGHT_PAGE_CONFIG,
    topBannerPopup: { ...WINDOWS_LIGHT_PAGE_CONFIG.topBannerPopup, enabled: false },
    mainDialogPopup: {
      ...WINDOWS_LIGHT_PAGE_CONFIG.mainDialogPopup,
      enabled: true,
      autoShowDelayMs: 1850.9,
      confirmActionFeedback: false,
    },
    floatingCardNotice: {
      ...WINDOWS_LIGHT_PAGE_CONFIG.floatingCardNotice,
      enabled: false,
    },
    bottomBarNotice: {
      ...WINDOWS_LIGHT_PAGE_CONFIG.bottomBarNotice,
      enabled: false,
    },
    emptyState: {
      ...WINDOWS_LIGHT_PAGE_CONFIG.emptyState,
      showReopenButton: false,
    },
  });
  assert.deepEqual(custom, {
    topBannerEnabled: false,
    mainDialogEnabled: true,
    mainDialogDelayMs: 1850,
    confirmActionFeedback: false,
    floatingNoticeEnabled: false,
    bottomBarEnabled: false,
    showReopenButton: false,
  });

  // 3. Negative, >120000, and NaN delay sanitization + corrupt fallback
  const negativeClamped = resolveWindowsLightPopupDefaults({
    ...WINDOWS_LIGHT_PAGE_CONFIG,
    mainDialogPopup: {
      ...WINDOWS_LIGHT_PAGE_CONFIG.mainDialogPopup,
      autoShowDelayMs: -500,
    },
  });
  assert.equal(negativeClamped.mainDialogDelayMs, 0);

  const highClamped = resolveWindowsLightPopupDefaults({
    ...WINDOWS_LIGHT_PAGE_CONFIG,
    mainDialogPopup: {
      ...WINDOWS_LIGHT_PAGE_CONFIG.mainDialogPopup,
      autoShowDelayMs: 999999,
    },
  });
  assert.equal(highClamped.mainDialogDelayMs, 120000);

  const nanFallback = resolveWindowsLightPopupDefaults({
    ...WINDOWS_LIGHT_PAGE_CONFIG,
    mainDialogPopup: {
      ...WINDOWS_LIGHT_PAGE_CONFIG.mainDialogPopup,
      autoShowDelayMs: Number.NaN,
    },
  });
  assert.equal(
    nanFallback.mainDialogDelayMs,
    WINDOWS_LIGHT_PAGE_CONFIG.mainDialogPopup.autoShowDelayMs
  );

  // 4. Verify App.tsx & TrgPageRenderer forward popupConfig and windowsLight components wire showCloseIcon + Escape
  const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');
  const trgRendererSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/trgCore/TrgPageRenderer.tsx'),
    'utf8'
  );
  const pageSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/pages/trg/windowsLight/Page.tsx'),
    'utf8'
  );
  const popupSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/trgpages/windowsLight/trgPopup.tsx'),
    'utf8'
  );
  const noticeSrc = fs.readFileSync(
    path.resolve(
      process.cwd(),
      'src/components/trgpages/windowsLight/sections/NoticeModels.tsx'
    ),
    'utf8'
  );

  assert.equal(appSrc.includes('popupConfig={appConfig.popup}'), true);
  assert.equal(trgRendererSrc.includes('popupConfig={props.popupConfig}'), true);
  assert.equal(pageSrc.includes('resolveWindowsLightPopupDefaults(pageConfig)'), true);
  assert.equal(pageSrc.includes('resolvePopupDismissPolicy(popupConfig)'), true);
  assert.equal(pageSrc.includes('showCloseIcon={dismissPolicy.showCloseIcon}'), true);
  assert.equal(pageSrc.includes('showIgnoreButton={dismissPolicy.showIgnoreButton}'), true);
  assert.equal(pageSrc.includes('allowEscapeClose={dismissPolicy.allowEscapeClose}'), true);
  assert.equal(pageSrc.includes('if (!popupDefaults.confirmActionFeedback)'), true);
  assert.equal(pageSrc.includes('{canReopenAny && ('), true);
  assert.equal(popupSrc.includes('onClose && showCloseIcon'), true);
  assert.equal(popupSrc.includes('{showCloseIcon && ('), true);
  assert.equal(popupSrc.includes('{showIgnoreButton && ('), true);
  assert.equal(popupSrc.includes('if (allowEscapeClose)'), true);
  assert.equal(popupSrc.includes("event.key === 'Escape'"), true);
  assert.equal(noticeSrc.includes('{showCloseIcon && ('), true);
  // SYNC-08: bottomBarNotice.enabled and Escape support on TopBannerTrgPopup + FloatingCardNoticeModel
  assert.equal(pageSrc.includes('isOpen={popupDefaults.bottomBarEnabled}'), true);
  assert.equal(
    pageSrc.includes('allowEscapeClose={dismissPolicy.allowEscapeClose && !isMainDialogOpen}'),
    true
  );
  assert.equal(noticeSrc.includes('allowEscapeClose = false'), true);
  assert.equal(noticeSrc.includes("event.key === 'Escape'"), true);
});

test('WINDOWS-LIGHT-BG-AUDIO: resolves local globalAsset win.mp3 first, falls back to Cloudinary URL, and wires continuous full-volume playback with zero mute UI', () => {
  // 1. Remote fallback when no local win.<ext> exists
  const fallbackRes = resolveWindowsLightAudio({});
  assert.equal(fallbackRes.source, 'remote-fallback');
  assert.equal(fallbackRes.src, WINDOWS_LIGHT_FALLBACK_AUDIO_URL);
  assert.equal(
    fallbackRes.src,
    'https://res.cloudinary.com/qunqg4us/video/upload/v1797375296/win.mp3'
  );

  // 2. Local globalAsset built-in preferred over fallback URL
  const builtinRes = resolveWindowsLightAudio({
    [GLOBAL_ASSET_REGISTRY.trgpages.windowsLight.audio.bgMusic]:
      GLOBAL_ASSET_REGISTRY.trgpages.windowsLight.audio.bgMusic,
  });
  assert.equal(builtinRes.source, 'globalAsset-builtin');
  assert.equal(
    builtinRes.src,
    '/src/globalAsset/trgpages/windowsLight/audio/win.mp3'
  );

  // 3. Extension priority favors mp3 over wav, and ignores unrelated filenames
  const priorityRes = resolveWindowsLightAudio({
    '/src/globalAsset/trgpages/windowsLight/audio/win.wav': '/assets/win.wav',
    '/src/globalAsset/trgpages/windowsLight/audio/win.mp3': '/assets/win.mp3',
  });
  assert.equal(priorityRes.source, 'globalAsset-builtin');
  assert.equal(priorityRes.src, '/assets/win.mp3');

  const ignoredOther = resolveWindowsLightAudio({
    '/src/globalAsset/trgpages/windowsLight/audio/other.mp3': '/assets/other.mp3',
  });
  assert.equal(ignoredOther.source, 'remote-fallback');
  assert.equal(ignoredOther.src, WINDOWS_LIGHT_FALLBACK_AUDIO_URL);

  // 4. Verify WindowsLightPage mounts hidden looping full-volume <audio> with onError fallback and user-action unlock listeners
  const pageSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/pages/trg/windowsLight/Page.tsx'),
    'utf8'
  );
  assert.equal(pageSrc.includes('resolveWindowsLightAudio(LOCAL_AUDIO_MODULES)'), true);
  assert.equal(pageSrc.includes('data-audio-source={audioState.source}'), true);
  assert.equal(pageSrc.includes('data-audio-layer="windows-light"'), true);
  assert.equal(pageSrc.includes('onError={handleAudioError}'), true);
  assert.equal(pageSrc.includes('WINDOWS_LIGHT_FALLBACK_AUDIO_URL'), true);
  assert.equal(pageSrc.includes('audio.volume = 1;'), true);
  assert.equal(pageSrc.includes('audio.loop = true;'), true);
  assert.equal(pageSrc.includes("'pointerdown'"), true);
  assert.equal(pageSrc.includes("'click'"), true);
  assert.equal(pageSrc.includes("'scroll'"), true);
  assert.equal(pageSrc.includes("'mousemove'"), true);
  assert.equal(pageSrc.includes('audio.pause();'), true);
  // Zero user mute/audio control buttons in WindowsLightPage
  assert.equal(/\b(Mute|Unmute|toggleAudio|isMuted)\b/.test(pageSrc), false);
  assert.equal(/<audio[^>]*\bcontrols\b/.test(pageSrc), false);
});


