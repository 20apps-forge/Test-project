import { InputHTMLAttributes } from 'react';
import { Search } from 'lucide-react';

export interface SearchInputProps extends InputHTMLAttributes<HTMLInputElement> {
  wrapperClassName?: string;
}

export function SearchInput({
  wrapperClassName = '',
  className = '',
  type = 'text',
  ...rest
}: SearchInputProps) {
  return (
    <div className={`relative ${wrapperClassName}`.trim()}>
      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
        <Search className="w-4 h-4 text-neutral-500" />
      </div>
      <input
        type={type}
        className={`bg-neutral-100 rounded-full w-full py-2 pl-9 pr-4 text-[15px] focus:outline-none placeholder-neutral-500 ${className}`.trim()}
        {...rest}
      />
    </div>
  );
}
