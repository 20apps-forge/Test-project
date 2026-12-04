import { useState } from 'react';
import type { ConfigHistoryEntry } from '../types';
import { ConfirmBar } from './ConfirmBar';

interface HistorySectionProps {
  history: ConfigHistoryEntry[];
  saving: boolean;
  onRollback: (id: string) => Promise<void>;
}

export function HistorySection({ history, saving, onRollback }: HistorySectionProps) {
  const [pendingRollbackId, setPendingRollbackId] = useState<string | null>(null);

  return (
    <div className="grid gap-3">
      {pendingRollbackId && (
        <ConfirmBar
          message={`Rollback configuration to snapshot ${pendingRollbackId}?`}
          confirmLabel="Confirm Rollback"
          busy={saving}
          onCancel={() => setPendingRollbackId(null)}
          onConfirm={async () => {
            const targetId = pendingRollbackId;
            setPendingRollbackId(null);
            await onRollback(targetId);
          }}
        />
      )}

      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-semibold tracking-wider text-zinc-500 uppercase dark:border-zinc-800 dark:bg-zinc-800/60 dark:text-zinc-400">
            <tr>
              <th className="px-3 py-2.5">Snapshot ID</th>
              <th className="px-3 py-2.5">Saved At</th>
              <th className="px-3 py-2.5">Entry Page</th>
              <th className="px-3 py-2.5">Target Page</th>
              <th className="px-3 py-2.5">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {history.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-4 text-zinc-400">
                  No config snapshots yet. Snapshots are recorded automatically on Save or Reset.
                </td>
              </tr>
            ) : (
              history.map((entry) => (
                <tr key={entry.id}>
                  <td className="px-3 py-2 font-mono">{entry.id}</td>
                  <td className="px-3 py-2 font-mono text-zinc-400">{entry.savedAt}</td>
                  <td className="px-3 py-2 font-mono">
                    {entry.config?.routing?.activeEntryPageId || '-'}
                  </td>
                  <td className="px-3 py-2 font-mono">
                    {entry.config?.routing?.activeTrgPageId || '-'}
                  </td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => setPendingRollbackId(entry.id)}
                      className="rounded bg-blue-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      Rollback
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
