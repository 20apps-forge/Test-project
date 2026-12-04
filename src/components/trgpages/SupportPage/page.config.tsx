/**
 * Per-Page Self Configuration: SupportPage (`support-center`)
 *
 * - 100% JSON-serializable (no JSX, no React/DOM imports) so `src/App.Config.ts`,
 *   Cloudflare Workers (`functions/api/[[path]].ts`), and future Databases can
 *   store, merge, and hydrate this config safely without touching UI code.
 */

export interface SupportHeaderConfig {
  sectionPrefix: string;
  backToEntryLabel: string;
}

export interface SupportOverviewConfig {
  topicsHeading: string;
}

export interface SupportPageConfig {
  pageId: 'support-center';
  header: SupportHeaderConfig;
  overview: SupportOverviewConfig;
}

export interface PartialSupportPageConfig {
  header?: Partial<SupportHeaderConfig>;
  overview?: Partial<SupportOverviewConfig>;
}

export const SUPPORT_PAGE_CONFIG: SupportPageConfig = {
  pageId: 'support-center',
  header: {
    sectionPrefix: 'Support Center',
    backToEntryLabel: 'Back to Entry',
  },
  overview: {
    topicsHeading: 'Recommended Help Topics',
  },
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function mergeTextSection<T extends { [K in keyof T]: string }>(
  base: T,
  override: unknown
): T {
  const merged = { ...base };
  if (!isPlainObject(override)) {
    return merged;
  }
  for (const key of Object.keys(base) as Array<keyof T>) {
    const raw = override[key as string];
    if (typeof raw === 'string' && raw.trim().length > 0) {
      merged[key] = raw.trim() as T[keyof T];
    }
  }
  return merged;
}

export function resolveSupportPageConfig(
  override?: PartialSupportPageConfig | null,
  base: SupportPageConfig = SUPPORT_PAGE_CONFIG
): SupportPageConfig {
  const safe: SupportPageConfig = {
    pageId: 'support-center',
    header: { ...base.header },
    overview: { ...base.overview },
  };

  if (!isPlainObject(override)) {
    return safe;
  }

  safe.header = mergeTextSection(safe.header, override.header);
  safe.overview = mergeTextSection(safe.overview, override.overview);

  return safe;
}
