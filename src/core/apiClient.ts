import { GlobalAppConfig } from '../App.Config';
import { ChatItem, ThreadItem } from '../data/mockChats';
import { ProfileConfig } from '../data/profileGenerator';

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; code: string; status?: number };

const DEFAULT_TIMEOUT_MS = 8000;
let activeTimeoutMs = DEFAULT_TIMEOUT_MS;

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

export function clampRuntimeDelayMs(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(120000, Math.max(0, Math.trunc(value)));
}

async function requestReadJson<T>(url: string): Promise<ApiResult<T>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), activeTimeoutMs);

  try {
    const response = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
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

export function fetchAppConfig() {
  return requestReadJson<{ config: GlobalAppConfig }>('/api/config');
}

export function fetchChats() {
  return requestReadJson<{
    chats: ChatItem[];
    threadsByChatId: Record<number, ThreadItem[]>;
    profileConfig?: ProfileConfig;
  }>('/api/chats');
}

export function fetchChatMessages(chatId: number) {
  return requestReadJson<{ chatId: number; items: ThreadItem[] }>(
    `/api/chats/${chatId}/messages`
  );
}
