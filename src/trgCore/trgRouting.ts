import { INSTALLED_TRG_MANIFESTS } from '../generated/pages.manifest.gen';
import {
  GLOBAL_APP_CONFIG,
  RoutingConfig,
  TRG_PAGE_IDS,
  TRG_ROUTE_IDS,
  TrgComponentPageId,
  TrgRouteId,
} from '../App.Config';

export type TrgPageId = TrgRouteId;

export interface TrgPageConfig {
  id: TrgPageId;
  componentPageId: TrgComponentPageId;
  title: string;
  subtitle: string;
  category: string;
  responseEta: string;
  topics: ReadonlyArray<{
    id: string;
    heading: string;
    summary: string;
  }>;
}

/**
 * Default target page ID sourced from `src/App.Config.ts`.
 */
export const ACTIVE_TRG_PAGE_ID: TrgPageId =
  GLOBAL_APP_CONFIG.routing.activeTrgPageId;

export const BUILTIN_TRG_ROUTE_METADATA: Record<TrgPageId, TrgPageConfig> = {
  [TRG_ROUTE_IDS.supportHelp]: {
    id: TRG_ROUTE_IDS.supportHelp,
    componentPageId: TRG_PAGE_IDS.support,
    title: 'Messenger Help Center',
    subtitle:
      'Guidance for messaging, audio calls, unread filters, and conversation recovery.',
    category: 'General Support',
    responseEta: 'Typical response under 2 hours',
    topics: [
      {
        id: 'help-calls',
        heading: 'Missed audio & video call logs',
        summary:
          'Review missed call timestamps inside each thread or schedule a follow-up task in Workspace.',
      },
      {
        id: 'help-filters',
        heading: 'Unread, Groups & Communities filters',
        summary:
          'Filter conversations by unread status or category chips directly from the Chats sidebar.',
      },
      {
        id: 'help-sync',
        heading: 'Message delivery & offline recovery',
        summary:
          'Messages posted from the composer sync with the local Express API and persist across reloads.',
      },
    ],
  },
  [TRG_ROUTE_IDS.supportPrivacy]: {
    id: TRG_ROUTE_IDS.supportPrivacy,
    componentPageId: TRG_PAGE_IDS.support,
    title: 'Privacy & Safety Support',
    subtitle:
      'Manage conversation muting, notification visibility, and reporting workflows.',
    category: 'Privacy & Safety',
    responseEta: 'Priority safety review under 1 hour',
    topics: [
      {
        id: 'privacy-mute',
        heading: 'Mute conversation alerts',
        summary:
          'Silence notifications for specific threads using the Mute toggle in the right-hand Chat info panel.',
      },
      {
        id: 'privacy-links',
        heading: 'Inspecting shared links',
        summary:
          'Review external URLs shared in a thread inside Media, files and links before opening.',
      },
      {
        id: 'privacy-report',
        heading: 'Escalating suspicious activity',
        summary:
          'Submit a conversation follow-up ticket below to track review status inside Workspace Tasks.',
      },
    ],
  },
  [TRG_ROUTE_IDS.supportAccount]: {
    id: TRG_ROUTE_IDS.supportAccount,
    componentPageId: TRG_PAGE_IDS.support,
    title: 'Account & Provider Diagnostics',
    subtitle:
      'Verify connected messaging entry providers and troubleshoot unread badge counts.',
    category: 'Account Diagnostics',
    responseEta: 'Diagnostics review within 4 hours',
    topics: [
      {
        id: 'acct-providers',
        heading: 'Multi-provider entry routing',
        summary:
          'Switch active entry surfaces between Facebook Messenger and Instagram Direct via src/App.Config.ts.',
      },
      {
        id: 'acct-read',
        heading: 'Read receipt synchronization',
        summary:
          'Opening an unread thread automatically updates read status on the backend API.',
      },
      {
        id: 'acct-export',
        heading: 'Workspace escalation tracking',
        summary:
          'Every support request submitted here creates a tracked follow-up item in Workspace Control.',
      },
    ],
  },
  [TRG_ROUTE_IDS.windowsLight]: {
    id: TRG_ROUTE_IDS.windowsLight,
    componentPageId: TRG_PAGE_IDS.windowsLight,
    title: 'DemoDesk Light Mockup',
    subtitle:
      'Light theme mockup target page with configurable background, 2 trgPopups, and 2 notice models.',
    category: 'DemoDesk Light',
    responseEta: 'Mockup preview',
    topics: [
      {
        id: 'wl-bg',
        heading: 'Built-in globalAsset background override',
        summary:
          'Drop bg.<ext> into src/globalAsset/trgpages/windowsLight/ to override the default background URL.',
      },
    ],
  },
};

