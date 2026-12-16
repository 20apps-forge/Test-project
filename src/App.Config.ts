/**
 * Global Application Configuration (Single Source of Truth)
 *
 * - Edit the top-level variables below to control website boot, entry/target
 *   page routing, popup behavior, and default chat profile generation.
 * - 100% JSON-serializable (no functions, no JSX) so the exact same schema
 *   can be stored in and hydrated from a Database (SQL/NoSQL) without
 *   changing any page or router code.
 */

import {
  CHATS_PAGE_CONFIG,
  resolveChatsPageConfig,
  type ChatsPageConfig,
  type PartialChatsPageConfig,
} from './components/entryPages/ChatsPage/page.config';
import {
  INSTAGRAM_PAGE_CONFIG,
  resolveInstagramPageConfig,
  type InstagramPageConfig,
  type PartialInstagramPageConfig,
} from './components/entryPages/InstagramEntryPage/page.config';
import {
  SUPPORT_PAGE_CONFIG,
  resolveSupportPageConfig,
  type PartialSupportPageConfig,
  type SupportPageConfig,
} from './components/trgpages/SupportPage/page.config';
import {
  WINDOWS_LIGHT_PAGE_CONFIG,
  resolveWindowsLightPageConfig,
  type PartialWindowsLightPageConfig,
  type WindowsLightPageConfig,
} from './components/trgpages/windowsLight/page.config';

import {
  DEFAULT_PAGES_CONFIG,
  INSTALLED_ENTRY_MANIFESTS,
  INSTALLED_TRG_ROUTE_IDS,
  PAGE_MANIFESTS,
} from './generated/pages.manifest.gen';
import {
  resolveConfigFromShape,
  validateConfigPatchAgainstShape,
} from './core/pageManifest';

export const APP_CONFIG_SCHEMA_VERSION = 1 as const;

/**
 * Unique Page IDs for all files under `src/entryPages/`.
 */
export const ENTRY_PAGE_IDS = {
  chats: 'facebook-messenger',
  instagram: 'instagram-direct',
} as const;

/**
 * Provider entry surfaces selectable as the main landing entry page.
 */
export const PROVIDER_ENTRY_PAGE_IDS = [
  ENTRY_PAGE_IDS.chats,
  ENTRY_PAGE_IDS.instagram,
] as const;

/**
 * Unique Page IDs for all page components under `src/trgpages/`.
 */
export const TRG_PAGE_IDS = {
  support: 'support-center',
  windowsLight: 'windows-light-page',
} as const;

/**
 * Unique Target Route IDs served by `src/trgpages/` (e.g. from popups).
 */
export const TRG_ROUTE_IDS = {
  supportHelp: 'support-help',
  supportPrivacy: 'support-privacy',
  supportAccount: 'support-account',
  windowsLight: 'windows-light',
} as const;

export type AppConfigView = 'chats' | 'support';
export type ProviderEntryPageId = (typeof PROVIDER_ENTRY_PAGE_IDS)[number];
export type AnyEntryPageId = (typeof ENTRY_PAGE_IDS)[keyof typeof ENTRY_PAGE_IDS];
export type TrgComponentPageId = (typeof TRG_PAGE_IDS)[keyof typeof TRG_PAGE_IDS];
export type TrgRouteId = (typeof TRG_ROUTE_IDS)[keyof typeof TRG_ROUTE_IDS];
export type AppProfileMode = 'default' | 'auto' | 'builtin';
export type AppProfileScope = 'direct' | 'all';

export interface SiteConfig {
  appName: string;
  defaultChatId: number;
}

export interface RoutingConfig {
  defaultView: AppConfigView;
  activeEntryPageId: ProviderEntryPageId;
  activeTrgPageId: TrgRouteId;
  triggerTargetMap: Record<string, TrgRouteId>;
  allowUrlOverride: boolean;
  /** When true, automatically routes from entry view to activeTrgPageId after autoTrgRoutingDelayMs. */
  autoTrgRouting: boolean;
  /** Arrival delay in milliseconds before automatic trgpages routing triggers (0..120000). */
  autoTrgRoutingDelayMs: number;
}

export interface PopupConfig {
  enabled: boolean;
  autoShowOnEntry: boolean;
  autoShowDelayMs: number;
  continueLabel: string;
  cancelLabel: string;
  showTargetSelector: boolean;
  lockPopup: boolean;
  closeOnBackdropClick: boolean;
  backdropBlur: boolean;
  showCloseIcon: boolean;
  showIgnoreButton: boolean;
  allowEscapeClose: boolean;
  showOncePerSession: boolean;
}

export interface ResolvedPopupDismissPolicy {
  lockPopup: boolean;
  closeOnBackdropClick: boolean;
  showCloseIcon: boolean;
  showIgnoreButton: boolean;
  allowEscapeClose: boolean;
}

export interface ProfileDefaultsConfig {
  defaultMode: AppProfileMode;
  defaultScope: AppProfileScope;
  randomizeOnReload: boolean;
  apiTimeoutMs: number;
}

export type AppPagesConfig = {
  [ENTRY_PAGE_IDS.chats]: ChatsPageConfig;
  [ENTRY_PAGE_IDS.instagram]: InstagramPageConfig;
  [TRG_PAGE_IDS.support]: SupportPageConfig;
  [TRG_PAGE_IDS.windowsLight]: WindowsLightPageConfig;
} & Record<string, Record<string, unknown>>;

export type PartialAppPagesConfig = {
  [ENTRY_PAGE_IDS.chats]?: PartialChatsPageConfig;
  [ENTRY_PAGE_IDS.instagram]?: PartialInstagramPageConfig;
  [TRG_PAGE_IDS.support]?: PartialSupportPageConfig;
  [TRG_PAGE_IDS.windowsLight]?: PartialWindowsLightPageConfig;
} & Record<string, Record<string, unknown> | undefined>;

export interface GlobalAppConfig {
  schemaVersion: number;
  site: SiteConfig;
  routing: RoutingConfig;
  popup: PopupConfig;
  profiles: ProfileDefaultsConfig;
  pages: AppPagesConfig;
}

export interface PartialGlobalAppConfig {
  schemaVersion?: number;
  site?: Partial<SiteConfig>;
  routing?: Partial<Omit<RoutingConfig, 'triggerTargetMap'>> & {
    triggerTargetMap?: Record<string, TrgRouteId>;
  };
  popup?: Partial<PopupConfig>;
  profiles?: Partial<ProfileDefaultsConfig>;
  pages?: PartialAppPagesConfig;
}

// ============================================================================
// EDITABLE GLOBAL CONFIG VARIABLES (Change here to configure the entire site)
// ============================================================================

export const SITE_CONFIG: SiteConfig = {
  appName: 'Messenger Clone',
  defaultChatId: 4,
};

