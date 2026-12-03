import { TRG_PAGE_COMPONENTS } from '../generated/pages.ui.gen';
import { AppPagesConfig } from '../App.Config';
import { ChatItem } from '../data/mockChats';
import {
  SUPPORT_TRG_PAGE_ID,
  WINDOWS_LIGHT_TRG_PAGE_ID,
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

  const PageComponent =
    TRG_PAGE_COMPONENTS[trgConfig.componentPageId] ??
    TRG_PAGE_COMPONENTS[SUPPORT_TRG_PAGE_ID] ??
    Object.values(TRG_PAGE_COMPONENTS)[0];

  if (!PageComponent) {
    return null;
  }

  return (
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
  );
}
