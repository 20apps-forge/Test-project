import { useState } from 'react';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export interface AvatarProps {
  src: string;
  fallbackSrc?: string;
  alt: string;
  size?: AvatarSize;
  isOnline?: boolean;
  className?: string;
  imgClassName?: string;
}

type AvatarStage = 'primary' | 'fallback' | 'initials';

const SIZE_CLASSES: Record<AvatarSize, string> = {
  xs: 'w-6 h-6 xl:w-7 xl:h-7 text-[10px]',
  sm: 'w-8 h-8 xl:w-10 xl:h-10 text-xs',
  md: 'w-10 h-10 lg:w-12 lg:h-12 xl:w-14 xl:h-14 text-sm xl:text-base',
  lg: 'w-12 h-12 xl:w-16 xl:h-16 text-base xl:text-lg',
  xl: 'w-14 h-14 lg:w-16 lg:h-16 xl:w-20 xl:h-20 text-base lg:text-lg xl:text-xl',
};

export function getAvatarInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

export function Avatar({
  src,
  fallbackSrc,
  alt,
  size = 'md',
  isOnline = false,
  className = '',
  imgClassName = '',
}: AvatarProps) {
  const assetKey = `${src}::${fallbackSrc ?? ''}`;
  const [stageState, setStageState] = useState<{
    key: string;
    stage: AvatarStage;
  }>({ key: assetKey, stage: 'primary' });

  const stage: AvatarStage =
    stageState.key === assetKey ? stageState.stage : 'primary';

  const effectiveStage: AvatarStage =
    stage === 'primary' && !src
      ? fallbackSrc
        ? 'fallback'
        : 'initials'
      : stage === 'fallback' && !fallbackSrc
        ? 'initials'
        : stage;

  const resolvedSrc =
    effectiveStage === 'primary'
      ? src
      : effectiveStage === 'fallback'
        ? fallbackSrc ?? ''
        : '';

  const handleImgError = () => {
    if (
      effectiveStage === 'primary' &&
      fallbackSrc &&
      fallbackSrc !== src
    ) {
      setStageState({ key: assetKey, stage: 'fallback' });
      return;
    }
    setStageState({ key: assetKey, stage: 'initials' });
  };

  const sizeClass = SIZE_CLASSES[size];

  return (
    <div className={`relative flex-shrink-0 ${sizeClass} ${className}`.trim()}>
      {effectiveStage === 'initials' || !resolvedSrc ? (
        <div
          role="img"
          aria-label={alt}
          className={`w-full h-full rounded-full bg-blue-100 text-blue-700 font-semibold flex items-center justify-center select-none ${imgClassName}`.trim()}
        >
          {getAvatarInitials(alt)}
        </div>
      ) : (
        <img
          src={resolvedSrc}
          alt={alt}
          onError={handleImgError}
          className={`w-full h-full rounded-full object-cover ${imgClassName}`.trim()}
        />
      )}
      {isOnline && (
        <div className="absolute bottom-0 right-0 w-2.5 h-2.5 xl:w-3 xl:h-3 bg-green-500 border-2 border-white rounded-full" />
      )}
    </div>
  );
}
