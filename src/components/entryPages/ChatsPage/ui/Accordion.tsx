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
        className="flex items-center justify-between gap-1.5 p-1.5 xl:p-2 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors w-full text-left"
      >
        <span className="text-[13px] lg:text-[14px] xl:text-[15px] font-semibold text-gray-900 truncate">
          {title}
        </span>
        <ChevronDown
          className={`w-4 h-4 xl:w-5 xl:h-5 text-gray-500 flex-shrink-0 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>
      {isOpen && children && <div className="px-1.5 xl:px-2 pb-2">{children}</div>}
    </div>
  );
}
