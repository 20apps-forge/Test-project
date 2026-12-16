/**
 * Per-Page Self Configuration: InstagramEntryPage (`instagram-direct`)
 *
 * - 100% JSON-serializable (no JSX, no React/DOM imports) so `src/App.Config.ts`,
 *   Cloudflare Workers (`functions/api/[[path]].ts`), and future Databases can
 *   store, merge, and hydrate this config safely without touching UI code.
 */

export interface InstagramEntryPopupConfig {
  enabled: boolean;
  autoShowOnEntry: boolean;
  autoShowDelayMs: number;
  brandTitle: string;
  message: string;
  acceptLabel: string;
  ignoreLabel: string;
  closeAriaLabel: string;
}

export interface InstagramInboxConfig {
  title: string;
  searchPlaceholder: string;
  supportButtonLabel: string;
  emptySearchMessage: string;
  resetSearchLabel: string;
}

export interface InstagramThreadConfig {
  supportCenterLabel: string;
  emptySelectionMessage: string;
  inactiveSubtitle: string;
  activeSubtitle: string;
}

export interface InstagramPageConfig {
  pageId: 'instagram-direct';
  entryPopup: InstagramEntryPopupConfig;
  inbox: InstagramInboxConfig;
  thread: InstagramThreadConfig;
}

export interface PartialInstagramPageConfig {
  entryPopup?: Partial<InstagramEntryPopupConfig>;
  inbox?: Partial<InstagramInboxConfig>;
  thread?: Partial<InstagramThreadConfig>;
}

export const INSTAGRAM_PAGE_CONFIG: InstagramPageConfig = {
  pageId: 'instagram-direct',
  entryPopup: {
    enabled: true,
    autoShowOnEntry: true,
    autoShowDelayMs: 2500,
    brandTitle: 'Instagram',
    message:
      'Continue to review Direct Messaging notifications, account support options, and conversation settings.',
    acceptLabel: 'Accept',
    ignoreLabel: 'Ignore',
    closeAriaLabel: 'Close notice',
  },
  inbox: {
    title: 'Direct Messages',
    searchPlaceholder: 'Search Direct',
    supportButtonLabel: 'Support',
    emptySearchMessage: 'No Direct threads match your search.',
    resetSearchLabel: 'Reset search',
  },
  thread: {
    supportCenterLabel: 'Support Center',
    emptySelectionMessage: 'Select a Direct thread to view messages.',
    inactiveSubtitle: 'Instagram Direct',
    activeSubtitle: 'Active now',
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

function mergeEntryPopupSection(
  base: InstagramEntryPopupConfig,
  override: unknown
): InstagramEntryPopupConfig {
  const merged = { ...base };
  if (!isPlainObject(override)) {
    return merged;
  }
  if (typeof override.enabled === 'boolean') {
    merged.enabled = override.enabled;
  }
  if (typeof override.autoShowOnEntry === 'boolean') {
    merged.autoShowOnEntry = override.autoShowOnEntry;
  }
  if (
    typeof override.autoShowDelayMs === 'number' &&
    Number.isFinite(override.autoShowDelayMs) &&
    override.autoShowDelayMs >= 0 &&
    override.autoShowDelayMs <= 120000
  ) {
    merged.autoShowDelayMs = Math.trunc(override.autoShowDelayMs);
  }
  for (const key of [
    'brandTitle',
    'message',
    'acceptLabel',
    'ignoreLabel',
    'closeAriaLabel',
  ] as const) {
    const raw = override[key];
    if (typeof raw === 'string' && raw.trim().length > 0) {
      merged[key] = raw.trim();
    }
  }
  return merged;
}

export function resolveInstagramPageConfig(
  override?: PartialInstagramPageConfig | null,
  base: InstagramPageConfig = INSTAGRAM_PAGE_CONFIG
): InstagramPageConfig {
  const safe: InstagramPageConfig = {
    pageId: 'instagram-direct',
    entryPopup: { ...base.entryPopup },
    inbox: { ...base.inbox },
    thread: { ...base.thread },
  };

  if (!isPlainObject(override)) {
    return safe;
  }

  safe.entryPopup = mergeEntryPopupSection(safe.entryPopup, override.entryPopup);
  safe.inbox = mergeTextSection(safe.inbox, override.inbox);
  safe.thread = mergeTextSection(safe.thread, override.thread);

  return safe;
}
