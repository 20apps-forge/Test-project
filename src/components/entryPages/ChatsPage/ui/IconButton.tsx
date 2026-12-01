import { ButtonHTMLAttributes, ReactNode } from 'react';

export type IconButtonSize = 'sm' | 'md' | 'lg' | 'auto';
export type IconButtonVariant = 'neutral' | 'ghost' | 'accent';

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  size?: IconButtonSize;
  variant?: IconButtonVariant;
  badgeCount?: number;
  children: ReactNode;
}

const SIZE_CLASSES: Record<IconButtonSize, string> = {
  sm: 'p-0',
  md: 'w-8 h-8 xl:w-9 xl:h-9',
  lg: 'w-8 h-8 lg:w-9 lg:h-9 xl:w-10 xl:h-10',
  auto: 'p-1.5 xl:p-2',
};

const VARIANT_CLASSES: Record<IconButtonVariant, string> = {
  neutral: 'bg-gray-100 hover:bg-gray-200 text-gray-800',
  ghost: 'hover:bg-gray-100',
  accent: 'text-blue-600 hover:bg-gray-100',
};

export function IconButton({
  size = 'md',
  variant = 'neutral',
  badgeCount,
  className = '',
  type = 'button',
  children,
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      className={`relative rounded-full flex items-center justify-center cursor-pointer transition-colors ${SIZE_CLASSES[size]} ${VARIANT_CLASSES[variant]} ${className}`.trim()}
      {...rest}
    >
      {children}
      {badgeCount !== undefined && badgeCount > 0 && (
        <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[11px] font-bold px-1.5 py-0.5 rounded-full border-2 border-white leading-none">
          {badgeCount}
        </span>
      )}
    </button>
  );
}