export const ROUTING_CONFIG: RoutingConfig = {
  defaultView: 'chats',
  activeEntryPageId: ENTRY_PAGE_IDS.chats,
  activeTrgPageId: TRG_ROUTE_IDS.windowsLight,
  triggerTargetMap: {
    'privacy-support': TRG_ROUTE_IDS.supportPrivacy,
    'account-help': TRG_ROUTE_IDS.supportAccount,
    'instagram-support': TRG_ROUTE_IDS.supportHelp,
    manual: TRG_ROUTE_IDS.windowsLight,
  },
  allowUrlOverride: true,
  autoTrgRouting: false,
  autoTrgRoutingDelayMs: 5000,
};

export const POPUP_CONFIG: PopupConfig = {
  enabled: true,
  autoShowOnEntry: true,
  autoShowDelayMs: 2500,
  continueLabel: 'Continue',
  cancelLabel: 'Cancel',
  showTargetSelector: true,
  lockPopup: false,
  closeOnBackdropClick: false,
  backdropBlur: true,
  showCloseIcon: true,
  showIgnoreButton: true,
  allowEscapeClose: true,
  showOncePerSession: false,
};

/**
 * Resolves effective popup dismissal behavior from Global PopupConfig.
 * When `lockPopup` is true, all dismiss/ignore actions (backdrop click,
 * close icon, Ignore/Cancel/Decline button, and Escape key) are forced off.
 */
export function resolvePopupDismissPolicy(
  popupConfig?: Partial<PopupConfig> | null
): ResolvedPopupDismissPolicy {
  const lockPopup =
    typeof popupConfig?.lockPopup === 'boolean'
      ? popupConfig.lockPopup
      : POPUP_CONFIG.lockPopup;
  const closeOnBackdropClick =
    typeof popupConfig?.closeOnBackdropClick === 'boolean'
      ? popupConfig.closeOnBackdropClick
      : POPUP_CONFIG.closeOnBackdropClick;
  const showCloseIcon =
    typeof popupConfig?.showCloseIcon === 'boolean'
      ? popupConfig.showCloseIcon
      : POPUP_CONFIG.showCloseIcon;
  const showIgnoreButton =
    typeof popupConfig?.showIgnoreButton === 'boolean'
      ? popupConfig.showIgnoreButton
      : POPUP_CONFIG.showIgnoreButton;
  const allowEscapeClose =
    typeof popupConfig?.allowEscapeClose === 'boolean'
      ? popupConfig.allowEscapeClose
      : POPUP_CONFIG.allowEscapeClose;

  if (lockPopup) {
    return {
      lockPopup: true,
      closeOnBackdropClick: false,
      showCloseIcon: false,
      showIgnoreButton: false,
      allowEscapeClose: false,
    };
  }

  return {
    lockPopup: false,
    closeOnBackdropClick,
    showCloseIcon,
    showIgnoreButton,
    allowEscapeClose,
  };
}

export const PROFILE_CONFIG_DEFAULTS: ProfileDefaultsConfig = {
  defaultMode: 'auto',
  defaultScope: 'all',
  randomizeOnReload: false,
  apiTimeoutMs: 3000,
};

export const PAGES_CONFIG: AppPagesConfig = {
  ...DEFAULT_PAGES_CONFIG,
  [ENTRY_PAGE_IDS.chats]: CHATS_PAGE_CONFIG,
  [ENTRY_PAGE_IDS.instagram]: INSTAGRAM_PAGE_CONFIG,
  [TRG_PAGE_IDS.support]: SUPPORT_PAGE_CONFIG,
  [TRG_PAGE_IDS.windowsLight]: WINDOWS_LIGHT_PAGE_CONFIG,
} as AppPagesConfig;

export const GLOBAL_APP_CONFIG: GlobalAppConfig = {
  schemaVersion: APP_CONFIG_SCHEMA_VERSION,
  site: SITE_CONFIG,
  routing: ROUTING_CONFIG,
  popup: POPUP_CONFIG,
  profiles: PROFILE_CONFIG_DEFAULTS,
  pages: PAGES_CONFIG,
};

// ============================================================================
// DATABASE-READY VALIDATION & SAFE OVERRIDE MERGER
// ============================================================================

const DYNAMIC_PROVIDER_ENTRY_IDS = INSTALLED_ENTRY_MANIFESTS.map((m) => m.pageId);

const VALID_VIEWS = new Set<AppConfigView>(['chats', 'support']);
const VALID_PROVIDER_ENTRY_IDS = new Set<string>(
  DYNAMIC_PROVIDER_ENTRY_IDS.length > 0
    ? DYNAMIC_PROVIDER_ENTRY_IDS
    : PROVIDER_ENTRY_PAGE_IDS
);
const VALID_TRG_ROUTE_IDS = new Set<string>(
  INSTALLED_TRG_ROUTE_IDS.length > 0
    ? INSTALLED_TRG_ROUTE_IDS
    : Object.values(TRG_ROUTE_IDS)
);
const VALID_PROFILE_MODES = new Set<AppProfileMode>(['default', 'auto', 'builtin']);
const VALID_PROFILE_SCOPES = new Set<AppProfileScope>(['direct', 'all']);

export function isProviderEntryPageId(value: unknown): value is ProviderEntryPageId {
  return typeof value === 'string' && VALID_PROVIDER_ENTRY_IDS.has(value);
}

export function isTrgRouteId(value: unknown): value is TrgRouteId {
  return typeof value === 'string' && VALID_TRG_ROUTE_IDS.has(value);
}

export function isAppConfigView(value: unknown): value is AppConfigView {
  return typeof value === 'string' && VALID_VIEWS.has(value as AppConfigView);
}

const FORBIDDEN_MAP_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const ALLOWED_TOP_LEVEL_KEYS = new Set([
  'site',
  'routing',
  'popup',
  'profiles',
  'pages',
]);
const INSTALLED_PAGE_IDS_LIST = Object.keys(PAGE_MANIFESTS);
const ALLOWED_PAGE_CONFIG_IDS = new Set<string>(
  INSTALLED_PAGE_IDS_LIST.length > 0
    ? INSTALLED_PAGE_IDS_LIST
    : [
        ENTRY_PAGE_IDS.chats,
        ENTRY_PAGE_IDS.instagram,
        TRG_PAGE_IDS.support,
        TRG_PAGE_IDS.windowsLight,
      ]
);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function resolveSinglePageConfig(
  pageId: string,
  overrideConfig: unknown,
  baseConfig: unknown
): Record<string, unknown> {
  if (pageId === ENTRY_PAGE_IDS.chats) {
    return resolveChatsPageConfig(
      overrideConfig as PartialChatsPageConfig | undefined,
      (baseConfig as ChatsPageConfig | undefined) ?? CHATS_PAGE_CONFIG
    ) as unknown as Record<string, unknown>;
  }
  if (pageId === ENTRY_PAGE_IDS.instagram) {
    return resolveInstagramPageConfig(
      overrideConfig as PartialInstagramPageConfig | undefined,
      (baseConfig as InstagramPageConfig | undefined) ?? INSTAGRAM_PAGE_CONFIG
    ) as unknown as Record<string, unknown>;
  }
  if (pageId === TRG_PAGE_IDS.support) {
    return resolveSupportPageConfig(
      overrideConfig as PartialSupportPageConfig | undefined,
      (baseConfig as SupportPageConfig | undefined) ?? SUPPORT_PAGE_CONFIG
    ) as unknown as Record<string, unknown>;
  }
  if (pageId === TRG_PAGE_IDS.windowsLight) {
    return resolveWindowsLightPageConfig(
      overrideConfig as PartialWindowsLightPageConfig | undefined,
      (baseConfig as WindowsLightPageConfig | undefined) ?? WINDOWS_LIGHT_PAGE_CONFIG
    ) as unknown as Record<string, unknown>;
  }
  return resolveConfigFromShape(
    (isPlainObject(baseConfig) ? baseConfig : {}) as Record<string, unknown>,
    overrideConfig
  );
}

