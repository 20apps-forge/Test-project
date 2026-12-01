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
      <div className="absolute inset-y-0 left-0 pl-2.5 xl:pl-3 flex items-center pointer-events-none">
        <Search className="w-3.5 h-3.5 xl:w-4 xl:h-4 text-gray-500" />
      </div>
      <input
        type={type}
        className={`bg-fb-bg rounded-full w-full py-1.5 xl:py-2 pl-8 xl:pl-9 pr-3 xl:pr-4 text-[13px] xl:text-[15px] focus:outline-none placeholder-gray-500 ${className}`.trim()}
        {...rest}
      />
    </div>
  );
}
