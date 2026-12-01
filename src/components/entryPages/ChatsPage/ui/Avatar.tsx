import { useEffect, useState } from 'react';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export interface AvatarProps {
  src: string;
  alt: string;
  size?: AvatarSize;
  isOnline?: boolean;
  className?: string;
  imgClassName?: string;
}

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
  alt,
  size = 'md',
  isOnline = false,
  className = '',
  imgClassName = '',
}: AvatarProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const sizeClass = SIZE_CLASSES[size];

  return (
    <div className={`relative flex-shrink-0 ${sizeClass} ${className}`.trim()}>
      {hasError || !src ? (
        <div
          role="img"
          aria-label={alt}
          className={`w-full h-full rounded-full bg-blue-100 text-blue-700 font-semibold flex items-center justify-center select-none ${imgClassName}`.trim()}
        >
          {getAvatarInitials(alt)}
        </div>
      ) : (
        <img
          src={src}
          alt={alt}
          onError={() => setHasError(true)}
          className={`w-full h-full rounded-full object-cover ${imgClassName}`.trim()}
        />
      )}
      {isOnline && (
        <div className="absolute bottom-0 right-0 w-2.5 h-2.5 xl:w-3 xl:h-3 bg-green-500 border-2 border-white rounded-full" />
      )}
    </div>
  );
}