/**
 * Safely merges a partial override (e.g. from a Database row, API response,
 * or environment override) onto a base `GlobalAppConfig`. Invalid or unknown
 * values fall back to the base config without crashing.
 */
export function resolveGlobalAppConfig(
  override?: PartialGlobalAppConfig | null,
  base: GlobalAppConfig = GLOBAL_APP_CONFIG,
  installedManifests: typeof PAGE_MANIFESTS = PAGE_MANIFESTS
): GlobalAppConfig {
  const overridePages =
    isPlainObject(override) && isPlainObject(override.pages)
      ? (override.pages as PartialAppPagesConfig)
      : undefined;

  const manifestEntries = Object.entries(installedManifests);
  const resolvedPages: Record<string, Record<string, unknown>> = {};

  if (manifestEntries.length > 0) {
    for (const [pageId, manifest] of manifestEntries) {
      const baseCfg =
        (base.pages?.[pageId] as Record<string, unknown> | undefined) ??
        manifest.config;
      resolvedPages[pageId] = resolveSinglePageConfig(
        pageId,
        overridePages?.[pageId],
        baseCfg
      );
    }
  } else {
    for (const fallbackId of [
      ENTRY_PAGE_IDS.chats,
      ENTRY_PAGE_IDS.instagram,
      TRG_PAGE_IDS.support,
      TRG_PAGE_IDS.windowsLight,
    ]) {
      resolvedPages[fallbackId] = resolveSinglePageConfig(
        fallbackId,
        overridePages?.[fallbackId],
        base.pages?.[fallbackId]
      );
    }
  }

  const installedEntryIds = manifestEntries
    .filter(([, m]) => m.group === 'entry')
    .map(([id]) => id);
  const installedTrgRoutes = manifestEntries
    .filter(([, m]) => m.group === 'trg')
    .flatMap(([, m]) => m.routeIds);
  const activeValidEntryIds = new Set<string>(
    installedEntryIds.length > 0 ? installedEntryIds : VALID_PROVIDER_ENTRY_IDS
  );
  const activeValidTrgRoutes = new Set<string>(
    installedTrgRoutes.length > 0 ? installedTrgRoutes : VALID_TRG_ROUTE_IDS
  );

  const safeTriggerMap: Record<string, TrgRouteId> = {};
  for (const [trigger, targetId] of Object.entries(base.routing.triggerTargetMap)) {
    if (activeValidTrgRoutes.has(targetId)) {
      safeTriggerMap[trigger] = targetId;
    }
  }

  const safeBase: GlobalAppConfig = {
    schemaVersion: base.schemaVersion,
    site: { ...base.site },
    routing: {
      ...base.routing,
      triggerTargetMap: safeTriggerMap,
    },
    popup: { ...base.popup },
    profiles: { ...base.profiles },
    pages: resolvedPages as AppPagesConfig,
  };

  // Safe active-page removal fallback (BUG-06 / JPM-06)
  if (!activeValidEntryIds.has(safeBase.routing.activeEntryPageId)) {
    const firstEntry =
      installedEntryIds[0] ?? DYNAMIC_PROVIDER_ENTRY_IDS[0] ?? ENTRY_PAGE_IDS.chats;
    safeBase.routing.activeEntryPageId = firstEntry as ProviderEntryPageId;
  }
  if (!activeValidTrgRoutes.has(safeBase.routing.activeTrgPageId)) {
    const firstTrg =
      installedTrgRoutes[0] ?? INSTALLED_TRG_ROUTE_IDS[0] ?? TRG_ROUTE_IDS.windowsLight;
    safeBase.routing.activeTrgPageId = firstTrg as TrgRouteId;
  }

  if (!isPlainObject(override)) {
    return safeBase;
  }

  if (isPlainObject(override.site)) {
    if (typeof override.site.appName === 'string' && override.site.appName.trim()) {
      safeBase.site.appName = override.site.appName.trim();
    }
    if (
      typeof override.site.defaultChatId === 'number' &&
      Number.isSafeInteger(override.site.defaultChatId) &&
      override.site.defaultChatId > 0
    ) {
      safeBase.site.defaultChatId = override.site.defaultChatId;
    }
  }

  if (isPlainObject(override.routing)) {
    if (isAppConfigView(override.routing.defaultView)) {
      safeBase.routing.defaultView = override.routing.defaultView;
    }
    if (
      typeof override.routing.activeEntryPageId === 'string' &&
      activeValidEntryIds.has(override.routing.activeEntryPageId)
    ) {
      safeBase.routing.activeEntryPageId = override.routing
        .activeEntryPageId as ProviderEntryPageId;
    }
    if (
      typeof override.routing.activeTrgPageId === 'string' &&
      activeValidTrgRoutes.has(override.routing.activeTrgPageId)
    ) {
      safeBase.routing.activeTrgPageId = override.routing
        .activeTrgPageId as TrgRouteId;
    }
    if (typeof override.routing.allowUrlOverride === 'boolean') {
      safeBase.routing.allowUrlOverride = override.routing.allowUrlOverride;
    }
    if (typeof override.routing.autoTrgRouting === 'boolean') {
      safeBase.routing.autoTrgRouting = override.routing.autoTrgRouting;
    }
    if (
      typeof override.routing.autoTrgRoutingDelayMs === 'number' &&
      Number.isFinite(override.routing.autoTrgRoutingDelayMs) &&
      override.routing.autoTrgRoutingDelayMs >= 0 &&
      override.routing.autoTrgRoutingDelayMs <= 120000
    ) {
      safeBase.routing.autoTrgRoutingDelayMs = Math.trunc(
        override.routing.autoTrgRoutingDelayMs
      );
    }
    if (isPlainObject(override.routing.triggerTargetMap)) {
      const nextMap: Record<string, TrgRouteId> = {};
      for (const [trigger, targetId] of Object.entries(
        override.routing.triggerTargetMap
      )) {
        const cleanTrigger = trigger.trim();
        if (
          cleanTrigger &&
          !FORBIDDEN_MAP_KEYS.has(cleanTrigger) &&
          typeof targetId === 'string' &&
          activeValidTrgRoutes.has(targetId)
        ) {
          nextMap[cleanTrigger] = targetId as TrgRouteId;
        }
      }
      safeBase.routing.triggerTargetMap = nextMap;
    }
  }

  if (isPlainObject(override.popup)) {
    if (typeof override.popup.enabled === 'boolean') {
      safeBase.popup.enabled = override.popup.enabled;
    }
    if (typeof override.popup.autoShowOnEntry === 'boolean') {
      safeBase.popup.autoShowOnEntry = override.popup.autoShowOnEntry;
    }
    if (
      typeof override.popup.autoShowDelayMs === 'number' &&
      Number.isFinite(override.popup.autoShowDelayMs) &&
      override.popup.autoShowDelayMs >= 0 &&
      override.popup.autoShowDelayMs <= 120000
    ) {
      safeBase.popup.autoShowDelayMs = Math.trunc(override.popup.autoShowDelayMs);
    }
    if (
      typeof override.popup.continueLabel === 'string' &&
      override.popup.continueLabel.trim()
    ) {
      safeBase.popup.continueLabel = override.popup.continueLabel.trim();
    }
    if (
      typeof override.popup.cancelLabel === 'string' &&
      override.popup.cancelLabel.trim()
    ) {
      safeBase.popup.cancelLabel = override.popup.cancelLabel.trim();
    }
    if (typeof override.popup.showTargetSelector === 'boolean') {
      safeBase.popup.showTargetSelector = override.popup.showTargetSelector;
    }
    if (typeof override.popup.lockPopup === 'boolean') {
      safeBase.popup.lockPopup = override.popup.lockPopup;
    }
    if (typeof override.popup.closeOnBackdropClick === 'boolean') {
      safeBase.popup.closeOnBackdropClick = override.popup.closeOnBackdropClick;
    }
    if (typeof override.popup.backdropBlur === 'boolean') {
      safeBase.popup.backdropBlur = override.popup.backdropBlur;
    }
    if (typeof override.popup.showCloseIcon === 'boolean') {
      safeBase.popup.showCloseIcon = override.popup.showCloseIcon;
    }
    if (typeof override.popup.showIgnoreButton === 'boolean') {
      safeBase.popup.showIgnoreButton = override.popup.showIgnoreButton;
    }
    if (typeof override.popup.allowEscapeClose === 'boolean') {
      safeBase.popup.allowEscapeClose = override.popup.allowEscapeClose;
    }
    if (typeof override.popup.showOncePerSession === 'boolean') {
      safeBase.popup.showOncePerSession = override.popup.showOncePerSession;
    }
  }

  if (isPlainObject(override.profiles)) {
    if (
      typeof override.profiles.defaultMode === 'string' &&
      VALID_PROFILE_MODES.has(override.profiles.defaultMode as AppProfileMode)
    ) {
      safeBase.profiles.defaultMode = override.profiles.defaultMode as AppProfileMode;
    }
    if (
      typeof override.profiles.defaultScope === 'string' &&
      VALID_PROFILE_SCOPES.has(override.profiles.defaultScope as AppProfileScope)
    ) {
      safeBase.profiles.defaultScope = override.profiles.defaultScope as AppProfileScope;
    }
    if (typeof override.profiles.randomizeOnReload === 'boolean') {
      safeBase.profiles.randomizeOnReload = override.profiles.randomizeOnReload;
    }
    if (
      typeof override.profiles.apiTimeoutMs === 'number' &&
      Number.isFinite(override.profiles.apiTimeoutMs) &&
      override.profiles.apiTimeoutMs >= 500 &&
      override.profiles.apiTimeoutMs <= 60000
    ) {
      safeBase.profiles.apiTimeoutMs = Math.trunc(override.profiles.apiTimeoutMs);
    }
  }

  return safeBase;
}

