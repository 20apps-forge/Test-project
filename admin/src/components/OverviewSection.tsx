import type { AdminHealth, AdminSchema, GlobalAppConfig } from '../types';
import { Card } from './ui';

interface OverviewSectionProps {
  health: AdminHealth | null;
  schema: AdminSchema | null;
  draftConfig: GlobalAppConfig | null;
  historyCount: number;
}

export function OverviewSection({
  health,
  schema,
  draftConfig,
  historyCount,
}: OverviewSectionProps) {
  const metrics: Array<[string, string]> = [
    ['Storage Mode', health?.storageMode || 'unknown'],
    [
      'Storage Health',
      !health ? 'Offline / Unknown' : health.storageHealthy ? 'Healthy (200)' : 'Degraded (503)',
    ],
    ['Runtime', health?.runtime || 'unknown'],
    ['Entry Pages', String(schema?.entryPageIds?.length ?? 0)],
    ['Target Pages', String(schema?.trgPageIds?.length ?? 0)],
    ['Config Snapshots', String(historyCount)],
    ['Active Entry', draftConfig?.routing?.activeEntryPageId || '-'],
    ['Active Target', draftConfig?.routing?.activeTrgPageId || '-'],
  ];

  return (
    <div className="@container">
      <div className="grid grid-cols-2 gap-2.5 @[600px]:grid-cols-4">
        {metrics.map(([label, value]) => (
          <Card key={label} className="p-3">
            <div className="mb-1 text-[11px] text-[var(--ui-text-muted)]">{label}</div>
            <div
              title={value}
              className="truncate font-mono text-sm font-medium text-[var(--ui-text)]"
            >
              {value}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
