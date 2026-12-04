import { useEffect } from 'react';
import {
  WORKSPACE_PAGE_CONFIG,
  type WorkspacePageConfig,
} from './page.config';

export interface WorkspaceEntryPopupProps {
  isOpen: boolean;
  onAccept: () => void;
  onIgnore: () => void;
  config?: WorkspacePageConfig['entryPopup'];
}

export function WorkspaceEntryPopup({
  isOpen,
  onAccept,
  onIgnore,
  config = WORKSPACE_PAGE_CONFIG.entryPopup,
}: WorkspaceEntryPopupProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        onIgnore();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, onIgnore]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="workspace-entry-popup-logo"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4"
    >
      <div className="bg-white w-full max-w-[520px] px-6 py-8 sm:px-[30px] sm:py-[40px] rounded-[16px] shadow-[0_8px_30px_rgba(0,0,0,0.3)] text-center box-border">
        <div className="inline-block px-[20px] py-[8px] bg-white border border-[#f0f2f5] rounded-[8px] mb-[25px] shadow-[0_1px_3px_rgba(0,0,0,0.05)]">
          <h2
            id="workspace-entry-popup-logo"
            className="text-[#3b5998] text-[28px] font-extrabold tracking-[-0.5px] m-0 leading-none"
          >
            {config.brandTitle}
          </h2>
        </div>

        <p className="font-serif text-[#1c1e21] text-[17px] sm:text-[19px] leading-[1.5] mb-[30px] px-2 sm:px-[15px]">
          {config.message}
        </p>

        <div className="flex justify-center gap-[15px]">
          <button
            type="button"
            onClick={onAccept}
            className="px-[35px] py-[12px] text-[16px] font-bold border-0 rounded-[8px] bg-[#7da5ff] text-white cursor-pointer transition-opacity hover:opacity-90"
          >
            {config.acceptLabel}
          </button>
          <button
            type="button"
            onClick={onIgnore}
            className="px-[35px] py-[12px] text-[16px] font-bold border-0 rounded-[8px] bg-[#f2f2f2] text-[#4b4f56] cursor-pointer transition-opacity hover:opacity-90"
          >
            {config.ignoreLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
