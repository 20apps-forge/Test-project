import { useEffect, useMemo, useRef, useState } from 'react';
import type { GlobalAppConfig } from '../types';
import { Badge, Button, Card, Textarea } from './ui';

interface JsonInspectorSectionProps {
  draftConfig: GlobalAppConfig | null;
  syncedConfig?: GlobalAppConfig | null;
  saving: boolean;
  controlledRawText?: string | null;
  onRawTextChange?: (nextText: string | null) => void;
  onDirtyChange?: (dirty: boolean) => void;
  onApplyJson: (patch: Record<string, unknown>) => Promise<void>;
  onError: (msg: string) => void;
}

const DEPRECATED_LEGACY_POPUP_KEYS = ['autoShowOnEntry', 'autoShowDelayMs'] as const;

export function findDeprecatedLegacyPopupKeys(obj: unknown): string[] {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return [];
  const popup = (obj as Record<string, unknown>).popup;
  if (!popup || typeof popup !== 'object' || Array.isArray(popup)) return [];
  const popupObj = popup as Record<string, unknown>;
  return DEPRECATED_LEGACY_POPUP_KEYS.filter((key) =>
    Object.prototype.hasOwnProperty.call(popupObj, key)
  ).map((key) => `popup.${key}`);
}

export function stripDisplayOnlyKeys(obj: unknown): Record<string, unknown> {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return {};
  }
  const { schemaVersion: _v, ...rest } = obj as Record<string, unknown>;
  if (rest.popup && typeof rest.popup === 'object' && !Array.isArray(rest.popup)) {
    const popupCopy = { ...(rest.popup as Record<string, unknown>) };
    for (const key of DEPRECATED_LEGACY_POPUP_KEYS) {
      delete popupCopy[key];
    }
    rest.popup = popupCopy;
  }
  return rest;
}

export function JsonInspectorSection({
  draftConfig,
  syncedConfig,
  saving,
  controlledRawText,
  onRawTextChange,
  onDirtyChange,
  onApplyJson,
  onError,
}: JsonInspectorSectionProps) {
  const baselineText = useMemo(
    () => (draftConfig ? JSON.stringify(stripDisplayOnlyKeys(draftConfig), null, 2) : '{}'),
    [draftConfig]
  );
  const [localRawText, setLocalRawText] = useState(baselineText);
  const isControlled = controlledRawText !== undefined;
  const rawText =
    isControlled && controlledRawText !== null ? controlledRawText : localRawText;

  const onDirtyChangeRef = useRef(onDirtyChange);
  onDirtyChangeRef.current = onDirtyChange;

  useEffect(() => {
    setLocalRawText(baselineText);
  }, [baselineText]);

  const parseResult = useMemo(() => {
    try {
      const parsed = JSON.parse(rawText);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return {
          ok: false as const,
          error: 'Config JSON must be an object.',
          patch: null,
          deprecatedKeys: [] as string[],
        };
      }
      return {
        ok: true as const,
        error: null,
        patch: stripDisplayOnlyKeys(parsed),
        deprecatedKeys: findDeprecatedLegacyPopupKeys(parsed),
      };
    } catch (err) {
      return {
        ok: false as const,
        error: `Invalid JSON syntax: ${err instanceof Error ? err.message : 'Syntax error'}`,
        patch: null,
        deprecatedKeys: [] as string[],
      };
    }
  }, [rawText]);

  const compareBaselineObj = useMemo(
    () => stripDisplayOnlyKeys(syncedConfig ?? draftConfig),
    [syncedConfig, draftConfig]
  );

  const hasTextDiff = rawText !== baselineText;
  const hasConfigChanges = useMemo(() => {
    if (!parseResult.ok) return false;
    return JSON.stringify(parseResult.patch) !== JSON.stringify(compareBaselineObj);
  }, [parseResult, compareBaselineObj]);

  const isJsonDirty = hasTextDiff || !parseResult.ok;

  useEffect(() => {
    onDirtyChangeRef.current?.(isJsonDirty);
  }, [isJsonDirty]);

  useEffect(() => {
    return () => {
      onDirtyChangeRef.current?.(false);
    };
  }, []);

  const updateRawText = (nextVal: string) => {
    if (isControlled) {
      onRawTextChange?.(nextVal === baselineText ? null : nextVal);
    } else {
      setLocalRawText(nextVal);
    }
  };

  const handleDiscard = () => {
    if (isControlled) {
      onRawTextChange?.(null);
    } else {
      setLocalRawText(baselineText);
    }
  };

  const handleExport = () => {
    const blob = new Blob([rawText], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'app-config-snapshot.json';
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleApply = async () => {
    if (!parseResult.ok || !parseResult.patch) {
      onError(parseResult.error || 'Invalid JSON syntax');
      return;
    }
    if (!hasConfigChanges) {
      return;
    }
    await onApplyJson(parseResult.patch);
  };

  return (
    <div className="flex flex-col gap-3">
      <Card className="flex flex-wrap items-center justify-between gap-2 p-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <Button variant="secondary" size="xs" onClick={handleExport}>
            Export Config JSON
          </Button>
          {hasTextDiff && (
            <Button
              variant="ghost"
              size="xs"
              disabled={saving}
              onClick={handleDiscard}
            >
              Discard Edits
            </Button>
          )}
          <Button
            variant="primary"
            size="xs"
            disabled={saving || !parseResult.ok || !hasConfigChanges}
            title={
              !parseResult.ok
                ? parseResult.error || 'Fix JSON syntax errors first'
                : !hasConfigChanges
                  ? 'No changes to save'
                  : undefined
            }
            onClick={() => void handleApply()}
          >
            {saving ? 'Saving...' : 'Apply & Save JSON'}
          </Button>
        </div>

        <div className="flex items-center gap-1.5">
          {!parseResult.ok ? (
            <Badge tone="danger">Invalid JSON</Badge>
          ) : hasConfigChanges ? (
            <Badge tone="warn">Modified</Badge>
          ) : (
            <Badge tone="ok">Synced</Badge>
          )}
        </div>
      </Card>

      {!parseResult.ok && (
        <div
          role="alert"
          className="border border-[var(--ui-danger)]/40 bg-[var(--ui-danger-soft)] px-2.5 py-1.5 text-xs text-[var(--ui-danger)]"
        >
          {parseResult.error}
        </div>
      )}

      {parseResult.ok && parseResult.deprecatedKeys.length > 0 && (
        <div
          role="note"
          data-deprecated-keys-warning="true"
          className="border border-[var(--ui-warn)]/40 bg-[var(--ui-warn-soft)] px-2.5 py-1.5 text-xs text-[var(--ui-warn)]"
        >
          Deprecated legacy key(s) detected:{' '}
          <code className="font-mono">{parseResult.deprecatedKeys.join(', ')}</code>. Entry popup
          timing is configured per-page under{' '}
          <code className="font-mono">pages.&lt;entryPageId&gt;.entryPopup</code>; deprecated keys
          are omitted when saving.
        </div>
      )}

      <Textarea
        aria-label="Raw Config JSON"
        aria-invalid={!parseResult.ok}
        invalid={!parseResult.ok}
        rows={18}
        value={rawText}
        onChange={(e) => updateRawText(e.target.value)}
        className="min-h-96 font-mono"
      />
    </div>
  );
}

