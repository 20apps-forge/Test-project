/**
 * Per-Page Self Configuration: WorkspacePage (`workspace-control`)
 *
 * - 100% JSON-serializable (no JSX, no React/DOM imports) so `src/App.Config.ts`,
 *   Cloudflare Workers (`functions/api/[[path]].ts`), and future Databases can
 *   store, merge, and hydrate this config safely without touching UI code.
 */

export interface WorkspaceEntryPopupConfig {
  brandTitle: string;
  message: string;
  acceptLabel: string;
  ignoreLabel: string;
}

export interface WorkspaceHeaderConfig {
  title: string;
  subtitle: string;
  backToChatsLabel: string;
}

export interface WorkspaceSectionsConfig {
  runnerTitle: string;
  triggerPopupLabel: string;
  openSupportLabel: string;
  runtimeConfigTitle: string;
  runtimeSaveNotice: string;
  saveRuntimeConfigLabel: string;
  profilesTitle: string;
  taskPlaceholder: string;
  addTaskLabel: string;
}

export interface WorkspacePageConfig {
  pageId: 'workspace-control';
  entryPopup: WorkspaceEntryPopupConfig;
  header: WorkspaceHeaderConfig;
  sections: WorkspaceSectionsConfig;
}

export interface PartialWorkspacePageConfig {
  entryPopup?: Partial<WorkspaceEntryPopupConfig>;
  header?: Partial<WorkspaceHeaderConfig>;
  sections?: Partial<WorkspaceSectionsConfig>;
}

export const WORKSPACE_PAGE_CONFIG: WorkspacePageConfig = {
  pageId: 'workspace-control',
  entryPopup: {
    brandTitle: 'Workspace',
    message:
      'Continue to open the configured Support destination or dismiss to stay inside Task & Workspace Control.',
    acceptLabel: 'Accept',
    ignoreLabel: 'Ignore',
  },
  header: {
    title: 'Task & Workspace Control',
    subtitle:
      'Manage conversation follow-ups, entry providers, and target pages without modals.',
    backToChatsLabel: 'Back to Chats',
  },
  sections: {
    runnerTitle: 'Entry Provider & Target Support Runner',
    triggerPopupLabel: 'Trigger Entry Popup',
    openSupportLabel: 'Open Support Page',
    runtimeConfigTitle: 'Runtime & App.Config Control',
    runtimeSaveNotice:
      'Saves routing, popup flags & selected entry/target defaults via PATCH /api/config.',
    saveRuntimeConfigLabel: 'Save Runtime Config',
    profilesTitle: 'Mockup Chat Profiles',
    taskPlaceholder: 'Add follow-up task...',
    addTaskLabel: 'Add Task',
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

export function resolveWorkspacePageConfig(
  override?: PartialWorkspacePageConfig | null,
  base: WorkspacePageConfig = WORKSPACE_PAGE_CONFIG
): WorkspacePageConfig {
  const safe: WorkspacePageConfig = {
    pageId: 'workspace-control',
    entryPopup: { ...base.entryPopup },
    header: { ...base.header },
    sections: { ...base.sections },
  };

  if (!isPlainObject(override)) {
    return safe;
  }

  safe.entryPopup = mergeTextSection(safe.entryPopup, override.entryPopup);
  safe.header = mergeTextSection(safe.header, override.header);
  safe.sections = mergeTextSection(safe.sections, override.sections);

  return safe;
}
