export type AssetScope = 'entryPages' | 'trgpages';
export type AssetMediaType = 'photos' | 'videos' | 'audio';

export type EntryAssetPageName =
  | 'ChatsPage'
  | 'InstagramEntryPage'
  | 'WorkspacePage';

export type TrgAssetPageName = 'SupportPage';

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
    WorkspacePage: {
      scope: 'entryPages',
      pageName: 'WorkspacePage',
      basePath: 'src/globalAsset/entryPages/WorkspacePage',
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
  },
} as const satisfies {
  entryPages: Record<EntryAssetPageName, PageAssetBundle>;
  trgpages: Record<TrgAssetPageName, PageAssetBundle>;
};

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
