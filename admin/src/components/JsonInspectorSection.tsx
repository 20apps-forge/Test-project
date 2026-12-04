import { useEffect, useState } from 'react';
import type { GlobalAppConfig } from '../types';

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
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2 rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
        <button
          type="button"
          onClick={handleExport}
          className="rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-950 dark:hover:bg-zinc-800"
        >
          Export Config JSON
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleApply()}
          className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Apply & Save JSON'}
        </button>
      </div>

      <textarea
        value={rawText}
        onChange={(e) => setRawText(e.target.value)}
        className="min-h-96 w-full rounded-lg border border-zinc-200 bg-white p-3 font-mono text-xs text-zinc-900 outline-none focus:border-blue-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
      />
    </div>
  );
}