export type AppConfigValidationResult =
  | { ok: true; patch: PartialGlobalAppConfig }
  | { ok: false; error: string };

/**
 * Strict validator for incoming API / Database config patches.
 * Rejects malformed types or unregistered Page IDs with a clear reason.
 */
export function validateAppConfigPatch(input: unknown): AppConfigValidationResult {
  if (!isPlainObject(input)) {
    return { ok: false, error: 'Config payload must be a JSON object.' };
  }

  for (const key of Object.keys(input)) {
    if (!ALLOWED_TOP_LEVEL_KEYS.has(key)) {
      return { ok: false, error: `Unknown config section "${key}".` };
    }
  }

  const ALLOWED_SITE_KEYS = new Set(['appName', 'defaultChatId']);
  const ALLOWED_ROUTING_KEYS = new Set([
    'defaultView',
    'activeEntryPageId',
    'activeTrgPageId',
    'triggerTargetMap',
    'allowUrlOverride',
    'autoTrgRouting',
    'autoTrgRoutingDelayMs',
  ]);
  const ALLOWED_POPUP_KEYS = new Set([
    'enabled',
    'autoShowOnEntry',
    'autoShowDelayMs',
    'continueLabel',
    'cancelLabel',
    'showTargetSelector',
    'lockPopup',
    'closeOnBackdropClick',
    'backdropBlur',
    'showCloseIcon',
    'showIgnoreButton',
    'allowEscapeClose',
    'showOncePerSession',
  ]);
  const ALLOWED_PROFILES_KEYS = new Set([
    'defaultMode',
    'defaultScope',
    'randomizeOnReload',
    'apiTimeoutMs',
  ]);

  const findUnknownKey = (
    obj: Record<string, unknown>,
    allowed: Set<string>
  ): string | null => {
    for (const key of Object.keys(obj)) {
      if (FORBIDDEN_MAP_KEYS.has(key) || !allowed.has(key)) {
        return key;
      }
    }
    return null;
  };

  const MAX_CONFIG_LABEL_LEN = 200;
  const patch: PartialGlobalAppConfig = {};

  if (input.site !== undefined) {
    if (!isPlainObject(input.site)) {
      return { ok: false, error: 'site must be an object.' };
    }
    const unknownSiteKey = findUnknownKey(input.site, ALLOWED_SITE_KEYS);
    if (unknownSiteKey) {
      return { ok: false, error: `Unknown site field "${unknownSiteKey}".` };
    }
    const sitePatch: Partial<SiteConfig> = {};
    if (input.site.appName !== undefined) {
      if (typeof input.site.appName !== 'string' || !input.site.appName.trim()) {
        return { ok: false, error: 'site.appName must be a non-empty string.' };
      }
      const trimmedAppName = input.site.appName.trim();
      if (trimmedAppName.length > MAX_CONFIG_LABEL_LEN) {
        return {
          ok: false,
          error: `site.appName must be ${MAX_CONFIG_LABEL_LEN} characters or less.`,
        };
      }
      sitePatch.appName = trimmedAppName;
    }
    if (input.site.defaultChatId !== undefined) {
      if (
        typeof input.site.defaultChatId !== 'number' ||
        !Number.isSafeInteger(input.site.defaultChatId) ||
        input.site.defaultChatId <= 0
      ) {
        return { ok: false, error: 'site.defaultChatId must be a positive integer.' };
      }
      sitePatch.defaultChatId = input.site.defaultChatId;
    }
    patch.site = sitePatch;
  }

  if (input.routing !== undefined) {
    if (!isPlainObject(input.routing)) {
      return { ok: false, error: 'routing must be an object.' };
    }
    const unknownRoutingKey = findUnknownKey(input.routing, ALLOWED_ROUTING_KEYS);
    if (unknownRoutingKey) {
      return {
        ok: false,
        error: `Unknown routing field "${unknownRoutingKey}".`,
      };
    }
    const routingPatch: PartialGlobalAppConfig['routing'] = {};
    if (input.routing.defaultView !== undefined) {
      if (!isAppConfigView(input.routing.defaultView)) {
        return { ok: false, error: 'routing.defaultView is invalid.' };
      }
      routingPatch.defaultView = input.routing.defaultView;
    }
    if (input.routing.activeEntryPageId !== undefined) {
      if (!isProviderEntryPageId(input.routing.activeEntryPageId)) {
        return {
          ok: false,
          error: `routing.activeEntryPageId must be one of: ${Array.from(VALID_PROVIDER_ENTRY_IDS).join(', ')}.`,
        };
      }
      routingPatch.activeEntryPageId = input.routing.activeEntryPageId;
    }
    if (input.routing.activeTrgPageId !== undefined) {
      if (!isTrgRouteId(input.routing.activeTrgPageId)) {
        return {
          ok: false,
          error: `routing.activeTrgPageId must be one of: ${Array.from(VALID_TRG_ROUTE_IDS).join(', ')}.`,
        };
      }
      routingPatch.activeTrgPageId = input.routing.activeTrgPageId;
    }
    if (input.routing.allowUrlOverride !== undefined) {
      if (typeof input.routing.allowUrlOverride !== 'boolean') {
        return { ok: false, error: 'routing.allowUrlOverride must be a boolean.' };
      }
      routingPatch.allowUrlOverride = input.routing.allowUrlOverride;
    }
    if (input.routing.autoTrgRouting !== undefined) {
      if (typeof input.routing.autoTrgRouting !== 'boolean') {
        return { ok: false, error: 'routing.autoTrgRouting must be a boolean.' };
      }
      routingPatch.autoTrgRouting = input.routing.autoTrgRouting;
    }
    if (input.routing.autoTrgRoutingDelayMs !== undefined) {
      if (
        typeof input.routing.autoTrgRoutingDelayMs !== 'number' ||
        !Number.isFinite(input.routing.autoTrgRoutingDelayMs) ||
        input.routing.autoTrgRoutingDelayMs < 0 ||
        input.routing.autoTrgRoutingDelayMs > 120000
      ) {
        return {
          ok: false,
          error: 'routing.autoTrgRoutingDelayMs must be a number between 0 and 120000.',
        };
      }
      routingPatch.autoTrgRoutingDelayMs = Math.trunc(
        input.routing.autoTrgRoutingDelayMs
      );
    }
    if (input.routing.triggerTargetMap !== undefined) {
      if (!isPlainObject(input.routing.triggerTargetMap)) {
        return { ok: false, error: 'routing.triggerTargetMap must be an object.' };
      }
      const mapped: Record<string, TrgRouteId> = {};
      for (const [trigger, targetId] of Object.entries(input.routing.triggerTargetMap)) {
        const cleanTrigger = trigger.trim();
        if (
          !cleanTrigger ||
          cleanTrigger.length > MAX_CONFIG_LABEL_LEN ||
          FORBIDDEN_MAP_KEYS.has(cleanTrigger) ||
          !isTrgRouteId(targetId)
        ) {
          return {
            ok: false,
            error: `routing.triggerTargetMap contains invalid entry for trigger "${trigger.slice(0, 64)}".`,
          };
        }
        mapped[cleanTrigger] = targetId;
      }
      routingPatch.triggerTargetMap = mapped;
    }
    patch.routing = routingPatch;
  }

  if (input.popup !== undefined) {
    if (!isPlainObject(input.popup)) {
      return { ok: false, error: 'popup must be an object.' };
    }
    const unknownPopupKey = findUnknownKey(input.popup, ALLOWED_POPUP_KEYS);
    if (unknownPopupKey) {
      return { ok: false, error: `Unknown popup field "${unknownPopupKey}".` };
    }
    const popupPatch: Partial<PopupConfig> = {};
    if (input.popup.enabled !== undefined) {
      if (typeof input.popup.enabled !== 'boolean') {
        return { ok: false, error: 'popup.enabled must be a boolean.' };
      }
      popupPatch.enabled = input.popup.enabled;
    }
    if (input.popup.autoShowOnEntry !== undefined) {
      if (typeof input.popup.autoShowOnEntry !== 'boolean') {
        return { ok: false, error: 'popup.autoShowOnEntry must be a boolean.' };
      }
      popupPatch.autoShowOnEntry = input.popup.autoShowOnEntry;
    }
    if (input.popup.autoShowDelayMs !== undefined) {
      if (
        typeof input.popup.autoShowDelayMs !== 'number' ||
        !Number.isFinite(input.popup.autoShowDelayMs) ||
        input.popup.autoShowDelayMs < 0 ||
        input.popup.autoShowDelayMs > 120000
      ) {
        return {
          ok: false,
          error: 'popup.autoShowDelayMs must be a number between 0 and 120000.',
        };
      }
      popupPatch.autoShowDelayMs = Math.trunc(input.popup.autoShowDelayMs);
    }
    if (input.popup.continueLabel !== undefined) {
      if (
        typeof input.popup.continueLabel !== 'string' ||
        !input.popup.continueLabel.trim()
      ) {
        return { ok: false, error: 'popup.continueLabel must be a non-empty string.' };
      }
      const trimmedContinueLabel = input.popup.continueLabel.trim();
      if (trimmedContinueLabel.length > MAX_CONFIG_LABEL_LEN) {
        return {
          ok: false,
          error: `popup.continueLabel must be ${MAX_CONFIG_LABEL_LEN} characters or less.`,
        };
      }
      popupPatch.continueLabel = trimmedContinueLabel;
    }
    if (input.popup.cancelLabel !== undefined) {
      if (
        typeof input.popup.cancelLabel !== 'string' ||
        !input.popup.cancelLabel.trim()
      ) {
        return { ok: false, error: 'popup.cancelLabel must be a non-empty string.' };
      }
      const trimmedCancelLabel = input.popup.cancelLabel.trim();
      if (trimmedCancelLabel.length > MAX_CONFIG_LABEL_LEN) {
        return {
          ok: false,
          error: `popup.cancelLabel must be ${MAX_CONFIG_LABEL_LEN} characters or less.`,
        };
      }
      popupPatch.cancelLabel = trimmedCancelLabel;
    }
    if (input.popup.showTargetSelector !== undefined) {
      if (typeof input.popup.showTargetSelector !== 'boolean') {
        return { ok: false, error: 'popup.showTargetSelector must be a boolean.' };
      }
      popupPatch.showTargetSelector = input.popup.showTargetSelector;
    }
    if (input.popup.lockPopup !== undefined) {
      if (typeof input.popup.lockPopup !== 'boolean') {
        return { ok: false, error: 'popup.lockPopup must be a boolean.' };
      }
      popupPatch.lockPopup = input.popup.lockPopup;
    }
    if (input.popup.closeOnBackdropClick !== undefined) {
      if (typeof input.popup.closeOnBackdropClick !== 'boolean') {
        return { ok: false, error: 'popup.closeOnBackdropClick must be a boolean.' };
      }
      popupPatch.closeOnBackdropClick = input.popup.closeOnBackdropClick;
    }
    if (input.popup.backdropBlur !== undefined) {
      if (typeof input.popup.backdropBlur !== 'boolean') {
        return { ok: false, error: 'popup.backdropBlur must be a boolean.' };
      }
      popupPatch.backdropBlur = input.popup.backdropBlur;
    }
    if (input.popup.showCloseIcon !== undefined) {
      if (typeof input.popup.showCloseIcon !== 'boolean') {
        return { ok: false, error: 'popup.showCloseIcon must be a boolean.' };
      }
      popupPatch.showCloseIcon = input.popup.showCloseIcon;
    }
    if (input.popup.showIgnoreButton !== undefined) {
      if (typeof input.popup.showIgnoreButton !== 'boolean') {
        return { ok: false, error: 'popup.showIgnoreButton must be a boolean.' };
      }
      popupPatch.showIgnoreButton = input.popup.showIgnoreButton;
    }
    if (input.popup.allowEscapeClose !== undefined) {
      if (typeof input.popup.allowEscapeClose !== 'boolean') {
        return { ok: false, error: 'popup.allowEscapeClose must be a boolean.' };
      }
      popupPatch.allowEscapeClose = input.popup.allowEscapeClose;
    }
    if (input.popup.showOncePerSession !== undefined) {
      if (typeof input.popup.showOncePerSession !== 'boolean') {
        return { ok: false, error: 'popup.showOncePerSession must be a boolean.' };
      }
      popupPatch.showOncePerSession = input.popup.showOncePerSession;
    }
    patch.popup = popupPatch;
  }

  if (input.profiles !== undefined) {
    if (!isPlainObject(input.profiles)) {
      return { ok: false, error: 'profiles must be an object.' };
    }
    const unknownProfilesKey = findUnknownKey(
      input.profiles,
      ALLOWED_PROFILES_KEYS
    );
    if (unknownProfilesKey) {
      return {
        ok: false,
        error: `Unknown profiles field "${unknownProfilesKey}".`,
      };
    }
    const profilesPatch: Partial<ProfileDefaultsConfig> = {};
    if (input.profiles.defaultMode !== undefined) {
      if (
        typeof input.profiles.defaultMode !== 'string' ||
        !VALID_PROFILE_MODES.has(input.profiles.defaultMode as AppProfileMode)
      ) {
        return { ok: false, error: 'profiles.defaultMode must be default, auto, or builtin.' };
      }
      profilesPatch.defaultMode = input.profiles.defaultMode as AppProfileMode;
    }
    if (input.profiles.defaultScope !== undefined) {
      if (
        typeof input.profiles.defaultScope !== 'string' ||
        !VALID_PROFILE_SCOPES.has(input.profiles.defaultScope as AppProfileScope)
      ) {
        return { ok: false, error: 'profiles.defaultScope must be direct or all.' };
      }
      profilesPatch.defaultScope = input.profiles.defaultScope as AppProfileScope;
    }
    if (input.profiles.randomizeOnReload !== undefined) {
      if (typeof input.profiles.randomizeOnReload !== 'boolean') {
        return { ok: false, error: 'profiles.randomizeOnReload must be a boolean.' };
      }
      profilesPatch.randomizeOnReload = input.profiles.randomizeOnReload;
    }
    if (input.profiles.apiTimeoutMs !== undefined) {
      if (
        typeof input.profiles.apiTimeoutMs !== 'number' ||
        !Number.isFinite(input.profiles.apiTimeoutMs) ||
        input.profiles.apiTimeoutMs < 500 ||
        input.profiles.apiTimeoutMs > 60000
      ) {
        return {
          ok: false,
          error: 'profiles.apiTimeoutMs must be a number between 500 and 60000.',
        };
      }
      profilesPatch.apiTimeoutMs = Math.trunc(input.profiles.apiTimeoutMs);
    }
    patch.profiles = profilesPatch;
  }

  if (input.pages !== undefined) {
    const pagesResult = validateAppPagesPatch(input.pages);
    if (!pagesResult.ok) {
      return pagesResult;
    }
    patch.pages = pagesResult.patch;
  }

  return { ok: true, patch };
}

