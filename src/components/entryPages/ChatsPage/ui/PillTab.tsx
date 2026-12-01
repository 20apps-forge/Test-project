import { ButtonHTMLAttributes, ReactNode } from 'react';

export interface PillTabProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  children: ReactNode;
}

export function PillTab({
  active = false,
  className = '',
  type = 'button',
  children,
  ...rest
}: PillTabProps) {
  return (
    <button
      type={type}
      aria-pressed={active}
      className={`px-1.5 py-1 lg:px-2 xl:px-2.5 xl:py-1.5 rounded-full whitespace-nowrap flex-shrink-0 cursor-pointer transition-colors ${
        active
          ? 'bg-blue-50 text-blue-600'
          : 'hover:bg-gray-100 text-gray-600'
      } ${className}`.trim()}
      {...rest}
    >
      {children}
    </button>
  );
}
