import { useEffect, useState } from 'react';
import type { AdminSchema, GlobalAppConfig } from '../types';

interface ConfigSectionProps {
  targetObj: Record<string, unknown>;
  basePath: string[];
  cardTitlePrefix: string;
  schema: AdminSchema | null;
  onUpdatePath: (pathParts: string[], value: unknown) => void;
  onInvalidJson: (message: string) => void;
}

function getEnumOptions(pathStr: string, schema: AdminSchema | null): string[] | null {
  if (pathStr === 'routing.activeEntryPageId') {
    return (schema?.entryPageIds || []).filter((id) => id !== 'workspace-control');
  }
  if (pathStr === 'routing.activeTrgPageId') {
    return schema?.trgRouteIds || [];
  }
  if (pathStr === 'routing.defaultView') {
    return ['chats', 'support'];
  }
  if (pathStr === 'profiles.defaultMode') {
    return ['default', 'auto', 'builtin'];
  }
  if (pathStr === 'profiles.defaultScope') {
    return ['direct', 'all'];
  }
  return null;
}

interface SettingControlProps {
  pathParts: string[];
  value: unknown;
  schema: AdminSchema | null;
  onUpdatePath: (pathParts: string[], value: unknown) => void;
  onInvalidJson: (message: string) => void;
}

function SettingControl({
  pathParts,
  value,
  schema,
  onUpdatePath,
  onInvalidJson,
}: SettingControlProps) {
  const pathStr = pathParts.join('.');
  const enumOpts = getEnumOptions(pathStr, schema);
  const serializedValue =
    typeof value === 'object' && value !== null ? JSON.stringify(value, null, 2) : '';
  const [jsonDraft, setJsonDraft] = useState(serializedValue);
  const [jsonErr, setJsonErr] = useState(false);
  const [numDraft, setNumDraft] = useState(typeof value === 'number' ? String(value) : '');

  useEffect(() => {
    setJsonDraft(serializedValue);
    setJsonErr(false);
  }, [serializedValue]);

  useEffect(() => {
    if (typeof value === 'number') {
      setNumDraft(String(value));
    }
  }, [value]);

  const inputClass =
    'w-full rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-900 outline-none focus:border-blue-600 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100';

  if (enumOpts) {
    return (
      <select
        value={String(value ?? '')}
        onChange={(e) => onUpdatePath(pathParts, e.target.value)}
        className={inputClass}
      >
        {enumOpts.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
    );
  }

  if (typeof value === 'boolean') {
    return (
      <label className="inline-flex cursor-pointer items-center gap-2.5">
        <input
          type="checkbox"
          checked={value}
          onChange={(e) => onUpdatePath(pathParts, e.target.checked)}
          className="h-4 w-4 accent-blue-600"
        />
        <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
          {value ? 'true' : 'false'}
        </span>
      </label>
    );
  }

  if (typeof value === 'number') {
    return (
      <input
        type="number"
        value={numDraft}
        onChange={(e) => {
          const raw = e.target.value;
          setNumDraft(raw);
          if (raw.trim() === '') return;
          const num = Number(raw);
          if (Number.isFinite(num)) {
            onUpdatePath(pathParts, num);
          }
        }}
        onBlur={() => {
          if (numDraft.trim() === '' || !Number.isFinite(Number(numDraft))) {
            setNumDraft(String(value));
          }
        }}
        className={inputClass}
      />
    );
  }

  if (typeof value === 'string') {
    const isReadOnlyId = pathParts[pathParts.length - 1] === 'pageId';
    return (
      <input
        type="text"
        value={value}
        readOnly={isReadOnlyId}
        onChange={(e) => onUpdatePath(pathParts, e.target.value)}
        className={`${inputClass} ${
          isReadOnlyId ? 'bg-zinc-50 font-mono text-zinc-500 dark:bg-zinc-900' : ''
        }`}
      />
    );
  }

  return (
    <textarea
      value={jsonDraft}
      onChange={(e) => setJsonDraft(e.target.value)}
      onBlur={() => {
        try {
          const parsed = JSON.parse(jsonDraft);
          setJsonErr(false);
          onUpdatePath(pathParts, parsed);
        } catch (err) {
          setJsonErr(true);
          onInvalidJson(
            `Invalid JSON at ${pathStr}: ${
              err instanceof Error ? err.message : 'Syntax error'
            }`
          );
        }
      }}
      className={`min-h-24 w-full rounded-md border bg-white p-2.5 font-mono text-xs outline-none dark:bg-zinc-950 dark:text-zinc-100 ${
        jsonErr
          ? 'border-red-500'
          : 'border-zinc-200 focus:border-blue-600 dark:border-zinc-700'
      }`}
    />
  );
}

export function ConfigSection({
  targetObj,
  basePath,
  cardTitlePrefix,
  schema,
  onUpdatePath,
  onInvalidJson,
}: ConfigSectionProps) {
  const topScalars: Array<[string, unknown]> = [];
  const nestedSections: Array<[string, Record<string, unknown>]> = [];

  Object.entries(targetObj || {}).forEach(([key, val]) => {
    if (
      val &&
      typeof val === 'object' &&
      !Array.isArray(val) &&
      basePath.length < 2
    ) {
      nestedSections.push([key, val as Record<string, unknown>]);
    } else {
      topScalars.push([key, val]);
    }
  });

  const renderCard = (
    title: string,
    subtitle: string | null,
    entries: Array<[string, unknown]>,
    prefixPath: string[]
  ) => (
    <div
      key={title}
      className="overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
    >
      <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
        <h3 className="text-sm font-semibold">{title}</h3>
        {subtitle && (
          <span className="font-mono text-xs text-zinc-400">{subtitle}</span>
        )}
      </div>
      <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
        {entries.map(([key, val]) => {
          const fullPath = [...prefixPath, key];
          return (
            <div
              key={fullPath.join('.')}
              className="grid grid-cols-1 items-center gap-2 px-4 py-3 sm:grid-cols-[minmax(160px,1fr)_minmax(220px,1.4fr)] sm:gap-4"
            >
              <div className="grid gap-0.5">
                <span className="text-[13px] font-medium">{key}</span>
                <span className="font-mono text-[11px] text-zinc-400">
                  {fullPath.join('.')}
                </span>
              </div>
              <SettingControl
                pathParts={fullPath}
                value={val}
                schema={schema}
                onUpdatePath={onUpdatePath}
                onInvalidJson={onInvalidJson}
              />
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="grid gap-4">
      {topScalars.length > 0 &&
        renderCard(
          cardTitlePrefix || 'General Settings',
          null,
          topScalars,
          basePath
        )}
      {nestedSections.map(([sectionKey, sectionVal]) =>
        renderCard(
          sectionKey,
          [...basePath, sectionKey].join('.'),
          Object.entries(sectionVal),
          [...basePath, sectionKey]
        )
      )}
    </div>
  );
}

export type { GlobalAppConfig };
