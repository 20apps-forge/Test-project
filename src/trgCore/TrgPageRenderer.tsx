import { ComponentType } from 'react';
import { INSTALLED_TRG_MANIFESTS } from '../generated/pages.manifest.gen';
import { TRG_PAGE_COMPONENTS } from '../generated/pages.ui.gen';
import { AppPagesConfig, PopupConfig } from '../App.Config';
import { PageManifestJson } from '../core/pageManifest';
import { ChatItem } from '../data/mockChats';
import { resolveTargetPage, TrgPageId } from './trgRouting';

export interface TrgPageRendererProps {
  activeTrgPageId: TrgPageId;
  fallbackTrgPageId?: TrgPageId;
  activeChat: ChatItem | null;
  entryProviderLabel: string;
  popupConfig?: PopupConfig;
  pagesConfig?: Partial<AppPagesConfig>;
  errorBanner?: string | null;
  onDismissError?: () => void;
  onSelectTrgPage: (id: TrgPageId) => void;
  onBackToEntry: () => void;
}

export function resolveTrgComponent<TComponent extends ComponentType<any>>(
  componentPageId: string,
  components: Record<string, TComponent>,
  manifests: readonly PageManifestJson[] = INSTALLED_TRG_MANIFESTS
): TComponent | undefined {
  const fallbackTrgId = manifests[0]?.pageId;
  return (
    components[componentPageId] ??
    (fallbackTrgId ? components[fallbackTrgId] : undefined) ??
    Object.values(components)[0]
  );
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

  if (!trgConfig) {
    return null;
  }

  const PageComponent = resolveTrgComponent(
    trgConfig.componentPageId,
    TRG_PAGE_COMPONENTS,
    INSTALLED_TRG_MANIFESTS
  );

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
        popupConfig={props.popupConfig}
        pageConfig={props.pagesConfig?.[trgConfig.componentPageId]}
        onSelectTrgPage={props.onSelectTrgPage}
        onBackToEntry={props.onBackToEntry}
      />
    </div>
  );
}
