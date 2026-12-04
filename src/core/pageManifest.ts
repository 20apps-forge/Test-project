/**
 * Unified Pure-JSON Page Manifest Contract & Generic Shape-Based Config Engine.
 *
 * - 100% Web Standard (zero `node:` imports, zero React/JSX/DOM references)
 *   so it runs identically in Vite (browser), Node.js Express, and Cloudflare Workers.
 */

export type PageGroup = 'entry' | 'trg';

export interface PageManifestMeta {
  title: string;
  label: string;
  description: string;
  providerName?: string;
  category?: string;
  responseEta?: string;
}

export interface PageManifestAssets {
  photos: Record<string, string>;
  videos: Record<string, string>;
  audio: Record<string, string>;
}

export interface PageManifestJson<TConfig = Record<string, unknown>> {
  schemaVersion: 1;
  pageId: string;
  group: PageGroup;
  folderName: string;
  routeIds: string[];
  meta: PageManifestMeta;
  assets: PageManifestAssets;
  config: TConfig;
}

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const DEFAULT_PRESERVED_KEYS = new Set(['pageId', 'id']);
const VALID_PAGE_ID_RE = /^[a-z0-9][a-z0-9-]*$/i;

export function isPlainJsonObject(
  value: unknown
): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export interface ResolveConfigOptions {
  preserveKeys?: ReadonlySet<string>;
}

/**
 * Recursively merges a partial JSON override onto `defaultConfig` using the
 * types of `defaultConfig` as the authoritative shape. Invalid or mismatched
 * override values safely fall back to `defaultConfig`.
 */
export function resolveConfigFromShape<T>(
  defaultConfig: T,
  override: unknown,
  options: ResolveConfigOptions = {}
): T {
  const preserveKeys = options.preserveKeys ?? DEFAULT_PRESERVED_KEYS;

  if (!isPlainJsonObject(defaultConfig)) {
    return defaultConfig;
  }

  const out: Record<string, unknown> = {};
  const overrideObj = isPlainJsonObject(override) ? override : null;

  for (const key of Object.keys(defaultConfig)) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    const baseVal = defaultConfig[key];
    const rawVal = overrideObj ? overrideObj[key] : undefined;

    if (preserveKeys.has(key)) {
      out[key] = baseVal;
      continue;
    }

    if (isPlainJsonObject(baseVal)) {
      out[key] = resolveConfigFromShape(baseVal, rawVal, options);
      continue;
    }

    if (Array.isArray(baseVal)) {
      if (!Array.isArray(rawVal) || hasForbiddenKeyDeep(rawVal)) {
        out[key] = [...baseVal];
        continue;
      }
      if (baseVal.length > 0) {
        const sample = baseVal[0];
        if (typeof sample === 'string') {
          const valid = rawVal.every(
            (item) => typeof item === 'string' && item.trim().length > 0
          );
          out[key] = valid
            ? rawVal.map((item) => (item as string).trim())
            : [...baseVal];
          continue;
        }
        if (typeof sample === 'number') {
          const valid = rawVal.every(
            (item) => typeof item === 'number' && Number.isFinite(item)
          );
          out[key] = valid ? [...rawVal] : [...baseVal];
          continue;
        }
        if (typeof sample === 'boolean') {
          const valid = rawVal.every((item) => typeof item === 'boolean');
          out[key] = valid ? [...rawVal] : [...baseVal];
          continue;
        }
        if (isPlainJsonObject(sample)) {
          const valid = rawVal.every((item) => isPlainJsonObject(item));
          const itemOptions: ResolveConfigOptions = {
            ...options,
            preserveKeys: new Set<string>(),
          };
          out[key] = valid
            ? rawVal.map((item) =>
                resolveConfigFromShape(sample, item, itemOptions)
              )
            : [...baseVal];
          continue;
        }
      }
      out[key] = [...rawVal];
      continue;
    }

    if (typeof baseVal === 'string') {
      out[key] =
        typeof rawVal === 'string' && rawVal.trim().length > 0
          ? rawVal.trim()
          : baseVal;
      continue;
    }

    if (typeof baseVal === 'number') {
      out[key] =
        typeof rawVal === 'number' && Number.isFinite(rawVal)
          ? rawVal
          : baseVal;
      continue;
    }

    if (typeof baseVal === 'boolean') {
      out[key] = typeof rawVal === 'boolean' ? rawVal : baseVal;
      continue;
    }

    out[key] = baseVal;
  }

  return out as T;
}

export type ConfigPatchValidationResult =
  | { ok: true; patch: Record<string, unknown> }
  | { ok: false; error: string };

export interface ValidateConfigOptions {
  forbiddenPatchKeys?: ReadonlySet<string>;
}

/**
 * Strictly validates a partial JSON config patch against `defaultConfig`.
 * Rejects unknown keys, prototype-pollution keys, and primitive type mismatches.
 */
