/**
 * Per-Page Self Configuration: SupportPage (`support-center`)
 *
 * - 100% JSON-serializable (no JSX, no React/DOM imports) so `src/App.Config.ts`,
 *   Cloudflare Workers (`functions/api/[[path]].ts`), and future Databases can
 *   store, merge, and hydrate this config safely without touching UI code.
 */

export type SupportConfigPopupId = 'support-notice' | 'ticket-confirm';

export interface SupportPopupCopyConfig {
  id: SupportConfigPopupId;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
}

export interface SupportHeaderConfig {
  sectionPrefix: string;
  workspaceTasksLabel: string;
  backToEntryLabel: string;
}

export interface SupportOverviewConfig {
  topicsHeading: string;
}

export interface SupportFormConfig {
  heading: string;
  description: string;
  subjectPlaceholder: string;
  detailsPlaceholder: string;
  emptySubjectError: string;
  submitLabel: string;
  viewInWorkspaceLabel: string;
}

export interface SupportPageConfig {
  pageId: 'support-center';
  trgPopups: Record<SupportConfigPopupId, SupportPopupCopyConfig>;
  header: SupportHeaderConfig;
  overview: SupportOverviewConfig;
  form: SupportFormConfig;
}

export interface PartialSupportPageConfig {
  trgPopups?: Partial<
    Record<SupportConfigPopupId, Partial<Omit<SupportPopupCopyConfig, 'id'>>>
  >;
  header?: Partial<SupportHeaderConfig>;
  overview?: Partial<SupportOverviewConfig>;
  form?: Partial<SupportFormConfig>;
}

export const SUPPORT_PAGE_CONFIG: SupportPageConfig = {
  pageId: 'support-center',
  trgPopups: {
    'support-notice': {
      id: 'support-notice',
      title: 'Support Notice',
      message:
        'Review the selected support details before continuing with your request.',
      confirmLabel: 'Continue',
      cancelLabel: 'Close',
    },
    'ticket-confirm': {
      id: 'ticket-confirm',
      title: 'Confirm Request',
      message:
        'Your support request will be logged inside Workspace Tasks for follow-up.',
      confirmLabel: 'Confirm',
      cancelLabel: 'Cancel',
    },
  },
  header: {
    sectionPrefix: 'Support Center',
    workspaceTasksLabel: 'Workspace Tasks',
    backToEntryLabel: 'Back to Entry',
  },
  overview: {
    topicsHeading: 'Recommended Help Topics',
  },
  form: {
    heading: 'Submit a Support Request',
    description:
      'Logged requests appear automatically inside Task & Workspace Control.',
    subjectPlaceholder: 'Summarize your issue (e.g. Missed call notifications)',
    detailsPlaceholder: 'Optional context or steps to reproduce...',
    emptySubjectError: 'Please enter a support subject before submitting.',
    submitLabel: 'Submit Support Ticket',
    viewInWorkspaceLabel: 'View in Workspace',
  },
};

const POPUP_IDS: readonly SupportConfigPopupId[] = [
  'support-notice',
  'ticket-confirm',
];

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
    trgPopups: {
      'support-notice': { ...base.trgPopups['support-notice'] },
      'ticket-confirm': { ...base.trgPopups['ticket-confirm'] },
    },
    header: { ...base.header },
    overview: { ...base.overview },
    form: { ...base.form },
  };

  if (!isPlainObject(override)) {
    return safe;
  }

  if (isPlainObject(override.trgPopups)) {
    for (const id of POPUP_IDS) {
      const popupPatch = override.trgPopups[id];
      if (isPlainObject(popupPatch)) {
        const mergedPopup = mergeTextSection(
          {
            title: safe.trgPopups[id].title,
            message: safe.trgPopups[id].message,
            confirmLabel: safe.trgPopups[id].confirmLabel,
            cancelLabel: safe.trgPopups[id].cancelLabel,
          },
          popupPatch
        );
        safe.trgPopups[id] = {
          id,
          ...mergedPopup,
        };
      }
    }
  }

  safe.header = mergeTextSection(safe.header, override.header);
  safe.overview = mergeTextSection(safe.overview, override.overview);
  safe.form = mergeTextSection(safe.form, override.form);

  return safe;
}
