import { ReactNode } from 'react';

export type CardVariant = 'bubble' | 'surface';

export interface CardProps {
  variant?: CardVariant;
  className?: string;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<CardVariant, string> = {
  bubble: 'bg-fb-bg rounded-2xl rounded-bl-sm p-3 px-4 max-w-sm flex items-center gap-3',
  surface: 'bg-white rounded-xl border border-gray-200 shadow-sm p-4',
};

export function Card({ variant = 'surface', className = '', children }: CardProps) {
  return (
    <div className={`${VARIANT_CLASSES[variant]} ${className}`.trim()}>
      {children}
    </div>
  );
}
