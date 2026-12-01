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
  neutral: 'bg-[#e4e6eb] hover:bg-[#d8dadf] text-[#050505]',
  ghost: 'hover:bg-[#f2f2f2]',
  accent: 'text-[#0084ff] hover:bg-[#f2f2f2]',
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
        <span className="absolute -top-1 -right-1 bg-[#e41e3f] text-white text-[10px] font-semibold px-1.5 py-0.5 rounded-full border-2 border-white leading-none">
          {badgeCount}
        </span>
      )}
    </button>
  );
}
