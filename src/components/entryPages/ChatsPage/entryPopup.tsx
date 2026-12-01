import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export interface ChatsEntryPopupProps {
  isOpen: boolean;
  onAccept: () => void;
  onIgnore: () => void;
}

export function ChatsEntryPopup({
  isOpen,
  onAccept,
  onIgnore,
}: ChatsEntryPopupProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    dialogRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onIgnore();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onIgnore]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="chats-entry-popup-logo"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onIgnore();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative w-full max-w-[396px] bg-white border border-[#e4e6eb] rounded-xl px-5 py-6 sm:px-6 sm:py-7 shadow-[0_12px_32px_rgba(0,0,0,0.12)] text-center outline-none"
      >
        <button
          type="button"
          onClick={onIgnore}
          aria-label="Close popup"
          className="absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center text-[#65676b] hover:bg-[#f0f2f5] hover:text-[#1c1e21] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1877f2]/40"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mb-3.5 pt-0.5">
          <h2
            id="chats-entry-popup-logo"
            className="text-[#1877f2] text-[26px] sm:text-[28px] font-semibold tracking-[-0.03em] leading-none m-0 select-none"
          >
            facebook.
          </h2>
        </div>

        <p className="text-[#4b4f56] text-[14px] sm:text-[14.5px] leading-[1.55] font-normal mb-5 px-1">
          Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do
          eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad
          minim veniam.
        </p>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onAccept}
            className="h-[40px] px-4 text-[14px] font-medium rounded-lg bg-[#1877f2] hover:bg-[#166fe5] active:bg-[#1565d8] text-white cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1877f2]/40 focus-visible:ring-offset-1"
          >
            Accept
          </button>
          <button
            type="button"
            onClick={onIgnore}
            className="h-[40px] px-4 text-[14px] font-medium rounded-lg bg-[#e4e6eb] hover:bg-[#d8dadf] active:bg-[#ced0d4] text-[#1c1e21] cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#65676b]/30 focus-visible:ring-offset-1"
          >
            Ignore
          </button>
        </div>
      </div>
    </div>
  );
}
