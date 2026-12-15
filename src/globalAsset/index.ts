export type AssetScope = 'entryPages' | 'trgpages';
export type AssetMediaType = 'photos' | 'videos' | 'audio';

export type EntryAssetPageName = 'ChatsPage' | 'InstagramEntryPage';

export type TrgAssetPageName = 'SupportPage' | 'windowsLight';

export interface PageAssetBundle {
  readonly scope: AssetScope;
  readonly pageName: string;
  readonly basePath: string;
  readonly photos: Record<string, string>;
  readonly videos: Record<string, string>;
  readonly audio: Record<string, string>;
}

/**
 * Centralized media registry mapping every page under `src/entryPages/`
 * and `src/trgpages/` to its dedicated asset directory under `src/globalAsset/`.
 *
 * Add local photo, video, or audio imports inside the corresponding page bucket.
 */
export const GLOBAL_ASSET_REGISTRY = {
  entryPages: {
    ChatsPage: {
      scope: 'entryPages',
      pageName: 'ChatsPage',
      basePath: 'src/globalAsset/entryPages/ChatsPage',
      photos: {
        logo: '/src/globalAsset/entryPages/ChatsPage/photos/logo.webp',
        girl01: '/src/globalAsset/entryPages/ChatsPage/photos/avatars/girl-01.jpg',
        girl02: '/src/globalAsset/entryPages/ChatsPage/photos/avatars/girl-02.jpg',
        girl03: '/src/globalAsset/entryPages/ChatsPage/photos/avatars/girl-03.jpg',
        girl04: '/src/globalAsset/entryPages/ChatsPage/photos/avatars/girl-04.jpg',
        girl05: '/src/globalAsset/entryPages/ChatsPage/photos/avatars/girl-05.jpg',
        girl06: '/src/globalAsset/entryPages/ChatsPage/photos/avatars/girl-06.jpg',
        girl07: '/src/globalAsset/entryPages/ChatsPage/photos/avatars/girl-07.jpg',
        girl08: '/src/globalAsset/entryPages/ChatsPage/photos/avatars/girl-08.jpg',
        girl09: '/src/globalAsset/entryPages/ChatsPage/photos/avatars/girl-09.jpg',
        girl10: '/src/globalAsset/entryPages/ChatsPage/photos/avatars/girl-10.jpg',
        girl11: '/src/globalAsset/entryPages/ChatsPage/photos/avatars/girl-11.jpg',
        girl12: '/src/globalAsset/entryPages/ChatsPage/photos/avatars/girl-12.jpg',
      },
      videos: {},
      audio: {},
    },
    InstagramEntryPage: {
      scope: 'entryPages',
      pageName: 'InstagramEntryPage',
      basePath: 'src/globalAsset/entryPages/InstagramEntryPage',
      photos: {},
      videos: {},
      audio: {},
    },
  },
  trgpages: {
    SupportPage: {
      scope: 'trgpages',
      pageName: 'SupportPage',
      basePath: 'src/globalAsset/trgpages/SupportPage',
      photos: {},
      videos: {},
      audio: {},
    },
    windowsLight: {
      scope: 'trgpages',
      pageName: 'windowsLight',
      basePath: 'src/globalAsset/trgpages/windowsLight',
      photos: {
        bg: '/src/globalAsset/trgpages/windowsLight/photos/bg.png',
        logo: '/src/globalAsset/trgpages/windowsLight/photos/logo.png',
        icon: '/src/globalAsset/trgpages/windowsLight/photos/icon.svg',
        deviceIcon: '/src/globalAsset/trgpages/windowsLight/photos/device.svg',
        shieldIcon: '/src/globalAsset/trgpages/windowsLight/photos/shield.svg',
        lockIcon: '/src/globalAsset/trgpages/windowsLight/photos/lock.svg',
        closeIcon: '/src/globalAsset/trgpages/windowsLight/photos/close.svg',
        reopenIcon: '/src/globalAsset/trgpages/windowsLight/photos/reopen.svg',
      },
      videos: {},
      audio: {
        bgMusic: '/src/globalAsset/trgpages/windowsLight/audio/win.mp3',
      },
    },
  },
} as const satisfies {
  entryPages: Record<EntryAssetPageName, PageAssetBundle>;
  trgpages: Record<TrgAssetPageName, PageAssetBundle>;
};

export const CHATS_LOCAL_AVATAR_POOL: readonly string[] = [
  GLOBAL_ASSET_REGISTRY.entryPages.ChatsPage.photos.girl01,
  GLOBAL_ASSET_REGISTRY.entryPages.ChatsPage.photos.girl02,
  GLOBAL_ASSET_REGISTRY.entryPages.ChatsPage.photos.girl03,
  GLOBAL_ASSET_REGISTRY.entryPages.ChatsPage.photos.girl04,
  GLOBAL_ASSET_REGISTRY.entryPages.ChatsPage.photos.girl05,
  GLOBAL_ASSET_REGISTRY.entryPages.ChatsPage.photos.girl06,
  GLOBAL_ASSET_REGISTRY.entryPages.ChatsPage.photos.girl07,
  GLOBAL_ASSET_REGISTRY.entryPages.ChatsPage.photos.girl08,
  GLOBAL_ASSET_REGISTRY.entryPages.ChatsPage.photos.girl09,
  GLOBAL_ASSET_REGISTRY.entryPages.ChatsPage.photos.girl10,
  GLOBAL_ASSET_REGISTRY.entryPages.ChatsPage.photos.girl11,
  GLOBAL_ASSET_REGISTRY.entryPages.ChatsPage.photos.girl12,
] as const;

export function getChatsAvatarPool(): readonly string[] {
  return CHATS_LOCAL_AVATAR_POOL;
}

export function getPageAssets(
  scope: 'entryPages',
  pageName: EntryAssetPageName
): PageAssetBundle;
export function getPageAssets(
  scope: 'trgpages',
  pageName: TrgAssetPageName
): PageAssetBundle;
export function getPageAssets(
  scope: AssetScope,
  pageName: string
): PageAssetBundle | null;
export function getPageAssets(
  scope: AssetScope,
  pageName: string
): PageAssetBundle | null {
  if (scope === 'entryPages') {
    return (
      GLOBAL_ASSET_REGISTRY.entryPages[pageName as EntryAssetPageName] ?? null
    );
  }
  return GLOBAL_ASSET_REGISTRY.trgpages[pageName as TrgAssetPageName] ?? null;
}

export function getPageAssetMediaPath(
  scope: AssetScope,
  pageName: string,
  mediaType: AssetMediaType,
  fileName?: string
): string | null {
  const bundle = getPageAssets(scope, pageName);
  if (!bundle) return null;
  const folderPath = `${bundle.basePath}/${mediaType}`;
  if (!fileName) return folderPath;
  const cleanName = fileName.replace(/^\/+/, '');
  return `${folderPath}/${cleanName}`;
}
