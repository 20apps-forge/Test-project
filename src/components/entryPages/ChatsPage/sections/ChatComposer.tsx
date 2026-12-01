import { FormEvent } from 'react';
import {
  Image as ImageIcon,
  PlusCircle,
  SendHorizontal,
  Sticker,
  ThumbsUp,
} from 'lucide-react';
import { IconButton } from '../ui';

export interface ChatComposerProps {
  messageDraft: string;
  onMessageDraftChange: (value: string) => void;
  onSendMessage: (text: string) => void;
  onSendLike: () => void;
}

export function ChatComposer({
  messageDraft,
  onMessageDraftChange,
  onSendMessage,
  onSendLike,
}: ChatComposerProps) {
  const hasDraft = messageDraft.trim().length > 0;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = messageDraft.trim();
    if (!trimmed) return;
    onSendMessage(trimmed);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="p-2 xl:p-3 bg-white flex items-center gap-1.5 xl:gap-2 border-t border-gray-100 flex-shrink-0"
    >
      <div className="flex items-center gap-1.5 lg:gap-2 xl:gap-3 text-blue-600 px-0.5 xl:px-2 flex-shrink-0">
        <IconButton
          size="sm"
          variant="ghost"
          aria-label="Open more actions"
          className="hover:bg-transparent"
        >
          <PlusCircle className="w-[18px] h-[18px] xl:w-[22px] xl:h-[22px]" />
        </IconButton>
        <IconButton
          size="sm"
          variant="ghost"
          aria-label="Attach a photo or video"
          className="hover:bg-transparent"
        >
          <ImageIcon className="w-[18px] h-[18px] xl:w-[22px] xl:h-[22px]" />
        </IconButton>
        <IconButton
          size="sm"
          variant="ghost"
          aria-label="Choose a sticker"
          className="hover:bg-transparent"
        >
          <Sticker className="w-[18px] h-[18px] xl:w-[22px] xl:h-[22px]" />
        </IconButton>
        <button
          type="button"
          aria-label="Choose a GIF"
          className="font-bold text-[11px] xl:text-sm bg-blue-600 text-white rounded px-1 cursor-pointer leading-tight"
        >
          GIF
        </button>
      </div>

      <div className="flex-1 bg-fb-bg rounded-full flex items-center px-3 py-1.5 xl:px-4 xl:py-2 relative min-w-0">
        <input
          type="text"
          value={messageDraft}
          onChange={(e) => onMessageDraftChange(e.target.value)}
          placeholder="Aa"
          aria-label="Message"
          className="bg-transparent w-full focus:outline-none text-[13px] xl:text-[15px] min-w-0"
        />
        <button
          type="button"
          aria-label="Choose an emoji"
          className="text-blue-600 cursor-pointer flex items-center justify-center flex-shrink-0 ml-1"
        >
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            className="w-4 h-4 xl:w-5 xl:h-5 text-blue-600"
            aria-hidden="true"
          >
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm3.28 12.72a.75.75 0 01-1.06 1.06l-2.5-2.5a.75.75 0 01-.22-.53V8.5a.75.75 0 011.5 0v3.94l2.28 2.28z" />
          </svg>
        </button>
      </div>

      {hasDraft ? (
        <button
          type="submit"
          aria-label="Send message"
          className="text-blue-600 px-1 xl:px-2 cursor-pointer flex items-center justify-center flex-shrink-0"
        >
          <SendHorizontal className="w-5 h-5 xl:w-6 xl:h-6" />
        </button>
      ) : (
        <button
          type="button"
          onClick={onSendLike}
          aria-label="Send a like"
          className="text-blue-600 px-1 xl:px-2 cursor-pointer flex items-center justify-center flex-shrink-0"
        >
          <ThumbsUp className="w-5 h-5 xl:w-6 xl:h-6 fill-current" />
        </button>
      )}
    </form>
  );
}
