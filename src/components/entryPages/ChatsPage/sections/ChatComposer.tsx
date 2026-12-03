import { FormEvent, useRef } from 'react';
import { SendHorizontal, ThumbsUp } from 'lucide-react';
import { CHATS_PAGE_CONFIG, type ChatsPageConfig } from '../page.config';
import { IconButton } from '../ui';

export interface ChatComposerProps {
  messageDraft: string;
  config?: ChatsPageConfig['composer'];
  onMessageDraftChange: (value: string) => void;
  onSendMessage: (text: string) => void;
  onSendLike: () => void;
}

export function ChatComposer({
  messageDraft,
  config = CHATS_PAGE_CONFIG.composer,
  onMessageDraftChange,
  onSendMessage,
  onSendLike,
}: ChatComposerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const hasDraft = messageDraft.trim().length > 0;

  const appendDraftToken = (token: string) => {
    const prefix =
      messageDraft.length > 0 && !messageDraft.endsWith(' ')
        ? `${messageDraft} `
        : messageDraft;
    onMessageDraftChange(`${prefix}${token}`);
    inputRef.current?.focus();
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = messageDraft.trim();
    if (!trimmed) return;
    onSendMessage(trimmed);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="px-2 py-2 xl:px-3 xl:py-2.5 bg-white flex items-center gap-1 xl:gap-1.5 flex-shrink-0"
    >
      <div className="flex items-center gap-0.5 xl:gap-1 text-[#0084ff] flex-shrink-0">
        <IconButton
          size="md"
          variant="ghost"
          aria-label="Send a voice clip"
          title="Voice clip (Demo — inserts a text placeholder)"
          onClick={() => appendDraftToken('[🎤 Voice clip]')}
          className="text-[#0084ff] hover:bg-[#f2f2f2]"
        >
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            className="w-[18px] h-[18px] xl:w-5 xl:h-5"
            aria-hidden="true"
          >
            <path d="M12 2a3.5 3.5 0 0 0-3.5 3.5v6a3.5 3.5 0 1 0 7 0v-6A3.5 3.5 0 0 0 12 2Zm6.25 9.5a.75.75 0 0 0-1.5 0 4.75 4.75 0 0 1-9.5 0 .75.75 0 0 0-1.5 0 6.26 6.26 0 0 0 5.5 6.21V20.5H9.5a.75.75 0 0 0 0 1.5h5a.75.75 0 0 0 0-1.5h-1.75v-2.79a6.26 6.26 0 0 0 5.5-6.21Z" />
          </svg>
        </IconButton>
        <IconButton
          size="md"
          variant="ghost"
          aria-label="Attach a photo or video"
          title="Photo or video (Demo — inserts a text placeholder)"
          onClick={() => appendDraftToken('[📷 Photo]')}
          className="text-[#0084ff] hover:bg-[#f2f2f2]"
        >
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            className="w-[18px] h-[18px] xl:w-5 xl:h-5"
            aria-hidden="true"
          >
            <path d="M19 3H5a2.5 2.5 0 0 0-2.5 2.5v13A2.5 2.5 0 0 0 5 21h14a2.5 2.5 0 0 0 2.5-2.5v-13A2.5 2.5 0 0 0 19 3ZM8.75 7.5a1.75 1.75 0 1 1 0 3.5 1.75 1.75 0 0 1 0-3.5ZM18.5 18.5h-13l3.6-4.55a.75.75 0 0 1 1.13-.04l1.92 2.02 2.86-3.77a.75.75 0 0 1 1.21.02l2.28 3.22v3.1Z" />
          </svg>
        </IconButton>
        <IconButton
          size="md"
          variant="ghost"
          aria-label="Choose a sticker"
          title="Sticker (Demo — inserts a text placeholder)"
          onClick={() => appendDraftToken('[✨ Sticker]')}
          className="text-[#0084ff] hover:bg-[#f2f2f2]"
        >
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            className="w-[18px] h-[18px] xl:w-5 xl:h-5"
            aria-hidden="true"
          >
            <path d="M15.5 3h-7A5.5 5.5 0 0 0 3 8.5v7A5.5 5.5 0 0 0 8.5 21h4.18a3 3 0 0 0 2.12-.88l5.32-5.32a3 3 0 0 0 .88-2.12V8.5A5.5 5.5 0 0 0 15.5 3Zm-6.75 6.25a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5Zm6.5 0a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5Zm-6.37 5.3a.75.75 0 0 1 1.05-.13 3.4 3.4 0 0 0 3.74.26.75.75 0 0 1 .76 1.29 4.9 4.9 0 0 1-5.42-.37.75.75 0 0 1-.13-1.05Zm5.62 4.6V16.5a2 2 0 0 1 2-2h2.65l-4.65 4.65Z" />
          </svg>
        </IconButton>
        <button
          type="button"
          aria-label="Choose a GIF"
          title="GIF (Demo — inserts a text placeholder)"
          onClick={() => appendDraftToken('[🎬 GIF]')}
          className="w-8 h-8 xl:w-9 xl:h-9 rounded-full hover:bg-[#f2f2f2] flex items-center justify-center cursor-pointer transition-colors"
        >
          <span className="font-semibold text-[10px] xl:text-[11px] bg-[#0084ff] text-white rounded-[5px] px-1.5 py-[2px] leading-none tracking-tight">
            GIF
          </span>
        </button>
      </div>

      <div className="flex-1 bg-fb-bg hover:bg-[#e8eaed]/80 focus-within:bg-fb-bg focus-within:ring-1 focus-within:ring-blue-200/80 rounded-full flex items-center h-9 xl:h-10 pl-3.5 pr-1.5 relative min-w-0 transition-colors">
        <input
          ref={inputRef}
          type="text"
          value={messageDraft}
          onChange={(e) => onMessageDraftChange(e.target.value)}
          placeholder={config.placeholder}
          aria-label="Message"
          className="bg-transparent w-full focus:outline-none text-[13.5px] xl:text-[15px] text-[#050505] placeholder-[#65676b] min-w-0"
        />
        <button
          type="button"
          aria-label="Choose an emoji"
          title="Emoji (Demo — inserts a quick emoji)"
          onClick={() => appendDraftToken('😊')}
          className="w-7 h-7 rounded-full hover:bg-gray-200/70 text-[#0084ff] cursor-pointer flex items-center justify-center flex-shrink-0 ml-1 transition-colors"
        >
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            className="w-[19px] h-[19px] xl:w-5 xl:h-5"
            aria-hidden="true"
          >
            <path d="M12 2a10 10 0 1 0 10 10A10.011 10.011 0 0 0 12 2Zm-3.25 7.25a1.25 1.25 0 1 1-1.25 1.25 1.25 1.25 0 0 1 1.25-1.25Zm7.5 5.41a5.49 5.49 0 0 1-8.5 0 .75.75 0 1 1 1.18-.92 4 4 0 0 0 6.14 0 .75.75 0 1 1 1.18.92Zm-1-4.16a1.25 1.25 0 1 1 1.25-1.25 1.25 1.25 0 0 1-1.25 1.25Z" />
          </svg>
        </button>
      </div>

      {hasDraft ? (
        <button
          type="submit"
          aria-label={config.sendAriaLabel}
          className="w-8 h-8 xl:w-9 xl:h-9 rounded-full hover:bg-[#f2f2f2] text-[#0084ff] cursor-pointer flex items-center justify-center flex-shrink-0 transition-colors"
        >
          <SendHorizontal className="w-[19px] h-[19px] xl:w-5 xl:h-5 fill-current" />
        </button>
      ) : (
        <button
          type="button"
          onClick={onSendLike}
          aria-label={config.likeAriaLabel}
          className="w-8 h-8 xl:w-9 xl:h-9 rounded-full hover:bg-[#f2f2f2] text-[#0084ff] cursor-pointer flex items-center justify-center flex-shrink-0 transition-colors"
        >
          <ThumbsUp className="w-[19px] h-[19px] xl:w-[21px] xl:h-[21px] fill-current" />
        </button>
      )}
    </form>
  );
}
