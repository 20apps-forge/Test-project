import { GlobalAppConfig, PartialGlobalAppConfig } from '../App.Config';
import { ChatItem, ThreadItem } from '../data/mockChats';
import {
  ProfileConfig,
  ProfileMode,
  ProfileScope,
} from '../data/profileGenerator';
import {
  WorkspaceTask,
  WorkspaceTaskStatus,
} from './config';

export type WorkspaceTaskPriority = WorkspaceTask['priority'];

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; code: string; status?: number };

const DEFAULT_TIMEOUT_MS = 8000;
let activeTimeoutMs = DEFAULT_TIMEOUT_MS;
let activeAuthToken: string | null = null;

export function setApiClientTimeoutMs(timeoutMs: number): void {
  if (
    typeof timeoutMs === 'number' &&
    Number.isFinite(timeoutMs) &&
    timeoutMs >= 500 &&
    timeoutMs <= 60000
  ) {
    activeTimeoutMs = Math.trunc(timeoutMs);
  }
}

export function getApiClientTimeoutMs(): number {
  return activeTimeoutMs;
}

export function setApiAuthToken(token: string | null): void {
  const trimmed = typeof token === 'string' ? token.trim() : '';
  activeAuthToken = trimmed || null;
}

export function getApiAuthToken(): string | null {
  return activeAuthToken;
}

async function requestJson<T>(
  url: string,
  options: RequestInit = {}
): Promise<ApiResult<T>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), activeTimeoutMs);

  try {
    const contentTypeHeaders: Record<string, string> =
      options.body !== undefined ? { 'Content-Type': 'application/json' } : {};
    const authHeaders: Record<string, string> = activeAuthToken
      ? { Authorization: `Bearer ${activeAuthToken}` }
      : {};
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        ...contentTypeHeaders,
        ...authHeaders,
        ...(options.headers ?? {}),
      },
    });
    const payload = (await response.json().catch(() => null)) as
      | (T & { error?: string; code?: string })
      | null;

    if (!response.ok) {
      return {
        ok: false,
        error: payload?.error ?? `Request failed with status ${response.status}`,
        code: payload?.code ?? 'HTTP_ERROR',
        status: response.status,
      };
    }

    if (!payload) {
      return {
        ok: false,
        error: 'Empty JSON response from server',
        code: 'EMPTY_RESPONSE',
      };
    }

    return { ok: true, data: payload };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      error: isAbort
        ? 'Request timed out. Please try again.'
        : 'Unable to reach the server.',
      code: isAbort ? 'TIMEOUT' : 'NETWORK_ERROR',
    };
  } finally {
    clearTimeout(timer);
  }
}

export interface ApiHealthInfo {
  ok: boolean;
  service: string;
  runtime: string;
  storageMode?: string;
  storageHealthy?: boolean;
  timestamp: string;
}

export function clampRuntimeDelayMs(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(120000, Math.max(0, Math.trunc(value)));
}

export function formatRuntimeDisplay(health: ApiHealthInfo | null): {
  runtimeLabel: string;
  storageLabel: string;
  isConnected: boolean;
} {
  if (!health || !health.ok) {
    return {
      runtimeLabel: 'Offline / Local Fallback',
      storageLabel: 'Browser Memory',
      isConnected: false,
    };
  }

  const runtimeLabel =
    health.runtime === 'cloudflare-pages-functions'
      ? 'Cloudflare Pages Functions'
      : health.runtime === 'express-node'
        ? 'Express Node.js'
        : health.runtime;

  const baseStorageLabel =
    health.storageMode === 'cloudflare-kv'
      ? 'Cloudflare KV'
      : health.storageMode === 'cloudflare-d1'
        ? 'Cloudflare D1'
        : health.storageMode === 'postgresql'
          ? 'PostgreSQL'
          : health.storageMode === 'sqlite'
            ? 'SQLite (Node)'
            : health.storageMode === 'memory'
              ? 'In-Memory'
              : health.storageMode || 'In-Memory';

  const isHealthy = health.storageHealthy !== false;

  return {
    runtimeLabel,
    storageLabel: isHealthy
      ? baseStorageLabel
      : `${baseStorageLabel} (Unhealthy)`,
    isConnected: isHealthy,
  };
}

export function fetchApiHealth() {
  return requestJson<ApiHealthInfo>('/api/health');
}

export function fetchAppConfig() {
  return requestJson<{ config: GlobalAppConfig }>('/api/config');
}

export function updateAppConfig(patch: PartialGlobalAppConfig) {
  return requestJson<{ config: GlobalAppConfig }>('/api/config', {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export function fetchChats() {
  return requestJson<{
    chats: ChatItem[];
    threadsByChatId: Record<number, ThreadItem[]>;
    profileConfig?: ProfileConfig;
  }>('/api/chats');
}

export function applyChatProfiles(input: {
  mode: ProfileMode;
  scope: ProfileScope;
  seed?: number;
}) {
  return requestJson<{
    chats: ChatItem[];
    profileConfig: ProfileConfig;
  }>('/api/chats/profiles', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function fetchChatMessages(chatId: number) {
  return requestJson<{ chatId: number; items: ThreadItem[] }>(
    `/api/chats/${chatId}/messages`
  );
}

export function sendChatMessage(chatId: number, text: string) {
  return requestJson<{ item: ThreadItem; chat: ChatItem }>(
    `/api/chats/${chatId}/messages`,
    {
      method: 'POST',
      body: JSON.stringify({ text }),
    }
  );
}

export function markChatRead(chatId: number) {
  return requestJson<{ chat: ChatItem }>(`/api/chats/${chatId}/read`, {
    method: 'PATCH',
  });
}

export function toggleChatMute(chatId: number) {
  return requestJson<{ chat: ChatItem }>(`/api/chats/${chatId}/mute`, {
    method: 'PATCH',
  });
}

export function fetchWorkspaceTasks() {
  return requestJson<{ tasks: WorkspaceTask[] }>('/api/workspace/tasks');
}

export function createWorkspaceTask(
  title: string,
  linkedChatId?: number,
  details?: string
) {
  return requestJson<{ task: WorkspaceTask }>('/api/workspace/tasks', {
    method: 'POST',
    body: JSON.stringify({ title, linkedChatId, details }),
  });
}

export function cycleWorkspaceTask(taskId: number) {
  return requestJson<{ task: WorkspaceTask }>(
    `/api/workspace/tasks/${taskId}`,
    { method: 'PATCH' }
  );
}

export interface WorkspaceTaskUpdatePatch {
  title?: string;
  status?: WorkspaceTaskStatus;
  priority?: WorkspaceTaskPriority;
  details?: string | null;
}

export function updateWorkspaceTask(
  taskId: number,
  patch: WorkspaceTaskUpdatePatch
) {
  return requestJson<{ task: WorkspaceTask }>(
    `/api/workspace/tasks/${taskId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }
  );
}

export function deleteWorkspaceTask(taskId: number) {
  return requestJson<{ deletedId: number; tasks: WorkspaceTask[] }>(
    `/api/workspace/tasks/${taskId}`,
    { method: 'DELETE' }
  );
}
