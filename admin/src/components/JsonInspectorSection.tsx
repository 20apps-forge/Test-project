import { useEffect, useState } from 'react';
import type { GlobalAppConfig } from '../types';
import { Button, Card, Textarea } from './ui';

interface JsonInspectorSectionProps {
  draftConfig: GlobalAppConfig | null;
  saving: boolean;
  onApplyJson: (patch: Record<string, unknown>) => Promise<void>;
  onError: (msg: string) => void;
}

export function JsonInspectorSection({
  draftConfig,
  saving,
  onApplyJson,
  onError,
}: JsonInspectorSectionProps) {
  const [rawText, setRawText] = useState(() =>
    draftConfig ? JSON.stringify(draftConfig, null, 2) : '{}'
  );

  useEffect(() => {
    setRawText(draftConfig ? JSON.stringify(draftConfig, null, 2) : '{}');
  }, [draftConfig]);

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
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(rawText);
    } catch (err) {
      onError(
        `Invalid JSON syntax: ${err instanceof Error ? err.message : 'Syntax error'}`
      );
      return;
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      onError('Config JSON must be an object.');
      return;
    }
    const { schemaVersion: _v, ...patch } = parsed as Record<string, unknown>;
    await onApplyJson(patch);
  };

  return (
    <div className="flex flex-col gap-3">
      <Card className="flex flex-wrap items-center justify-between gap-2 p-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <Button variant="secondary" size="xs" onClick={handleExport}>
            Export Config JSON
          </Button>
          <Button
            variant="primary"
            size="xs"
            disabled={saving}
            onClick={() => void handleApply()}
          >
            {saving ? 'Saving...' : 'Apply & Save JSON'}
          </Button>
        </div>
      </Card>

      <Textarea
        aria-label="Raw Config JSON"
        rows={18}
        value={rawText}
        onChange={(e) => setRawText(e.target.value)}
        className="min-h-96 font-mono"
      />
    </div>
  );
}