export function validateConfigPatchAgainstShape(
  defaultConfig: Record<string, unknown>,
  rawPatch: unknown,
  pathPrefix: string,
  options: ValidateConfigOptions = {}
): ConfigPatchValidationResult {
  if (!isPlainJsonObject(rawPatch)) {
    return { ok: false, error: `${pathPrefix} must be an object.` };
  }

  const forbiddenPatchKeys = options.forbiddenPatchKeys ?? DEFAULT_PRESERVED_KEYS;
  const allowedKeys = new Set(
    Object.keys(defaultConfig).filter(
      (k) => !FORBIDDEN_KEYS.has(k) && !forbiddenPatchKeys.has(k)
    )
  );
  const patch: Record<string, unknown> = {};

  for (const [key, rawVal] of Object.entries(rawPatch)) {
    if (FORBIDDEN_KEYS.has(key) || !allowedKeys.has(key)) {
      return {
        ok: false,
        error: `Unknown config field "${pathPrefix}.${key}".`,
      };
    }

    if (rawVal === undefined) {
      continue;
    }

    const baseVal = defaultConfig[key];
    const fieldPath = `${pathPrefix}.${key}`;

    if (isPlainJsonObject(baseVal)) {
      const nested = validateConfigPatchAgainstShape(
        baseVal,
        rawVal,
        fieldPath,
        options
      );
      if (!nested.ok) return nested;
      patch[key] = nested.patch;
      continue;
    }

    if (Array.isArray(baseVal)) {
      if (!Array.isArray(rawVal)) {
        return {
          ok: false,
          error: `${fieldPath} must be an array.`,
        };
      }
      if (hasForbiddenKeyDeep(rawVal)) {
        return {
          ok: false,
          error: `${fieldPath} contains forbidden prototype key.`,
        };
      }
      if (baseVal.length > 0) {
        const sample = baseVal[0];
        if (typeof sample === 'string') {
          const normalized: string[] = [];
          for (let i = 0; i < rawVal.length; i++) {
            const item = rawVal[i];
            if (typeof item !== 'string' || !item.trim()) {
              return {
                ok: false,
                error: `${fieldPath}[${i}] must be a non-empty string.`,
              };
            }
            normalized.push(item.trim());
          }
          patch[key] = normalized;
          continue;
        }
        if (typeof sample === 'number') {
          for (let i = 0; i < rawVal.length; i++) {
            const item = rawVal[i];
            if (typeof item !== 'number' || !Number.isFinite(item)) {
              return {
                ok: false,
                error: `${fieldPath}[${i}] must be a finite number.`,
              };
            }
          }
          patch[key] = [...rawVal];
          continue;
        }
        if (typeof sample === 'boolean') {
          for (let i = 0; i < rawVal.length; i++) {
            if (typeof rawVal[i] !== 'boolean') {
              return {
                ok: false,
                error: `${fieldPath}[${i}] must be a boolean.`,
              };
            }
          }
          patch[key] = [...rawVal];
          continue;
        }
        if (isPlainJsonObject(sample)) {
          const itemOptions: ValidateConfigOptions = {
            ...options,
            forbiddenPatchKeys: new Set<string>(),
          };
          const validatedItems: Record<string, unknown>[] = [];
          for (let i = 0; i < rawVal.length; i++) {
            const nested = validateConfigPatchAgainstShape(
              sample,
              rawVal[i],
              `${fieldPath}[${i}]`,
              itemOptions
            );
            if (!nested.ok) return nested;
            validatedItems.push(nested.patch);
          }
          patch[key] = validatedItems;
          continue;
        }
      }
      patch[key] = [...rawVal];
      continue;
    }

    if (typeof baseVal === 'string') {
      if (typeof rawVal !== 'string' || !rawVal.trim()) {
        return {
          ok: false,
          error: `${fieldPath} must be a non-empty string.`,
        };
      }
      patch[key] = rawVal.trim();
      continue;
    }

    if (typeof baseVal === 'number') {
      if (typeof rawVal !== 'number' || !Number.isFinite(rawVal)) {
        return {
          ok: false,
          error: `${fieldPath} must be a finite number.`,
        };
      }
      patch[key] = rawVal;
      continue;
    }

    if (typeof baseVal === 'boolean') {
      if (typeof rawVal !== 'boolean') {
        return {
          ok: false,
          error: `${fieldPath} must be a boolean.`,
        };
      }
      patch[key] = rawVal;
      continue;
    }
  }

  return { ok: true, patch };
}

export type ManifestValidationResult =
  | { ok: true; manifest: PageManifestJson }
  | { ok: false; error: string };

function isStringRecord(value: unknown): value is Record<string, string> {
  if (!isPlainJsonObject(value)) return false;
  for (const [k, v] of Object.entries(value)) {
    if (FORBIDDEN_KEYS.has(k) || typeof v !== 'string') return false;
  }
  return true;
}

const VALID_FOLDER_NAME_RE = /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/;

const ALLOWED_MANIFEST_ROOT_KEYS = new Set([
  'schemaVersion',
  'pageId',
  'group',
  'folderName',
  'routeIds',
  'meta',
  'assets',
  'config',
]);

const ALLOWED_MANIFEST_META_KEYS = new Set([
  'title',
  'label',
  'description',
  'providerName',
  'category',
  'responseEta',
]);

const OPTIONAL_MANIFEST_META_STRINGS = [
  'providerName',
  'category',
  'responseEta',
] as const;

