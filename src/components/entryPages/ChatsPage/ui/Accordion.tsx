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
        className="flex items-center justify-between gap-1.5 px-2 py-2 xl:px-2.5 xl:py-2.5 rounded-lg hover:bg-[#f2f2f2] cursor-pointer transition-colors w-full text-left"
      >
        <span className="text-[13px] lg:text-[13.5px] xl:text-[14.5px] font-medium text-[#050505] truncate">
          {title}
        </span>
        <ChevronDown
          className={`w-4 h-4 xl:w-[18px] xl:h-[18px] text-[#050505] flex-shrink-0 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>
      {isOpen && children && <div className="px-1.5 xl:px-2 pb-2">{children}</div>}
    </div>
  );
}
