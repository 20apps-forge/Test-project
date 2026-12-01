import { ReactNode } from 'react';

export type CardVariant = 'bubble' | 'surface';

export interface CardProps {
  variant?: CardVariant;
  className?: string;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<CardVariant, string> = {
  bubble:
    'bg-fb-bg rounded-2xl rounded-bl-sm p-2.5 px-3 xl:p-3 xl:px-4 max-w-[240px] lg:max-w-xs xl:max-w-sm flex items-center gap-2.5 xl:gap-3',
  surface: 'bg-white rounded-xl border border-gray-200 shadow-sm p-3 xl:p-4',
};

export function Card({ variant = 'bubble', className = '', children }: CardProps) {
  return (
    <div className={`${VARIANT_CLASSES[variant]} ${className}`.trim()}>
      {children}
    </div>
  );
}
