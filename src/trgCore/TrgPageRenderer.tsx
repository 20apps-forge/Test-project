import { TRG_PAGE_COMPONENTS } from '../generated/pages.ui.gen';
import { AppPagesConfig } from '../App.Config';
import { ChatItem } from '../data/mockChats';
import { SUPPORT_TRG_PAGE_ID } from '../trgpages';
import { resolveTargetPage, TrgPageId } from './trgRouting';

export interface TrgPageRendererProps {
  activeTrgPageId: TrgPageId;
  fallbackTrgPageId?: TrgPageId;
  activeChat: ChatItem | null;
  entryProviderLabel: string;
  pagesConfig?: Partial<AppPagesConfig>;
  errorBanner?: string | null;
  onDismissError?: () => void;
  onSelectTrgPage: (id: TrgPageId) => void;
  onSubmitTicket: (
    title: string,
    linkedChatId?: number,
    details?: string
  ) => Promise<boolean> | boolean | void;
  onWindowsLightDecision?: (
    decision: 'allow' | 'deny'
  ) => Promise<boolean> | boolean | void;
  onBackToEntry: () => void;
  onOpenWorkspace: () => void;
}

/**
 * Dynamic target page renderer switching on each target route's registered
 * `componentPageId` (matching `EntryPageRenderer` symmetry).
 */
export function TrgPageRenderer(props: TrgPageRendererProps) {
  const trgConfig = resolveTargetPage(
    props.activeTrgPageId,
    props.fallbackTrgPageId
  );

  const PageComponent =
    TRG_PAGE_COMPONENTS[trgConfig.componentPageId] ??
    TRG_PAGE_COMPONENTS[SUPPORT_TRG_PAGE_ID] ??
    Object.values(TRG_PAGE_COMPONENTS)[0];

  if (!PageComponent) {
    return null;
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
      {props.errorBanner && (
        <div
          role="alert"
          className="px-4 py-2 bg-red-50 border-b border-red-200 text-red-700 text-xs font-medium flex items-center justify-between gap-3 flex-shrink-0 z-30"
        >
          <span>{props.errorBanner}</span>
          {props.onDismissError && (
            <button
              type="button"
              onClick={props.onDismissError}
              className="underline cursor-pointer flex-shrink-0"
            >
              Dismiss
            </button>
          )}
        </div>
      )}
      <PageComponent
        activeTrgPageId={trgConfig.id}
        activeChat={props.activeChat}
        entryProviderLabel={props.entryProviderLabel}
        pageConfig={props.pagesConfig?.[trgConfig.componentPageId]}
        onDecision={props.onWindowsLightDecision}
        onSelectTrgPage={props.onSelectTrgPage}
        onSubmitTicket={props.onSubmitTicket}
        onBackToEntry={props.onBackToEntry}
        onOpenWorkspace={props.onOpenWorkspace}
      />
    </div>
  );
}