const ALLOWED_MANIFEST_ASSETS_KEYS = new Set(['photos', 'videos', 'audio']);

function findUnknownKey(
  obj: Record<string, unknown>,
  allowed: ReadonlySet<string>
): string | null {
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) return key;
  }
  return null;
}

function hasForbiddenKeyDeep(value: unknown, depth = 0): boolean {
  if (depth > 32 || value === null || typeof value !== 'object') return false;
  if (Array.isArray(value)) {
    return value.some((item) => hasForbiddenKeyDeep(item, depth + 1));
  }
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (FORBIDDEN_KEYS.has(k)) return true;
    if (hasForbiddenKeyDeep(v, depth + 1)) return true;
  }
  return false;
}

/**
 * Validates a raw `page.manifest.json` object before codegen or `/manage/` install.
 */
export function validatePageManifest(raw: unknown): ManifestValidationResult {
  if (!isPlainJsonObject(raw)) {
    return { ok: false, error: 'Manifest must be a JSON object.' };
  }
  const unknownRootKey = findUnknownKey(raw, ALLOWED_MANIFEST_ROOT_KEYS);
  if (unknownRootKey) {
    return {
      ok: false,
      error: `Unknown manifest property "${unknownRootKey}".`,
    };
  }
  if (raw.schemaVersion !== 1) {
    return { ok: false, error: 'Manifest schemaVersion must be 1.' };
  }
  if (typeof raw.pageId !== 'string' || !VALID_PAGE_ID_RE.test(raw.pageId)) {
    return {
      ok: false,
      error: 'Manifest pageId must be an alphanumeric/hyphen slug.',
    };
  }
  if (raw.group !== 'entry' && raw.group !== 'trg') {
    return { ok: false, error: 'Manifest group must be "entry" or "trg".' };
  }
  if (
    typeof raw.folderName !== 'string' ||
    !VALID_FOLDER_NAME_RE.test(raw.folderName)
  ) {
    return {
      ok: false,
      error:
        'Manifest folderName must be a non-empty alphanumeric/hyphen/underscore folder name.',
    };
  }
  if (
    !Array.isArray(raw.routeIds) ||
    raw.routeIds.length === 0 ||
    raw.routeIds.some((r) => typeof r !== 'string' || !VALID_PAGE_ID_RE.test(r))
  ) {
    return {
      ok: false,
      error: 'Manifest routeIds must be a non-empty array of valid route slugs.',
    };
  }
  const seenRouteIds = new Set<string>();
  for (const r of raw.routeIds) {
    if (seenRouteIds.has(r)) {
      return {
        ok: false,
        error: `Duplicate routeId "${r}" inside manifest.`,
      };
    }
    seenRouteIds.add(r);
  }
  if (!isPlainJsonObject(raw.meta)) {
    return { ok: false, error: 'Manifest meta must be an object.' };
  }
  const unknownMetaKey = findUnknownKey(raw.meta, ALLOWED_MANIFEST_META_KEYS);
  if (unknownMetaKey) {
    return {
      ok: false,
      error: `Unknown manifest meta property "${unknownMetaKey}".`,
    };
  }
  const { title, label, description } = raw.meta;
  if (
    typeof title !== 'string' ||
    !title.trim() ||
    typeof label !== 'string' ||
    !label.trim() ||
    typeof description !== 'string' ||
    !description.trim()
  ) {
    return {
      ok: false,
      error: 'Manifest meta.title, meta.label, and meta.description must be non-empty strings.',
    };
  }
  for (const optKey of OPTIONAL_MANIFEST_META_STRINGS) {
    const optVal = raw.meta[optKey];
    if (optVal !== undefined && (typeof optVal !== 'string' || !optVal.trim())) {
      return {
        ok: false,
        error: `Manifest meta.${optKey} must be a non-empty string when provided.`,
      };
    }
  }
  if (!isPlainJsonObject(raw.assets)) {
    return { ok: false, error: 'Manifest assets must be an object.' };
  }
  const unknownAssetsKey = findUnknownKey(raw.assets, ALLOWED_MANIFEST_ASSETS_KEYS);
  if (unknownAssetsKey) {
    return {
      ok: false,
      error: `Unknown manifest assets property "${unknownAssetsKey}".`,
    };
  }
  if (
    !isStringRecord(raw.assets.photos) ||
    !isStringRecord(raw.assets.videos) ||
    !isStringRecord(raw.assets.audio)
  ) {
    return {
      ok: false,
      error: 'Manifest assets.{photos,videos,audio} must be string-to-string maps.',
    };
  }
  if (!isPlainJsonObject(raw.config)) {
    return { ok: false, error: 'Manifest config must be a JSON object.' };
  }
  if (hasForbiddenKeyDeep(raw.config)) {
    return {
      ok: false,
      error: 'Manifest config contains forbidden prototype key.',
    };
  }
  if (raw.config.pageId !== raw.pageId) {
    return {
      ok: false,
      error: 'Manifest config.pageId must match top-level pageId.',
    };
  }

  return {
    ok: true,
    manifest: raw as unknown as PageManifestJson,
  };
}
