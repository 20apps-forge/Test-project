import { AppConfigView, GLOBAL_APP_CONFIG } from '../App.Config';

export type AppView = AppConfigView;
export type TopNavTabId = 'home' | 'tv' | 'users' | 'store' | 'gaming';

export type WorkspaceTaskStatus = 'pending' | 'in_progress' | 'done';

export interface WorkspaceTask {
  id: number;
  title: string;
  details?: string;
  linkedChatId?: number;
  status: WorkspaceTaskStatus;
  priority: 'normal' | 'high';
}

export const APP_CONFIG = {
  appName: GLOBAL_APP_CONFIG.site.appName,
  defaultChatId: GLOBAL_APP_CONFIG.site.defaultChatId,
  defaultView: GLOBAL_APP_CONFIG.routing.defaultView,
} as const;

export const INITIAL_WORKSPACE_TASKS: WorkspaceTask[] = [
  {
    id: 1,
    title: 'Follow up 6 missed audio calls with Ahmed Mahmoud HAmmad',
    linkedChatId: 4,
    status: 'pending',
    priority: 'high',
  },
  {
    id: 2,
    title: 'Check missed call from Hani Karawi',
    linkedChatId: 6,
    status: 'pending',
    priority: 'normal',
  },
  {
    id: 3,
    title: 'Review unread link shared by اشرف الفقي',
    linkedChatId: 8,
    status: 'done',
    priority: 'normal',
  },
];
