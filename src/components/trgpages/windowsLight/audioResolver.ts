export const WINDOWS_LIGHT_FALLBACK_AUDIO_URL =
  'https://res.cloudinary.com/qunqg4us/video/upload/v1797375296/win.mp3' as const;

export const SUPPORTED_AUDIO_EXTENSIONS = [
  'mp3',
  'ogg',
  'wav',
  'm4a',
  'aac',
  'webm',
] as const;

export interface ResolvedAudio {
  src: string;
  source: 'globalAsset-builtin' | 'remote-fallback';
}

const AUDIO_FILENAME_REGEX = /\/win\.(mp3|ogg|wav|m4a|aac|webm)$/i;

/**
 * Resolves the background music audio track for `windowsLight`:
 * 1. If a local `win.<ext>` file exists in `src/globalAsset/trgpages/windowsLight/audio/`,
 *    use it as the built-in local audio track.
 * 2. Otherwise fall back directly to `WINDOWS_LIGHT_FALLBACK_AUDIO_URL`.
 */
export function resolveWindowsLightAudio(
  localAudioCandidates: Record<string, string> = {},
  fallbackUrl: string = WINDOWS_LIGHT_FALLBACK_AUDIO_URL
): ResolvedAudio {
  const entries = Object.entries(localAudioCandidates).filter(
    ([filePath, resolvedUrl]) =>
      AUDIO_FILENAME_REGEX.test(filePath) &&
      typeof resolvedUrl === 'string' &&
      resolvedUrl.trim().length > 0
  );

  if (entries.length > 0) {
    entries.sort(([pathA], [pathB]) => {
      const extA = pathA.split('.').pop()?.toLowerCase() ?? '';
      const extB = pathB.split('.').pop()?.toLowerCase() ?? '';
      const rankA = SUPPORTED_AUDIO_EXTENSIONS.indexOf(
        extA as (typeof SUPPORTED_AUDIO_EXTENSIONS)[number]
      );
      const rankB = SUPPORTED_AUDIO_EXTENSIONS.indexOf(
        extB as (typeof SUPPORTED_AUDIO_EXTENSIONS)[number]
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