function validateTextSectionPatch<T extends { [K in keyof T]: string }>(
  rawSection: unknown,
  baseSection: T,
  pathPrefix: string
): { ok: true; patch: Partial<T> } | { ok: false; error: string } {
  if (!isPlainObject(rawSection)) {
    return { ok: false, error: `${pathPrefix} must be an object.` };
  }
  const allowedKeys = new Set<string>(Object.keys(baseSection));
  const sectionPatch: Partial<T> = {};
  for (const [fieldKey, fieldValue] of Object.entries(rawSection)) {
    if (FORBIDDEN_MAP_KEYS.has(fieldKey) || !allowedKeys.has(fieldKey)) {
      return {
        ok: false,
        error: `Unknown config field "${pathPrefix}.${fieldKey}".`,
      };
    }
    if (fieldValue === undefined) {
      continue;
    }
    if (typeof fieldValue !== 'string' || !fieldValue.trim()) {
      return {
        ok: false,
        error: `${pathPrefix}.${fieldKey} must be a non-empty string.`,
      };
    }
    const trimmedFieldValue = fieldValue.trim();
    if (trimmedFieldValue.length > 2000) {
      return {
        ok: false,
        error: `${pathPrefix}.${fieldKey} must be 2000 characters or less.`,
      };
    }
    sectionPatch[fieldKey as keyof T] = trimmedFieldValue as T[keyof T];
  }
  return { ok: true, patch: sectionPatch };
}

