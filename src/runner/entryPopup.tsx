import { useEffect, useState } from 'react';
import { ArrowRight, LifeBuoy, X } from 'lucide-react';
import {
  GLOBAL_APP_CONFIG,
  PopupConfig,
  resolvePopupDismissPolicy,
  RoutingConfig,
} from '../App.Config';
import {
  resolveTargetByTrigger,
  resolveTargetPage,
  TRG_PAGE_LIST,
  TrgPageId,
} from '../trgCore/trgRouting';
import { EntryPageId, getEntryPageMeta } from './entryRouting';

export interface EntryPopupFeatureConfig {
  enabled: boolean;
  title: string;
  description: string;
  continueLabel: string;
  cancelLabel: string;
  showTargetSelector: boolean;
  lockPopup: boolean;
  closeOnBackdropClick: boolean;
  backdropBlur: boolean;
  showCloseIcon: boolean;
  showIgnoreButton: boolean;
  allowEscapeClose: boolean;
  defaultTargetPageId: TrgPageId;
}

/**
 * Compact configuration builder controlling popup copy, enabled features,
 * and which `trgpages/` destination is opened on Continue.
 */
export function buildEntryPopupConfig(params: {
  entryPageId: EntryPageId;
  sourceTrigger?: string | null;
  requestedTrgPageId?: TrgPageId | null;
  popupConfig?: PopupConfig;
  routingConfig?: Pick<RoutingConfig, 'activeTrgPageId' | 'triggerTargetMap'>;
}): EntryPopupFeatureConfig {
  const popupSettings = params.popupConfig ?? GLOBAL_APP_CONFIG.popup;
  const routingSettings = params.routingConfig ?? GLOBAL_APP_CONFIG.routing;
  const providerMeta = getEntryPageMeta(params.entryPageId);
  const resolvedTrgId =
    params.requestedTrgPageId ??
    resolveTargetByTrigger(params.sourceTrigger, routingSettings);
  const trgMeta = resolveTargetPage(
    resolvedTrgId,
    routingSettings.activeTrgPageId
  );

  const dismissPolicy = resolvePopupDismissPolicy(popupSettings);

  return {
    enabled: popupSettings.enabled,
    title: `Continue to ${trgMeta.title}`,
    description: trgMeta.subtitle
      ? `Triggered from ${providerMeta.providerName}. ${trgMeta.subtitle}`
      : `Triggered from ${providerMeta.providerName}. Destination: ${trgMeta.category}.`,
    continueLabel: popupSettings.continueLabel,
    cancelLabel:
      popupSettings.cancelLabel?.trim() || GLOBAL_APP_CONFIG.popup.cancelLabel,
    showTargetSelector: popupSettings.showTargetSelector,
    lockPopup: dismissPolicy.lockPopup,
    closeOnBackdropClick: dismissPolicy.closeOnBackdropClick,
    backdropBlur:
      typeof popupSettings.backdropBlur === 'boolean'
        ? popupSettings.backdropBlur
        : GLOBAL_APP_CONFIG.popup.backdropBlur,
    showCloseIcon: dismissPolicy.showCloseIcon,
    showIgnoreButton: dismissPolicy.showIgnoreButton,
    allowEscapeClose: dismissPolicy.allowEscapeClose,
    defaultTargetPageId: trgMeta.id,
  };
}

export interface EntryPopupProps {
  isOpen: boolean;
  entryPageId: EntryPageId;
  targetPageId: TrgPageId;
  sourceTrigger: string | null;
  popupConfig?: PopupConfig;
  routingConfig?: Pick<RoutingConfig, 'activeTrgPageId' | 'triggerTargetMap'>;
  onContinue: (trgPageId: TrgPageId) => void;
  onClose: () => void;
}

export function EntryPopup({
  isOpen,
  entryPageId,
  targetPageId,
  sourceTrigger,
  popupConfig,
  routingConfig,
  onContinue,
  onClose,
}: EntryPopupProps) {
  const config = buildEntryPopupConfig({
    entryPageId,
    sourceTrigger,
    requestedTrgPageId: targetPageId,
    popupConfig,
    routingConfig,
  });

  const [selectedTrgId, setSelectedTrgId] = useState<TrgPageId>(
    config.defaultTargetPageId
  );

  useEffect(() => {
    setSelectedTrgId(config.defaultTargetPageId);
  }, [config.defaultTargetPageId, isOpen]);

  useEffect(() => {
    if (!isOpen || !config.enabled) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (config.allowEscapeClose) {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, config.enabled, config.allowEscapeClose, onClose]);

  if (!isOpen || !config.enabled) return null;

  const providerMeta = getEntryPageMeta(entryPageId);
  const selectedTarget = resolveTargetPage(selectedTrgId);
  const displayTitle = `Continue to ${selectedTarget.title}`;
  const displayDescription = selectedTarget.subtitle
    ? `Triggered from ${providerMeta.providerName}. ${selectedTarget.subtitle}`
    : `Triggered from ${providerMeta.providerName}. Destination: ${selectedTarget.category}.`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="entry-popup-title"
      onClick={(event) => {
        if (
          config.closeOnBackdropClick &&
          event.target === event.currentTarget
        ) {
          onClose();
        }
      }}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-black/40 ${
        config.backdropBlur ? 'backdrop-blur-[2px] ' : ''
      }p-4`}
    >
      <div className="w-full max-w-md rounded-2xl bg-white border border-gray-200 shadow-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 p-5 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-fb-active text-blue-600 flex items-center justify-center flex-shrink-0">
              <LifeBuoy className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-gray-500">
                {providerMeta.providerName} · {selectedTarget.category}
              </p>
              <h2
                id="entry-popup-title"
                className="text-base font-bold text-gray-900"
              >
                {displayTitle}
              </h2>
            </div>
          </div>
          {config.showCloseIcon && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close popup"
              className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-500 cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Body */}
        <div className="p-5 flex flex-col gap-4">
          <p className="text-sm text-gray-600 leading-relaxed">
            {displayDescription}
          </p>

          {config.showTargetSelector && (
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="popup-target-select"
                className="text-xs font-medium text-gray-600"
              >
                Destination Support Page
              </label>
              <select
                id="popup-target-select"
                value={selectedTrgId}
                onChange={(e) => setSelectedTrgId(e.target.value as TrgPageId)}
                className="bg-fb-bg rounded-xl px-3 py-2 text-sm text-gray-800 focus:outline-none"
              >
                {TRG_PAGE_LIST.map((trg) => (
                  <option key={trg.id} value={trg.id}>
                    {trg.title}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-end gap-2">
          <div className="flex items-center gap-2">
            {config.showIgnoreButton && (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-full bg-white border border-gray-200 hover:bg-gray-100 text-xs font-semibold text-gray-700 cursor-pointer transition-colors"
              >
                {config.cancelLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => onContinue(selectedTrgId)}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-xs font-semibold text-white cursor-pointer transition-colors"
            >
              {config.continueLabel}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