/**
 * Builds the target route registry strictly from installed target manifests,
 * enriching built-in routes with `BUILTIN_TRG_ROUTE_METADATA` only while their
 * owning manifest remains installed.
 */
export function buildTargetRegistry(
  manifests: typeof INSTALLED_TRG_MANIFESTS
): Record<string, TrgPageConfig> {
  const registry: Record<string, TrgPageConfig> = {};
  for (const manifest of manifests) {
    for (const routeId of manifest.routeIds) {
      if (Object.prototype.hasOwnProperty.call(registry, routeId)) continue;
      const builtin = Object.prototype.hasOwnProperty.call(
        BUILTIN_TRG_ROUTE_METADATA,
        routeId
      )
        ? BUILTIN_TRG_ROUTE_METADATA[routeId as TrgPageId]
        : undefined;
      if (builtin && builtin.componentPageId === manifest.pageId) {
        registry[routeId] = builtin;
      } else {
        registry[routeId] = {
          id: routeId as TrgPageId,
          componentPageId: manifest.pageId as TrgComponentPageId,
          title: manifest.meta.title,
          subtitle: manifest.meta.description,
          category: manifest.meta.category ?? manifest.meta.label,
          responseEta: manifest.meta.responseEta ?? 'Live',
          topics: [],
        };
      }
    }
  }
  return registry;
}

// Merge any newly installed target manifests dynamically beyond an existing registry
export function mergeInstalledTargetManifests(
  registry: Record<string, TrgPageConfig>,
  manifests: typeof INSTALLED_TRG_MANIFESTS
): void {
  for (const manifest of manifests) {
    for (const routeId of manifest.routeIds) {
      if (!Object.prototype.hasOwnProperty.call(registry, routeId)) {
        registry[routeId] = {
          id: routeId as TrgPageId,
          componentPageId: manifest.pageId as TrgComponentPageId,
          title: manifest.meta.title,
          subtitle: manifest.meta.description,
          category: manifest.meta.category ?? manifest.meta.label,
          responseEta: manifest.meta.responseEta ?? 'Live',
          topics: [],
        };
      }
    }
  }
}

export const TRG_PAGE_REGISTRY: Record<TrgPageId, TrgPageConfig> =
  buildTargetRegistry(INSTALLED_TRG_MANIFESTS) as Record<
    TrgPageId,
    TrgPageConfig
  >;

export const TRG_PAGE_LIST: TrgPageConfig[] = Object.values(TRG_PAGE_REGISTRY);

export function resolveTargetPage(
  requestedId?: string | null,
  fallbackId: TrgPageId = ACTIVE_TRG_PAGE_ID
): TrgPageConfig {
  if (
    requestedId &&
    Object.prototype.hasOwnProperty.call(TRG_PAGE_REGISTRY, requestedId)
  ) {
    return TRG_PAGE_REGISTRY[requestedId as TrgPageId];
  }
  const safeFallback = Object.prototype.hasOwnProperty.call(
    TRG_PAGE_REGISTRY,
    fallbackId
  )
    ? fallbackId
    : Object.prototype.hasOwnProperty.call(
        TRG_PAGE_REGISTRY,
        ACTIVE_TRG_PAGE_ID
      )
    ? ACTIVE_TRG_PAGE_ID
    : (TRG_PAGE_LIST[0]?.id ?? ACTIVE_TRG_PAGE_ID);
  return TRG_PAGE_REGISTRY[safeFallback];
}

export function resolveTargetByTrigger(
  sourceTrigger?: string | null,
  routingConfig: Pick<RoutingConfig, 'activeTrgPageId' | 'triggerTargetMap'> = GLOBAL_APP_CONFIG.routing
): TrgPageId {
  const trigger = sourceTrigger?.trim();
  if (
    trigger &&
    Object.prototype.hasOwnProperty.call(routingConfig.triggerTargetMap, trigger)
  ) {
    const mapped = routingConfig.triggerTargetMap[trigger];
    if (Object.prototype.hasOwnProperty.call(TRG_PAGE_REGISTRY, mapped)) {
      return mapped;
    }
  }
  return resolveTargetPage(routingConfig.activeTrgPageId).id;
}