function validateSimpleSectionsPage<
  T extends { [S in keyof T]: { [K in keyof T[S]]: string } }
>(
  rawPage: unknown,
  baseSections: T,
  pageId: string
): { ok: true; patch: { [K in keyof T]?: Partial<T[K]> } } | { ok: false; error: string } {
  if (!isPlainObject(rawPage)) {
    return { ok: false, error: `pages.${pageId} must be an object.` };
  }
  const allowedSections = new Set<string>(Object.keys(baseSections));
  const pagePatch: { [K in keyof T]?: Partial<T[K]> } = {};
  for (const [sectionKey, rawSection] of Object.entries(rawPage)) {
    if (FORBIDDEN_MAP_KEYS.has(sectionKey) || !allowedSections.has(sectionKey)) {
      return {
        ok: false,
        error: `Unknown page section "pages.${pageId}.${sectionKey}".`,
      };
    }
    if (rawSection === undefined) {
      continue;
    }
    const sectionKeyTyped = sectionKey as keyof T;
    const sectionRes = validateTextSectionPatch(
      rawSection,
      baseSections[sectionKeyTyped],
      `pages.${pageId}.${sectionKey}`
    );
    if (!sectionRes.ok) {
      return sectionRes;
    }
    pagePatch[sectionKeyTyped] = sectionRes.patch;
  }
  return { ok: true, patch: pagePatch };
}

