import { useEffect, useRef, useState } from 'react';
import { Code2, List, Plus, X } from 'lucide-react';
import type { AdminChat, AdminSchema, GlobalAppConfig } from '../types';
import { Button, Card, CardHeader, Input, Select, Textarea, Toggle } from './ui';

interface ConfigSectionProps {
  targetObj: Record<string, unknown>;
  basePath: string[];
  cardTitlePrefix: string;
  sectionLabels?: Record<string, string>;
  schema: AdminSchema | null;
  chats?: AdminChat[];
  onUpdatePath: (pathParts: string[], value: unknown) => void;
  onInvalidJson: (message: string) => void;
  onJsonErrorChange?: (pathStr: string, hasError: boolean) => void;
}

const TOKEN_LABELS: Record<string, string> = {
  id: 'ID',
  url: 'URL',
  api: 'API',
  ui: 'UI',
  db: 'DB',
  trg: 'Target',
  aria: 'ARIA',
  ms: '(ms)',
  cta: 'CTA',
  faq: 'FAQ',
  bg: 'Background',
};

export function formatConfigLabel(rawKey: string): string {
  const spaced = rawKey
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([a-zA-Z])(\d+)/g, '$1 $2')
    .replace(/[-_]+/g, ' ')
    .trim();

  if (!spaced) return rawKey;

  const words = spaced.split(/\s+/);
  return words
    .map((word, idx) => {
      const lower = word.toLowerCase();
      if (
        lower === 'id' &&
        idx === words.length - 1 &&
        idx > 0 &&
        words[idx - 1].toLowerCase() === 'page'
      ) {
        return '';
      }
      if (TOKEN_LABELS[lower]) {
        return TOKEN_LABELS[lower];
      }
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .filter(Boolean)
    .join(' ');
}

function getEnumOptions(pathStr: string, schema: AdminSchema | null): string[] | null {
  if (pathStr === 'routing.activeEntryPageId') {
    return schema?.entryPageIds || [];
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

function shouldUseTextarea(key: string, val: string): boolean {
  if (val.length > 72 || val.includes('\n')) return true;
  if (/(label|title|aria|prefix|heading|url|id)$/i.test(key)) return false;
  return /(paragraph|description|subtitle|message|body|notice|summary)/i.test(key);
}

function isFlatStringRecord(val: unknown): val is Record<string, string> {
  if (!val || typeof val !== 'object' || Array.isArray(val)) return false;
  return Object.values(val as Record<string, unknown>).every((v) => typeof v === 'string');
}

interface StringMapRow {
  id: number;
  key: string;
  val: string;
  isDraft?: boolean;
}

interface NumericRule {
  min: number;
  max?: number;
  integer?: boolean;
  hint: string;
}

export function getNumericRule(pathStr: string, leafKey: string): NumericRule | null {
  if (pathStr === 'profiles.apiTimeoutMs' || leafKey === 'apiTimeoutMs') {
    return {
      min: 500,
      max: 60000,
      integer: true,
      hint: 'Enter an integer between 500 and 60000 ms.',
    };
  }
  if (pathStr === 'site.defaultChatId' || leafKey === 'defaultChatId') {
    return {
      min: 1,
      integer: true,
      hint: 'Enter a positive integer (>= 1).',
    };
  }
  if (leafKey.endsWith('DelayMs')) {
    return {
      min: 0,
      max: 120000,
      integer: true,
      hint: 'Enter an integer between 0 and 120000 ms.',
    };
  }
  if (leafKey === 'mobileColumns' || leafKey === 'portraitColumns') {
    return {
      min: 1,
      max: 4,
      integer: true,
      hint: 'Enter an integer between 1 and 4.',
    };
  }
  if (leafKey.endsWith('Columns')) {
    return {
      min: 1,
      max: 6,
      integer: true,
      hint: 'Enter an integer between 1 and 6.',
    };
  }
  if (leafKey === 'contentWidthPercent') {
    return {
      min: 50,
      max: 100,
      integer: true,
      hint: 'Enter an integer between 50 and 100 (%).',
    };
  }
  if (leafKey === 'maxWidthPx') {
    return {
      min: 600,
      max: 2400,
      integer: true,
      hint: 'Enter an integer between 600 and 2400 px.',
    };
  }
  if (leafKey === 'videosPerPage') {
    return {
      min: 1,
      max: 100,
      integer: true,
      hint: 'Enter an integer between 1 and 100.',
    };
  }
  if (leafKey === 'cardRadiusPx') {
    return {
      min: 0,
      max: 24,
      integer: true,
      hint: 'Enter an integer between 0 and 24 px.',
    };
  }
  if (pathStr.startsWith('pages.')) {
    return {
      min: 0,
      max: 120000,
      integer: true,
      hint: 'Enter an integer between 0 and 120000.',
    };
  }
  return null;
}

function validateNumericDraft(raw: string, rule: NumericRule | null): string | null {
  if (raw.trim() === '' || !Number.isFinite(Number(raw))) {
    return 'Enter a valid number (reverts on blur).';
  }
  const num = Number(raw);
  if (rule) {
    if (rule.integer && !Number.isSafeInteger(num)) {
      return rule.hint;
    }
    if (num < rule.min || (rule.max !== undefined && num > rule.max)) {
      return rule.hint;
    }
  }
  return null;
}

interface SettingControlProps {
  pathParts: string[];
  value: unknown;
  schema: AdminSchema | null;
  chats?: AdminChat[];
  onUpdatePath: (pathParts: string[], value: unknown) => void;
  onInvalidJson: (message: string) => void;
  onJsonErrorChange?: (pathStr: string, hasError: boolean) => void;
}

function SettingControl({
  pathParts,
  value,
  schema,
  chats,
  onUpdatePath,
  onInvalidJson,
  onJsonErrorChange,
}: SettingControlProps) {
  const pathStr = pathParts.join('.');
  const leafKey = pathParts[pathParts.length - 1] || '';
  const enumOpts = getEnumOptions(pathStr, schema);
  const flatStringMap = isFlatStringRecord(value);
  const serializedValue =
    typeof value === 'object' && value !== null ? JSON.stringify(value, null, 2) : '';

  const [jsonDraft, setJsonDraft] = useState(serializedValue);
  const [jsonErr, setJsonErr] = useState(false);
  const [jsonErrMsg, setJsonErrMsg] = useState('');
  const [rawMapMode, setRawMapMode] = useState(false);
  const [mapRows, setMapRows] = useState<StringMapRow[]>(() =>
    flatStringMap
      ? Object.entries(value).map(([k, v], i) => ({ id: i + 1, key: k, val: v }))
      : []
  );
  const nextRowIdRef = useRef(1000);
  const lastCommittedSerializedRef = useRef<string | null>(null);
  const lastPathRef = useRef(pathStr);
  const [numDraft, setNumDraft] = useState(typeof value === 'number' ? String(value) : '');
  const [numErr, setNumErr] = useState(false);
  const [numErrMsg, setNumErrMsg] = useState('');
  const numRule = getNumericRule(pathStr, leafKey);
  const onJsonErrorChangeRef = useRef(onJsonErrorChange);
  onJsonErrorChangeRef.current = onJsonErrorChange;

  useEffect(() => {
    setJsonDraft(serializedValue);
    const isExternalSync =
      lastPathRef.current !== pathStr ||
      lastCommittedSerializedRef.current === null ||
      serializedValue !== lastCommittedSerializedRef.current;

    if (isExternalSync) {
      lastPathRef.current = pathStr;
      lastCommittedSerializedRef.current = null;
      setJsonErr(false);
      setJsonErrMsg('');
      if (flatStringMap && value && typeof value === 'object' && !Array.isArray(value)) {
        setMapRows(
          Object.entries(value as Record<string, string>).map(([k, v]) => {
            nextRowIdRef.current += 1;
            return {
              id: nextRowIdRef.current,
              key: k,
              val: v,
            };
          })
        );
      }
      onJsonErrorChangeRef.current?.(pathStr, false);
    }
  }, [pathStr, serializedValue, flatStringMap]);

  useEffect(() => {
    return () => {
      onJsonErrorChangeRef.current?.(pathStr, false);
    };
  }, [pathStr]);

  useEffect(() => {
    if (typeof value === 'number') {
      const nextStr = String(value);
      setNumDraft(nextStr);
      const err = validateNumericDraft(nextStr, getNumericRule(pathStr, leafKey));
      setNumErr(Boolean(err));
      setNumErrMsg(err || '');
      onJsonErrorChangeRef.current?.(pathStr, Boolean(err));
    }
  }, [pathStr, leafKey, value]);

  const commitMapRows = (nextRows: StringMapRow[]) => {
    setMapRows(nextRows);
    const seen = new Set<string>();
    let hasError = false;
    let errText = '';
    const built: Record<string, string> = {};

    for (const row of nextRows) {
      const trimmedKey = row.key.trim();
      if (row.isDraft && !trimmedKey) {
        hasError = true;
        errText = 'Enter a trigger key for the new mapping row or remove it.';
        continue;
      }
      if (!trimmedKey) {
        hasError = true;
        errText = 'Mapping key cannot be empty.';
        continue;
      }
      if (trimmedKey === '__proto__' || trimmedKey === 'constructor' || trimmedKey === 'prototype') {
        hasError = true;
        errText = `Forbidden key: ${trimmedKey}`;
        continue;
      }
      if (seen.has(trimmedKey)) {
        hasError = true;
        errText = `Duplicate key: "${trimmedKey}"`;
        continue;
      }
      seen.add(trimmedKey);
      built[trimmedKey] = row.val;
    }

    setJsonErr(hasError);
    setJsonErrMsg(errText);
    onJsonErrorChangeRef.current?.(pathStr, hasError);
    if (!hasError) {
      lastCommittedSerializedRef.current = JSON.stringify(built, null, 2);
      onUpdatePath(pathParts, built);
    }
  };

  if (enumOpts) {
    const currentVal = String(value ?? '');
    const options =
      currentVal && !enumOpts.includes(currentVal)
        ? [currentVal, ...enumOpts]
        : enumOpts;
    return (
      <Select
        compact
        aria-label={formatConfigLabel(leafKey)}
        value={currentVal}
        onChange={(e) => onUpdatePath(pathParts, e.target.value)}
      >
        {!currentVal && (
          <option value="" disabled>
            Select option...
          </option>
        )}
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </Select>
    );
  }

  if (pathStr === 'site.defaultChatId' && chats && chats.length > 0) {
    const currentNum = typeof value === 'number' ? value : Number(value);
    const hasMatch = Number.isSafeInteger(currentNum) && chats.some((c) => c.id === currentNum);
    return (
      <Select
        compact
        aria-label={formatConfigLabel(leafKey)}
        value={Number.isFinite(currentNum) ? String(currentNum) : ''}
        onChange={(e) => {
          const nextId = Number(e.target.value);
          if (Number.isSafeInteger(nextId) && nextId >= 1) {
            onUpdatePath(pathParts, nextId);
          }
        }}
      >
        {!hasMatch && Number.isFinite(currentNum) && (
          <option value={String(currentNum)}>
            #{currentNum} (Not in live chats)
          </option>
        )}
        {chats.map((chat) => (
          <option key={chat.id} value={String(chat.id)}>
            #{chat.id} — {chat.name}
          </option>
        ))}
      </Select>
    );
  }

  if (typeof value === 'boolean') {
    return (
      <Toggle
        checked={value}
        ariaLabel={formatConfigLabel(leafKey)}
        onChange={(next) => onUpdatePath(pathParts, next)}
      />
    );
  }

  if (typeof value === 'number') {
    return (
      <div className="flex min-w-0 flex-col gap-1">
        <Input
          type="number"
          compact
          min={numRule?.min}
          max={numRule?.max}
          step={numRule?.integer ? 1 : undefined}
          aria-label={formatConfigLabel(leafKey)}
          aria-invalid={numErr}
          invalid={numErr}
          value={numDraft}
          onChange={(e) => {
            const raw = e.target.value;
            setNumDraft(raw);
            const validationErr = validateNumericDraft(raw, numRule);
            if (validationErr) {
              setNumErr(true);
              setNumErrMsg(validationErr);
              onJsonErrorChangeRef.current?.(pathStr, true);
              return;
            }
            const num = Number(raw);
            setNumErr(false);
            setNumErrMsg('');
            onJsonErrorChangeRef.current?.(pathStr, false);
            onUpdatePath(pathParts, num);
          }}
          onBlur={() => {
            if (numDraft.trim() === '' || !Number.isFinite(Number(numDraft))) {
              setNumDraft(String(value));
              setNumErr(false);
              setNumErrMsg('');
              onJsonErrorChangeRef.current?.(pathStr, false);
            }
          }}
        />
        {numErr && (
          <span className="text-[11px] text-[var(--ui-danger)]">
            {numErrMsg || 'Enter a valid number.'}
          </span>
        )}
      </div>
    );
  }

  if (typeof value === 'string') {
    const isReadOnlyId = leafKey === 'pageId';
    if (!isReadOnlyId && shouldUseTextarea(leafKey, value)) {
      return (
        <Textarea
          aria-label={formatConfigLabel(leafKey)}
          rows={value.length > 140 ? 4 : 3}
          value={value}
          onChange={(e) => onUpdatePath(pathParts, e.target.value)}
        />
      );
    }
    return (
      <Input
        type="text"
        compact
        aria-label={formatConfigLabel(leafKey)}
        value={value}
        readOnly={isReadOnlyId}
        onChange={(e) => onUpdatePath(pathParts, e.target.value)}
        className={isReadOnlyId ? 'bg-[var(--ui-surface-subtle)] font-mono text-[var(--ui-text-muted)]' : ''}
      />
    );
  }

  if (flatStringMap && !rawMapMode) {
    const targetRouteOptions =
      pathStr === 'routing.triggerTargetMap' ? schema?.trgRouteIds || [] : [];

    return (
      <div className="flex min-w-0 flex-col gap-1.5">
        {mapRows.length === 0 ? (
          <div className="border border-dashed border-[var(--ui-border)] px-2.5 py-2 text-xs text-[var(--ui-text-muted)]">
            No mappings configured.
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            {mapRows.map((row) => {
              const rowTargetOptions =
                targetRouteOptions.length > 0 && !targetRouteOptions.includes(row.val) && row.val
                  ? [row.val, ...targetRouteOptions]
                  : targetRouteOptions;

              return (
                <div
                  key={row.id}
                  className="grid grid-cols-1 gap-1.5 sm:grid-cols-[minmax(120px,1fr)_minmax(140px,1fr)_auto]"
                >
                  <Input
                    type="text"
                    compact
                    aria-label="Trigger key"
                    placeholder="Trigger key"
                    value={row.key}
                    aria-invalid={!row.key.trim()}
                    invalid={!row.key.trim()}
                    onChange={(e) =>
                      commitMapRows(
                        mapRows.map((r) =>
                          r.id === row.id ? { ...r, key: e.target.value, isDraft: false } : r
                        )
                      )
                    }
                    className="font-mono"
                  />
                  {rowTargetOptions.length > 0 ? (
                    <Select
                      compact
                      aria-label="Target route"
                      value={row.val}
                      onChange={(e) =>
                        commitMapRows(
                          mapRows.map((r) =>
                            r.id === row.id ? { ...r, val: e.target.value, isDraft: false } : r
                          )
                        )
                      }
                    >
                      {rowTargetOptions.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </Select>
                  ) : (
                    <Input
                      type="text"
                      compact
                      aria-label="Mapped value"
                      placeholder="Target value"
                      value={row.val}
                      onChange={(e) =>
                        commitMapRows(
                          mapRows.map((r) =>
                            r.id === row.id ? { ...r, val: e.target.value, isDraft: false } : r
                          )
                        )
                      }
                    />
                  )}
                  <Button
                    variant="ghost"
                    size="xs"
                    aria-label={`Remove ${row.key || 'mapping'}`}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => commitMapRows(mapRows.filter((r) => r.id !== row.id))}
                    className="px-1.5 text-[var(--ui-text-muted)] hover:text-[var(--ui-danger)]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <Button
            variant="secondary"
            size="xs"
            onClick={() => {
              nextRowIdRef.current += 1;
              const defaultVal = targetRouteOptions[0] || '';
              setMapRows((prev) => [
                ...prev,
                { id: nextRowIdRef.current, key: '', val: defaultVal, isDraft: true },
              ]);
              setJsonErr(true);
              setJsonErrMsg('Enter a trigger key for the new mapping row or remove it.');
              onJsonErrorChangeRef.current?.(pathStr, true);
            }}
          >
            <Plus className="h-3 w-3" /> Add Mapping
          </Button>
          <Button
            variant="ghost"
            size="xs"
            onClick={() => {
              setJsonDraft(serializedValue);
              setJsonErr(false);
              setJsonErrMsg('');
              onJsonErrorChangeRef.current?.(pathStr, false);
              setRawMapMode(true);
            }}
          >
            <Code2 className="h-3 w-3" /> Raw JSON
          </Button>
        </div>

        {jsonErr && jsonErrMsg && (
          <div className="text-[11px] text-[var(--ui-danger)]">{jsonErrMsg}</div>
        )}
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Textarea
        aria-label={pathStr}
        aria-invalid={jsonErr}
        invalid={jsonErr}
        rows={5}
        value={jsonDraft}
        onChange={(e) => {
          const nextRaw = e.target.value;
          setJsonDraft(nextRaw);
          try {
            JSON.parse(nextRaw);
            setJsonErr(false);
            setJsonErrMsg('');
            onJsonErrorChangeRef.current?.(pathStr, false);
          } catch (err) {
            setJsonErr(true);
            setJsonErrMsg(err instanceof Error ? err.message : 'Syntax error');
            onJsonErrorChangeRef.current?.(pathStr, true);
          }
        }}
        onBlur={() => {
          try {
            const parsed = JSON.parse(jsonDraft);
            setJsonErr(false);
            setJsonErrMsg('');
            onJsonErrorChangeRef.current?.(pathStr, false);
            onUpdatePath(pathParts, parsed);
          } catch (err) {
            const msg = err instanceof Error ? err.message : 'Syntax error';
            setJsonErr(true);
            setJsonErrMsg(msg);
            onJsonErrorChangeRef.current?.(pathStr, true);
            onInvalidJson(`Invalid JSON at ${pathStr}: ${msg}`);
          }
        }}
        className="font-mono"
      />
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] text-[var(--ui-danger)]">
          {jsonErr ? jsonErrMsg || 'Invalid JSON syntax' : ''}
        </span>
        {flatStringMap && (
          <Button
            variant="ghost"
            size="xs"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              lastCommittedSerializedRef.current = null;
              setRawMapMode(false);
              setJsonErr(false);
              setJsonErrMsg('');
              onJsonErrorChangeRef.current?.(pathStr, false);
            }}
          >
            <List className="h-3 w-3" /> Rows View
          </Button>
        )}
      </div>
    </div>
  );
}

export function ConfigSection({
  targetObj,
  basePath,
  cardTitlePrefix,
  sectionLabels,
  schema,
  chats,
  onUpdatePath,
  onInvalidJson,
  onJsonErrorChange,
}: ConfigSectionProps) {
  const isPageScope = basePath[0] === 'pages';
  const topScalars: Array<[string, unknown]> = [];
  const nestedSections: Array<[string, Record<string, unknown>]> = [];

  Object.entries(targetObj || {}).forEach(([key, val]) => {
    if (isPageScope && key === 'pageId') {
      return;
    }
    if (val && typeof val === 'object' && !Array.isArray(val) && basePath.length < 3) {
      nestedSections.push([key, val as Record<string, unknown>]);
    } else {
      topScalars.push([key, val]);
    }
  });

  const renderCard = (
    rawTitle: string,
    entries: Array<[string, unknown]>,
    prefixPath: string[]
  ) => (
    <Card key={rawTitle}>
      <CardHeader
        title={
          <span title={prefixPath.join('.') || rawTitle}>
            {sectionLabels?.[rawTitle] || formatConfigLabel(rawTitle)}
          </span>
        }
      />
      <div className="divide-y divide-[var(--ui-border)]">
        {entries.map(([key, val]) => {
          const fullPath = [...prefixPath, key];
          const isMultiline =
            (typeof val === 'string' && shouldUseTextarea(key, val)) ||
            (typeof val === 'object' && val !== null);

          return (
            <div
              key={fullPath.join('.')}
              className={`grid grid-cols-1 gap-1.5 px-3 py-2 sm:grid-cols-[200px_1fr] sm:gap-4 ${
                isMultiline ? 'sm:items-start' : 'sm:items-center'
              }`}
            >
              <label
                title={fullPath.join('.')}
                className={`min-w-0 truncate text-xs font-normal text-[var(--ui-text)] ${
                  isMultiline ? 'sm:pt-1.5' : ''
                }`}
              >
                {formatConfigLabel(key)}
              </label>
              <div className="min-w-0">
                <SettingControl
                  pathParts={fullPath}
                  value={val}
                  schema={schema}
                  chats={chats}
                  onUpdatePath={onUpdatePath}
                  onInvalidJson={onInvalidJson}
                  onJsonErrorChange={onJsonErrorChange}
                />
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );

  if (topScalars.length === 0 && nestedSections.length === 0) {
    return (
      <Card className="p-4 text-center text-xs text-[var(--ui-text-muted)]">
        No configurable fields available for this section.
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {topScalars.length > 0 &&
        renderCard(cardTitlePrefix || 'General Settings', topScalars, basePath)}
      {nestedSections.map(([sectionKey, sectionVal]) =>
        renderCard(sectionKey, Object.entries(sectionVal), [...basePath, sectionKey])
      )}
    </div>
  );
}

export type { GlobalAppConfig };
