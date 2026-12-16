/**
 * Per-Page Self Configuration: WindowsLightPage (`windows-light-page`)
 *
 * - 100% JSON-serializable (no JSX, no React/DOM imports) so `src/App.Config.ts`,
 *   Cloudflare Workers (`functions/api/[[path]].ts`), and future Databases can
 *   store, merge, and hydrate this config safely without touching UI code.
 */

export interface WindowsLightTopBannerConfig {
  enabled: boolean;
  title: string;
  paragraph1: string;
  paragraph2: string;
  closeAriaLabel: string;
}

export interface WindowsLightMainDialogConfig {
  enabled: boolean;
  autoShowDelayMs: number;
  confirmActionFeedback: boolean;
  headerTitle: string;
  headline: string;
  subHeading: string;
  subHeadline: string;
  subHeadlineSecondary: string;
  bodyText: string;
  footerBrand: string;
  denyLabel: string;
  confirmLabel: string;
  denyFeedback: string;
  allowFeedback: string;
  closeAriaLabel: string;
}

export interface WindowsLightFloatingCardConfig {
  enabled: boolean;
  brandName: string;
  subtitle: string;
  closeAriaLabel: string;
}

export interface WindowsLightBottomBarConfig {
  noticeText: string;
  alertNoticeText: string;
  backLabel: string;
}

export interface WindowsLightEmptyStateConfig {
  showReopenButton: boolean;
  closedMessage: string;
  reopenLabel: string;
}

export interface WindowsLightPageConfig {
  pageId: 'windows-light-page';
  topBannerPopup: WindowsLightTopBannerConfig;
  mainDialogPopup: WindowsLightMainDialogConfig;
  floatingCardNotice: WindowsLightFloatingCardConfig;
  bottomBarNotice: WindowsLightBottomBarConfig;
  emptyState: WindowsLightEmptyStateConfig;
}

export interface PartialWindowsLightPageConfig {
  topBannerPopup?: Partial<WindowsLightTopBannerConfig>;
  mainDialogPopup?: Partial<WindowsLightMainDialogConfig>;
  floatingCardNotice?: Partial<WindowsLightFloatingCardConfig>;
  bottomBarNotice?: Partial<WindowsLightBottomBarConfig>;
  emptyState?: Partial<WindowsLightEmptyStateConfig>;
}

export const WINDOWS_LIGHT_PAGE_CONFIG: WindowsLightPageConfig = {
  pageId: 'windows-light-page',
  topBannerPopup: {
    enabled: true,
    title: 'DemoDesk — Lorem Ipsum Notice Banner',
    paragraph1:
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
    paragraph2:
      'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.',
    closeAriaLabel: 'Close top banner',
  },
  mainDialogPopup: {
    enabled: true,
    autoShowDelayMs: 0,
    confirmActionFeedback: true,
    headerTitle: 'DemoDesk Preference Center',
    headline: 'Lorem Ipsum Review Completed',
    subHeading: 'System Status: Action Required',
    subHeadline: 'Demo Preferences Updated',
    subHeadlineSecondary: 'System preferences are synchronized and secured',
    bodyText:
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam.',
    footerBrand: 'DemoDesk',
    denyLabel: 'Decline',
    confirmLabel: 'Confirm',
    denyFeedback: 'Lorem ipsum: selection declined (demo).',
    allowFeedback: 'Lorem ipsum: selection confirmed (demo).',
    closeAriaLabel: 'Close main dialog',
  },
  floatingCardNotice: {
    enabled: true,
    brandName: 'DemoDesk',
    subtitle: 'Lorem Ipsum Help',
    closeAriaLabel: 'Close floating notice',
  },
  bottomBarNotice: {
    noticeText:
      'Notice: Lorem ipsum dolor sit amet, consectetur adipiscing elit.',
    alertNoticeText: 'Alert: Immediate Attention Required',
    backLabel: 'Back',
  },
  emptyState: {
    showReopenButton: true,
    closedMessage: 'All mockup popups are closed.',
    reopenLabel: 'Reopen',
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

function mergeMixedSection<T extends object>(
  base: T,
  override: unknown
): T {
  const merged = { ...base };
  if (!isPlainObject(override)) {
    return merged;
  }
  for (const key of Object.keys(base) as Array<keyof T>) {
    const raw = override[key as string];
    const baseVal = base[key];
    if (typeof baseVal === 'boolean') {
      if (typeof raw === 'boolean') {
        merged[key] = raw as T[keyof T];
      }
      continue;
    }
    if (typeof baseVal === 'number') {
      if (
        typeof raw === 'number' &&
        Number.isFinite(raw) &&
        raw >= 0 &&
        raw <= 120000
      ) {
        merged[key] = Math.trunc(raw) as T[keyof T];
      }
      continue;
    }
    if (typeof raw === 'string' && raw.trim().length > 0) {
      merged[key] = raw.trim() as T[keyof T];
    }
  }
  return merged;
}

export function resolveWindowsLightPageConfig(
  override?: PartialWindowsLightPageConfig | null,
  base: WindowsLightPageConfig = WINDOWS_LIGHT_PAGE_CONFIG
): WindowsLightPageConfig {
  const safe: WindowsLightPageConfig = {
    pageId: 'windows-light-page',
    topBannerPopup: { ...base.topBannerPopup },
    mainDialogPopup: { ...base.mainDialogPopup },
    floatingCardNotice: { ...base.floatingCardNotice },
    bottomBarNotice: { ...base.bottomBarNotice },
    emptyState: { ...base.emptyState },
  };

  if (!isPlainObject(override)) {
    return safe;
  }

  safe.topBannerPopup = mergeMixedSection(
    safe.topBannerPopup,
    override.topBannerPopup
  );
  safe.mainDialogPopup = mergeMixedSection(
    safe.mainDialogPopup,
    override.mainDialogPopup
  );
  safe.floatingCardNotice = mergeMixedSection(
    safe.floatingCardNotice,
    override.floatingCardNotice
  );
  safe.bottomBarNotice = mergeTextSection(
    safe.bottomBarNotice,
    override.bottomBarNotice
  );
  safe.emptyState = mergeMixedSection(safe.emptyState, override.emptyState);

  return safe;
}