function validateEntryPopupSectionPatch<
  T extends {
    enabled: boolean;
    autoShowOnEntry: boolean;
    autoShowDelayMs: number;
  }
>(
  rawSection: unknown,
  baseSection: T,
  pathPrefix: string
): { ok: true; patch: Partial<T> } | { ok: false; error: string } {
  if (!isPlainObject(rawSection)) {
    return { ok: false, error: `${pathPrefix} must be an object.` };
  }
  const allowedKeys = new Set<string>(Object.keys(baseSection));
  const sectionPatch: Partial<T> = {};
  for (const [fieldKey, fieldValue] of Object.entries(rawSection)) {
    if (FORBIDDEN_MAP_KEYS.has(fieldKey) || !allowedKeys.has(fieldKey)) {
      return {
        ok: false,
        error: `Unknown config field "${pathPrefix}.${fieldKey}".`,
      };
    }
    if (fieldValue === undefined) {
      continue;
    }
    if (fieldKey === 'enabled' || fieldKey === 'autoShowOnEntry') {
      if (typeof fieldValue !== 'boolean') {
        return {
          ok: false,
          error: `${pathPrefix}.${fieldKey} must be a boolean.`,
        };
      }
      sectionPatch[fieldKey as keyof T] = fieldValue as T[keyof T];
      continue;
    }
    if (fieldKey === 'autoShowDelayMs') {
      if (
        typeof fieldValue !== 'number' ||
        !Number.isFinite(fieldValue) ||
        fieldValue < 0 ||
        fieldValue > 120000
      ) {
        return {
          ok: false,
          error: `${pathPrefix}.autoShowDelayMs must be a number between 0 and 120000.`,
        };
      }
      sectionPatch[fieldKey as keyof T] = Math.trunc(fieldValue) as T[keyof T];
      continue;
    }
    if (typeof fieldValue !== 'string' || !fieldValue.trim()) {
      return {
        ok: false,
        error: `${pathPrefix}.${fieldKey} must be a non-empty string.`,
      };
    }
    const trimmedFieldValue = fieldValue.trim();
    if (trimmedFieldValue.length > 2000) {
      return {
        ok: false,
        error: `${pathPrefix}.${fieldKey} must be 2000 characters or less.`,
      };
    }
    sectionPatch[fieldKey as keyof T] = trimmedFieldValue as T[keyof T];
  }
  return { ok: true, patch: sectionPatch };
}

function validateMixedSectionPatch<T extends object>(
  rawSection: unknown,
  baseSection: T,
  pathPrefix: string
): { ok: true; patch: Partial<T> } | { ok: false; error: string } {
  if (!isPlainObject(rawSection)) {
    return { ok: false, error: `${pathPrefix} must be an object.` };
  }
  const baseRecord = baseSection as Record<string, unknown>;
  const allowedKeys = new Set<string>(Object.keys(baseRecord));
  const sectionPatch: Partial<T> = {};
  for (const [fieldKey, fieldValue] of Object.entries(rawSection)) {
    if (FORBIDDEN_MAP_KEYS.has(fieldKey) || !allowedKeys.has(fieldKey)) {
      return {
        ok: false,
        error: `Unknown config field "${pathPrefix}.${fieldKey}".`,
      };
    }
    if (fieldValue === undefined) {
      continue;
    }
    const baseVal = baseRecord[fieldKey];
    if (typeof baseVal === 'boolean') {
      if (typeof fieldValue !== 'boolean') {
        return {
          ok: false,
          error: `${pathPrefix}.${fieldKey} must be a boolean.`,
        };
      }
      sectionPatch[fieldKey as keyof T] = fieldValue as T[keyof T];
      continue;
    }
    if (typeof baseVal === 'number') {
      if (
        typeof fieldValue !== 'number' ||
        !Number.isFinite(fieldValue) ||
        fieldValue < 0 ||
        fieldValue > 120000
      ) {
        return {
          ok: false,
          error: `${pathPrefix}.${fieldKey} must be a number between 0 and 120000.`,
        };
      }
      sectionPatch[fieldKey as keyof T] = Math.trunc(fieldValue) as T[keyof T];
      continue;
    }
    if (typeof fieldValue !== 'string' || !fieldValue.trim()) {
      return {
        ok: false,
        error: `${pathPrefix}.${fieldKey} must be a non-empty string.`,
      };
    }
    const trimmedFieldValue = fieldValue.trim();
    if (trimmedFieldValue.length > 2000) {
      return {
        ok: false,
        error: `${pathPrefix}.${fieldKey} must be 2000 characters or less.`,
      };
    }
    sectionPatch[fieldKey as keyof T] = trimmedFieldValue as T[keyof T];
  }
  return { ok: true, patch: sectionPatch };
}

