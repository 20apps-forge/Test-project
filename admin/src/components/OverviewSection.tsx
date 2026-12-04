import type { AdminHealth, AdminSchema, GlobalAppConfig } from '../types';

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
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {metrics.map(([label, value]) => (
        <div
          key={label}
          className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
        >
          <div className="mb-1.5 text-xs text-zinc-500 dark:text-zinc-400">{label}</div>
          <div className="truncate font-mono text-base font-semibold text-zinc-950 dark:text-zinc-50">
            {value}
          </div>
        </div>
      ))}
    </div>
  );
}
