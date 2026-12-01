export type TrgPageId =
  | 'support-help'
  | 'support-privacy'
  | 'support-account';

export interface TrgPageConfig {
  id: TrgPageId;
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
 * Default target page ID served from `src/trgpages/` when triggered.
 * Update this value to change which Support page opens by default.
 */
export const ACTIVE_TRG_PAGE_ID: TrgPageId = 'support-help';

export const TRG_PAGE_REGISTRY: Record<TrgPageId, TrgPageConfig> = {
  'support-help': {
    id: 'support-help',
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
  'support-privacy': {
    id: 'support-privacy',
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
  'support-account': {
    id: 'support-account',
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
          'Switch active entry surfaces between Facebook Messenger and Instagram Direct via runner/entryRouting.',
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
};

export const TRG_PAGE_LIST: TrgPageConfig[] = Object.values(TRG_PAGE_REGISTRY);

export function resolveTargetPage(requestedId?: string | null): TrgPageConfig {
  if (requestedId && requestedId in TRG_PAGE_REGISTRY) {
    return TRG_PAGE_REGISTRY[requestedId as TrgPageId];
  }
  return TRG_PAGE_REGISTRY[ACTIVE_TRG_PAGE_ID];
}

export function resolveTargetByTrigger(sourceTrigger?: string | null): TrgPageId {
  switch (sourceTrigger) {
    case 'privacy-support':
      return 'support-privacy';
    case 'account-help':
      return 'support-account';
    case 'instagram-support':
    case 'manual':
    default:
      return ACTIVE_TRG_PAGE_ID;
  }
}
