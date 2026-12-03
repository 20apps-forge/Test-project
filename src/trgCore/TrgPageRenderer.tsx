import { AppPagesConfig } from '../App.Config';
import { ChatItem } from '../data/mockChats';
import {
  SUPPORT_TRG_PAGE_ID,
  SupportPage,
  WINDOWS_LIGHT_TRG_PAGE_ID,
  WindowsLightPage,
} from '../trgpages';
import { resolveTargetPage, TrgPageId } from './trgRouting';

export interface TrgPageRendererProps {
  activeTrgPageId: TrgPageId;
  fallbackTrgPageId?: TrgPageId;
  activeChat: ChatItem | null;
  entryProviderLabel: string;
  pagesConfig?: Pick<
    AppPagesConfig,
    typeof SUPPORT_TRG_PAGE_ID | typeof WINDOWS_LIGHT_TRG_PAGE_ID
  >;
  onSelectTrgPage: (id: TrgPageId) => void;
  onSubmitTicket: (
    title: string,
    linkedChatId?: number,
    details?: string
  ) => Promise<boolean> | boolean | void;
  onWindowsLightDecision?: (decision: 'allow' | 'deny') => void;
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

  switch (trgConfig.componentPageId) {
    case WINDOWS_LIGHT_TRG_PAGE_ID:
      return (
        <WindowsLightPage
          pageConfig={props.pagesConfig?.[WINDOWS_LIGHT_TRG_PAGE_ID]}
          onDecision={props.onWindowsLightDecision}
          onBackToEntry={props.onBackToEntry}
          onOpenWorkspace={props.onOpenWorkspace}
        />
      );
    case SUPPORT_TRG_PAGE_ID:
    default:
      return (
        <SupportPage
          activeTrgPageId={trgConfig.id}
          activeChat={props.activeChat}
          entryProviderLabel={props.entryProviderLabel}
          pageConfig={props.pagesConfig?.[SUPPORT_TRG_PAGE_ID]}
          onSelectTrgPage={props.onSelectTrgPage}
          onSubmitTicket={props.onSubmitTicket}
          onBackToEntry={props.onBackToEntry}
          onOpenWorkspace={props.onOpenWorkspace}
        />
      );
  }
}