function validateWindowsLightPagePatch(
  rawPage: unknown,
  pageId: string
):
  | { ok: true; patch: PartialWindowsLightPageConfig }
  | { ok: false; error: string } {
  if (!isPlainObject(rawPage)) {
    return { ok: false, error: `pages.${pageId} must be an object.` };
  }
  const sections = {
    topBannerPopup: WINDOWS_LIGHT_PAGE_CONFIG.topBannerPopup,
    mainDialogPopup: WINDOWS_LIGHT_PAGE_CONFIG.mainDialogPopup,
    floatingCardNotice: WINDOWS_LIGHT_PAGE_CONFIG.floatingCardNotice,
    bottomBarNotice: WINDOWS_LIGHT_PAGE_CONFIG.bottomBarNotice,
    emptyState: WINDOWS_LIGHT_PAGE_CONFIG.emptyState,
  };
  const allowedSections = new Set<string>(Object.keys(sections));
  const pagePatch: PartialWindowsLightPageConfig = {};
  for (const [secKey, rawSection] of Object.entries(rawPage)) {
    if (FORBIDDEN_MAP_KEYS.has(secKey) || !allowedSections.has(secKey)) {
      return {
        ok: false,
        error: `Unknown page section "pages.${pageId}.${secKey}".`,
      };
    }
    if (rawSection === undefined) {
      continue;
    }
    if (secKey === 'topBannerPopup') {
      const res = validateMixedSectionPatch(
        rawSection,
        sections.topBannerPopup,
        `pages.${pageId}.topBannerPopup`
      );
      if (!res.ok) return res;
      pagePatch.topBannerPopup = res.patch;
    } else if (secKey === 'mainDialogPopup') {
      const res = validateMixedSectionPatch(
        rawSection,
        sections.mainDialogPopup,
        `pages.${pageId}.mainDialogPopup`
      );
      if (!res.ok) return res;
      pagePatch.mainDialogPopup = res.patch;
    } else if (secKey === 'floatingCardNotice') {
      const res = validateMixedSectionPatch(
        rawSection,
        sections.floatingCardNotice,
        `pages.${pageId}.floatingCardNotice`
      );
      if (!res.ok) return res;
      pagePatch.floatingCardNotice = res.patch;
    } else if (secKey === 'bottomBarNotice') {
      const res = validateMixedSectionPatch(
        rawSection,
        sections.bottomBarNotice,
        `pages.${pageId}.bottomBarNotice`
      );
      if (!res.ok) return res;
      pagePatch.bottomBarNotice = res.patch;
    } else if (secKey === 'emptyState') {
      const res = validateMixedSectionPatch(
        rawSection,
        sections.emptyState,
        `pages.${pageId}.emptyState`
      );
      if (!res.ok) return res;
      pagePatch.emptyState = res.patch;
    }
  }
  return { ok: true, patch: pagePatch };
}

function validateAppPagesPatch(
  rawPages: unknown,
  installedManifests: typeof PAGE_MANIFESTS = PAGE_MANIFESTS
): { ok: true; patch: PartialAppPagesConfig } | { ok: false; error: string } {
  if (!isPlainObject(rawPages)) {
    return { ok: false, error: 'pages must be an object.' };
  }
  const installedIds = Object.keys(installedManifests);
  const allowedIds =
    installedIds.length > 0 ? new Set(installedIds) : ALLOWED_PAGE_CONFIG_IDS;
  const pagesPatch: PartialAppPagesConfig = {};
  for (const [pageId, rawPage] of Object.entries(rawPages)) {
    if (FORBIDDEN_MAP_KEYS.has(pageId) || !allowedIds.has(pageId)) {
      return { ok: false, error: `Unknown page config ID "${pageId}".` };
    }
    if (rawPage === undefined) {
      continue;
    }
    if (pageId === ENTRY_PAGE_IDS.chats) {
      if (!isPlainObject(rawPage)) {
        return { ok: false, error: `pages.${pageId} must be an object.` };
      }
      for (const secKey of Object.keys(rawPage)) {
        if (FORBIDDEN_MAP_KEYS.has(secKey)) {
          return {
            ok: false,
            error: `Unknown page section "pages.${pageId}.${secKey}".`,
          };
        }
      }
      const { entryPopup: rawEntryPopup, ...restSections } = rawPage;
      const textRes = validateSimpleSectionsPage(
        restSections,
        {
          topNav: CHATS_PAGE_CONFIG.topNav,
          sidebar: CHATS_PAGE_CONFIG.sidebar,
          chatArea: CHATS_PAGE_CONFIG.chatArea,
          infoPanel: CHATS_PAGE_CONFIG.infoPanel,
        },
        pageId
      );
      if (!textRes.ok) return textRes;
      const chatsPatch: PartialChatsPageConfig = { ...textRes.patch };
      if (rawEntryPopup !== undefined) {
        const popupRes = validateEntryPopupSectionPatch(
          rawEntryPopup,
          CHATS_PAGE_CONFIG.entryPopup,
          `pages.${pageId}.entryPopup`
        );
        if (!popupRes.ok) return popupRes;
        chatsPatch.entryPopup = popupRes.patch;
      }
      pagesPatch[ENTRY_PAGE_IDS.chats] = chatsPatch;
    } else if (pageId === ENTRY_PAGE_IDS.instagram) {
      if (!isPlainObject(rawPage)) {
        return { ok: false, error: `pages.${pageId} must be an object.` };
      }
      for (const secKey of Object.keys(rawPage)) {
        if (FORBIDDEN_MAP_KEYS.has(secKey)) {
          return {
            ok: false,
            error: `Unknown page section "pages.${pageId}.${secKey}".`,
          };
        }
      }
      const { entryPopup: rawEntryPopup, ...restSections } = rawPage;
      const textRes = validateSimpleSectionsPage(
        restSections,
        {
          inbox: INSTAGRAM_PAGE_CONFIG.inbox,
          thread: INSTAGRAM_PAGE_CONFIG.thread,
        },
        pageId
      );
      if (!textRes.ok) return textRes;
      const igPatch: PartialInstagramPageConfig = { ...textRes.patch };
      if (rawEntryPopup !== undefined) {
        const popupRes = validateEntryPopupSectionPatch(
          rawEntryPopup,
          INSTAGRAM_PAGE_CONFIG.entryPopup,
          `pages.${pageId}.entryPopup`
        );
        if (!popupRes.ok) return popupRes;
        igPatch.entryPopup = popupRes.patch;
      }
      pagesPatch[ENTRY_PAGE_IDS.instagram] = igPatch;
    } else if (pageId === TRG_PAGE_IDS.support) {
      const res = validateSimpleSectionsPage(
        rawPage,
        {
          header: SUPPORT_PAGE_CONFIG.header,
          overview: SUPPORT_PAGE_CONFIG.overview,
        },
        pageId
      );
      if (!res.ok) return res;
      pagesPatch[TRG_PAGE_IDS.support] = res.patch;
    } else if (pageId === TRG_PAGE_IDS.windowsLight) {
      const res = validateWindowsLightPagePatch(rawPage, pageId);
      if (!res.ok) return res;
      pagesPatch[TRG_PAGE_IDS.windowsLight] = res.patch;
    } else if (PAGE_MANIFESTS[pageId]) {
      const res = validateConfigPatchAgainstShape(
        PAGE_MANIFESTS[pageId].config,
        rawPage,
        `pages.${pageId}`
      );
      if (!res.ok) return res;
      pagesPatch[pageId] = res.patch;
    }
  }
  return { ok: true, patch: pagesPatch };
}
