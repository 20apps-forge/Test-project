import { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

export interface AccordionProps {
  title: string;
  isOpen?: boolean;
  onToggle?: () => void;
  children?: ReactNode;
}

export function Accordion({
  title,
  isOpen = false,
  onToggle,
  children,
}: AccordionProps) {
  return (
    <div className="flex flex-col">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={onToggle ? isOpen : undefined}
        className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors w-full text-left"
      >
        <span className="text-[15px] font-semibold text-gray-900">{title}</span>
        <ChevronDown
          className={`w-5 h-5 text-gray-500 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>
      {isOpen && children && <div className="px-2 pb-2">{children}</div>}
    </div>
  );
}
