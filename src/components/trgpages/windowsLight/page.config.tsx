/**
 * Per-Page Self Configuration: WindowsLightPage (`windows-light-page`)
 *
 * - 100% JSON-serializable (no JSX, no React/DOM imports) so `src/App.Config.ts`,
 *   Cloudflare Workers (`functions/api/[[path]].ts`), and future Databases can
 *   store, merge, and hydrate this config safely without touching UI code.
 */

export interface WindowsLightTopBannerConfig {
  title: string;
  paragraph1: string;
  paragraph2: string;
  closeAriaLabel: string;
}

export interface WindowsLightMainDialogConfig {
  headerTitle: string;
  headline: string;
  subHeadline: string;
  bodyText: string;
  footerBrand: string;
  denyLabel: string;
  confirmLabel: string;
  denyFeedback: string;
  allowFeedback: string;
  closeAriaLabel: string;
}

export interface WindowsLightFloatingCardConfig {
  brandName: string;
  subtitle: string;
  actionLabel: string;
  closeAriaLabel: string;
}

export interface WindowsLightBottomBarConfig {
  noticeText: string;
  workspaceLabel: string;
  backLabel: string;
}

export interface WindowsLightEmptyStateConfig {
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
    title: 'DemoDesk — Lorem Ipsum Notice Banner',
    paragraph1:
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
    paragraph2:
      'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.',
    closeAriaLabel: 'Close top banner',
  },
  mainDialogPopup: {
    headerTitle: 'DemoDesk Preference Center',
    headline: 'Lorem Ipsum Review Completed',
    subHeadline: 'Demo Preferences Updated',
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
    brandName: 'DemoDesk',
    subtitle: 'Lorem Ipsum Help',
    actionLabel: 'Open Workspace',
    closeAriaLabel: 'Close floating notice',
  },
  bottomBarNotice: {
    noticeText:
      'Notice: Lorem ipsum dolor sit amet, consectetur adipiscing elit.',
    workspaceLabel: 'Workspace',
    backLabel: 'Back',
  },
  emptyState: {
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

  safe.topBannerPopup = mergeTextSection(
    safe.topBannerPopup,
    override.topBannerPopup
  );
  safe.mainDialogPopup = mergeTextSection(
    safe.mainDialogPopup,
    override.mainDialogPopup
  );
  safe.floatingCardNotice = mergeTextSection(
    safe.floatingCardNotice,
    override.floatingCardNotice
  );
  safe.bottomBarNotice = mergeTextSection(
    safe.bottomBarNotice,
    override.bottomBarNotice
  );
  safe.emptyState = mergeTextSection(safe.emptyState, override.emptyState);

  return safe;
}
