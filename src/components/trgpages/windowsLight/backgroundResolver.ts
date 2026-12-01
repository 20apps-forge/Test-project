export const WINDOWS_LIGHT_FALLBACK_BG_URL =
  'https://res.cloudinary.com/qunqg4us/image/upload/f_auto/q_auto/f24.png' as const;

export const SUPPORTED_BG_EXTENSIONS = [
  'webp',
  'avif',
  'png',
  'jpg',
  'jpeg',
  'gif',
  'svg',
] as const;

export interface ResolvedBackground {
  src: string;
  source: 'globalAsset-builtin' | 'remote-fallback';
}

const BG_FILENAME_REGEX = /\/bg\.(webp|avif|png|jpg|jpeg|gif|svg)$/i;

/**
 * Resolves the background image for `windowsLight`:
 * 1. If a local `bg.<ext>` file exists in `src/globalAsset/trgpages/windowsLight/`
 *    or `src/globalAsset/trgpages/windowsLight/photos/`, use it as the built-in background.
 * 2. Otherwise fall back to the default background URL.
 */
export function resolveWindowsLightBackground(
  localBgCandidates: Record<string, string> = {},
  fallbackUrl: string = WINDOWS_LIGHT_FALLBACK_BG_URL
): ResolvedBackground {
  const entries = Object.entries(localBgCandidates).filter(
    ([filePath, resolvedUrl]) =>
      BG_FILENAME_REGEX.test(filePath) &&
      typeof resolvedUrl === 'string' &&
      resolvedUrl.trim().length > 0
  );

  if (entries.length > 0) {
    entries.sort(([pathA], [pathB]) => {
      const extA = pathA.split('.').pop()?.toLowerCase() ?? '';
      const extB = pathB.split('.').pop()?.toLowerCase() ?? '';
      const rankA = SUPPORTED_BG_EXTENSIONS.indexOf(
        extA as (typeof SUPPORTED_BG_EXTENSIONS)[number]
      );
      const rankB = SUPPORTED_BG_EXTENSIONS.indexOf(
        extB as (typeof SUPPORTED_BG_EXTENSIONS)[number]
      );
      return (rankA === -1 ? 99 : rankA) - (rankB === -1 ? 99 : rankB);
    });

    return {
      src: entries[0][1],
      source: 'globalAsset-builtin',
    };
  }

  return {
    src: fallbackUrl,
    source: 'remote-fallback',
  };
}
