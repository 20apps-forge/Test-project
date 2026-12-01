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
      className={`px-3 py-1.5 rounded-full cursor-pointer transition-colors ${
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
