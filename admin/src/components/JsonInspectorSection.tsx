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

function stripSchemaVersion(obj: unknown): Record<string, unknown> {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    return {};
  }
  const { schemaVersion: _v, ...rest } = obj as Record<string, unknown>;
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
    () => (draftConfig ? JSON.stringify(draftConfig, null, 2) : '{}'),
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
        };
      }
      return {
        ok: true as const,
        error: null,
        patch: stripSchemaVersion(parsed),
      };
    } catch (err) {
      return {
        ok: false as const,
        error: `Invalid JSON syntax: ${err instanceof Error ? err.message : 'Syntax error'}`,
        patch: null,
      };
    }
  }, [rawText]);

  const compareBaselineObj = useMemo(
    () => stripSchemaVersion(syncedConfig ?? draftConfig),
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

