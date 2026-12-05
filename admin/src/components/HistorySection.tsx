import { useState } from 'react';
import type { ConfigHistoryEntry } from '../types';
import { ConfirmBar } from './ConfirmBar';
import { Button, Table, TableEmptyRow, TableWrap, Td, Th } from './ui';

interface HistorySectionProps {
  history: ConfigHistoryEntry[];
  saving: boolean;
  onRollback: (id: string) => Promise<void>;
}

export function HistorySection({ history, saving, onRollback }: HistorySectionProps) {
  const [pendingRollbackId, setPendingRollbackId] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-3">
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

      <TableWrap>
        <Table>
          <thead>
            <tr>
              <Th>Snapshot ID</Th>
              <Th>Saved At</Th>
              <Th>Entry Page</Th>
              <Th>Target Page</Th>
              <Th>Action</Th>
            </tr>
          </thead>
          <tbody>
            {history.length === 0 ? (
              <TableEmptyRow
                colSpan={5}
                message="No config snapshots yet. Snapshots are recorded on Save or Reset."
              />
            ) : (
              history.map((entry) => (
                <tr key={entry.id}>
                  <Td className="font-mono">{entry.id}</Td>
                  <Td className="font-mono text-[var(--ui-text-muted)] whitespace-nowrap">
                    {entry.savedAt}
                  </Td>
                  <Td className="font-mono">
                    {entry.config?.routing?.activeEntryPageId || '-'}
                  </Td>
                  <Td className="font-mono">
                    {entry.config?.routing?.activeTrgPageId || '-'}
                  </Td>
                  <Td>
                    <Button
                      variant="primary"
                      size="xs"
                      disabled={saving}
                      onClick={() => setPendingRollbackId(entry.id)}
                    >
                      Rollback
                    </Button>
                  </Td>
                </tr>
              ))
            )}
          </tbody>
        </Table>
      </TableWrap>
    </div>
  );
}
