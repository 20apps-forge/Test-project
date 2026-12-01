import { GlobalAppConfig, PartialGlobalAppConfig } from '../App.Config';
import { ChatItem, ThreadItem } from '../data/mockChats';
import {
  ProfileConfig,
  ProfileMode,
  ProfileScope,
} from '../data/profileGenerator';
import { WorkspaceTask } from './config';

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; code: string };

const DEFAULT_TIMEOUT_MS = 8000;

async function requestJson<T>(
  url: string,
  options: RequestInit = {}
): Promise<ApiResult<T>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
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

export function createWorkspaceTask(title: string, linkedChatId?: number) {
  return requestJson<{ task: WorkspaceTask }>('/api/workspace/tasks', {
    method: 'POST',
    body: JSON.stringify({ title, linkedChatId }),
  });
}

export function cycleWorkspaceTask(taskId: number) {
  return requestJson<{ task: WorkspaceTask }>(
    `/api/workspace/tasks/${taskId}`,
    { method: 'PATCH' }
  );
}
