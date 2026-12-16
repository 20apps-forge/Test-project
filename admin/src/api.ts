import type {
  AdminChat,
  AdminHealth,
  AdminSchema,
  AdminTask,
  AdminThreadItem,
  ConfigHistoryEntry,
  GlobalAppConfig,
  ProfileConfig,
  SyncedAdminSnapshot,
} from './types';

const API_BASE_STORAGE_KEY = 'admin-v2-api-base-url';
const ADMIN_SESSION_STORAGE_KEY = 'admin-v2-session';
const REQUEST_TIMEOUT_MS = 10000;

export interface SavedAdminSession {
  apiBaseUrl: string;
  authToken: string;
}

export class AdminApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = 'AdminApiError';
    this.status = status;
    this.code = code;
  }
}

export function normalizeBaseUrl(raw: string): string {
  return String(raw || '').trim().replace(/\/+$/, '');
}

export function isValidHttpBaseUrl(raw: string): boolean {
  const normalized = normalizeBaseUrl(raw);
  if (!normalized) return false;
  try {
    const parsed = new URL(normalized);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function resolveSafeHttpBaseUrl(raw: string): string {
  return isValidHttpBaseUrl(raw) ? normalizeBaseUrl(raw) : window.location.origin;
}

export function loadSavedApiBaseUrl(envFallbackOverride?: string): string {
  try {
    const saved = window.localStorage.getItem(API_BASE_STORAGE_KEY);
    if (saved && isValidHttpBaseUrl(saved)) {
      return normalizeBaseUrl(saved);
    }
  } catch {
    // ignore storage errors
  }
  const envBaseUrl =
    typeof envFallbackOverride === 'string'
      ? envFallbackOverride
      : typeof import.meta !== 'undefined' &&
          import.meta.env &&
          typeof import.meta.env.VITE_API_BASE_URL === 'string'
        ? import.meta.env.VITE_API_BASE_URL
        : '';
  if (envBaseUrl && isValidHttpBaseUrl(envBaseUrl)) {
    return normalizeBaseUrl(envBaseUrl);
  }
  return window.location.origin;
}

export function saveApiBaseUrl(url: string): void {
  try {
    window.localStorage.setItem(API_BASE_STORAGE_KEY, normalizeBaseUrl(url));
  } catch {
    // ignore storage errors
  }
}

export function loadSavedAdminSession(): SavedAdminSession | null {
  try {
    const raw = window.sessionStorage.getItem(ADMIN_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }
    const candidate = parsed as Record<string, unknown>;
    if (
      typeof candidate.apiBaseUrl !== 'string' ||
      !isValidHttpBaseUrl(candidate.apiBaseUrl) ||
      typeof candidate.authToken !== 'string'
    ) {
      return null;
    }
    return {
      apiBaseUrl: normalizeBaseUrl(candidate.apiBaseUrl),
      authToken: candidate.authToken,
    };
  } catch {
    return null;
  }
}

export function saveAdminSession(apiBaseUrl: string, authToken: string): void {
  const normalized = normalizeBaseUrl(apiBaseUrl);
  if (!isValidHttpBaseUrl(normalized)) return;
  try {
    window.sessionStorage.setItem(
      ADMIN_SESSION_STORAGE_KEY,
      JSON.stringify({
        apiBaseUrl: normalized,
        authToken: String(authToken || ''),
      })
    );
  } catch {
    // ignore storage errors
  }
}

export function clearAdminSession(): void {
  try {
    window.sessionStorage.removeItem(ADMIN_SESSION_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export async function apiFetch<T>(
  apiBaseUrl: string,
  authToken: string,
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${normalizeBaseUrl(apiBaseUrl)}${path}`, {
      cache: 'no-store',
      ...options,
      headers,
      signal: controller.signal,
    });

    let payload: Record<string, unknown> | null = null;
    try {
      payload = (await response.json()) as Record<string, unknown>;
    } catch {
      payload = null;
    }

    if (!response.ok) {
      const code =
        payload && typeof payload.code === 'string'
          ? payload.code
          : `HTTP_${response.status}`;
      const msg =
        payload && typeof payload.error === 'string'
          ? payload.error
          : response.statusText || 'Request failed';
      throw new AdminApiError(`[${code}] ${msg}`, response.status, code);
    }

    return payload as T;
  } catch (err) {
    if (err instanceof AdminApiError) {
      throw err;
    }
    if (err instanceof Error && err.name === 'AbortError') {
      throw new AdminApiError('[TIMEOUT] Request timed out after 10s.', 408, 'TIMEOUT');
    }
    const msg = err instanceof Error ? err.message : 'Unable to reach API';
    let corsHint = '';
    try {
      const targetOrigin = new URL(normalizeBaseUrl(apiBaseUrl)).origin;
      if (
        typeof window !== 'undefined' &&
        window.location?.origin &&
        targetOrigin !== window.location.origin
      ) {
        corsHint = ` (Verify Public API URL and CORS_ALLOWED_ORIGIN="${window.location.origin}")`;
      }
    } catch {
      // ignore invalid URL parse
    }
    throw new AdminApiError(
      `[NETWORK_ERROR] ${msg}${corsHint}`,
      0,
      'NETWORK_ERROR'
    );
  } finally {
    window.clearTimeout(timer);
  }
}

export interface AdminConfigMutationResult {
  config: GlobalAppConfig;
  chats?: AdminChat[];
  profileConfig?: ProfileConfig;
  configRevision?: string;
  unchanged?: boolean;
  history?: ConfigHistoryEntry[];
}

export async function connectAndSync(
  apiBaseUrl: string,
  authToken: string
): Promise<SyncedAdminSnapshot> {
  const [health, schema, adminConfigRes, historyRes, tasksRes] =
    await Promise.all([
      apiFetch<AdminHealth>(apiBaseUrl, authToken, '/api/admin/health'),
      apiFetch<AdminSchema>(apiBaseUrl, authToken, '/api/admin/schema'),
      apiFetch<{
        config: GlobalAppConfig;
        chats?: AdminChat[];
        threadsByChatId?: Record<string, AdminThreadItem[]>;
        profileConfig?: ProfileConfig;
        configRevision?: string;
      }>(apiBaseUrl, authToken, '/api/admin/config'),
      apiFetch<{ history?: ConfigHistoryEntry[] }>(
        apiBaseUrl,
        authToken,
        '/api/admin/config/history'
      ),
      apiFetch<{ tasks?: AdminTask[] }>(apiBaseUrl, authToken, '/api/admin/tasks'),
    ]);

  return {
    health,
    schema,
    config: adminConfigRes.config,
    configRevision: adminConfigRes.configRevision,
    configHistory: Array.isArray(historyRes.history) ? historyRes.history : [],
    chats: Array.isArray(adminConfigRes.chats) ? adminConfigRes.chats : [],
    threadsByChatId: adminConfigRes.threadsByChatId || {},
    profileConfig: adminConfigRes.profileConfig || null,
    tasks: Array.isArray(tasksRes.tasks) ? tasksRes.tasks : [],
  };
}

export async function fetchConfigHistory(
  apiBaseUrl: string,
  authToken: string
): Promise<ConfigHistoryEntry[]> {
  const res = await apiFetch<{ history?: ConfigHistoryEntry[] }>(
    apiBaseUrl,
    authToken,
    '/api/admin/config/history'
  );
  if (!Array.isArray(res.history)) {
    throw new AdminApiError(
      '[INVALID_RESPONSE] Invalid config history payload received.',
      502,
      'INVALID_RESPONSE'
    );
  }
  return res.history;
}

export function saveConfigPatch(
  apiBaseUrl: string,
  authToken: string,
  patch: Record<string, unknown>,
  expectedRevision?: string
): Promise<AdminConfigMutationResult> {
  return apiFetch<AdminConfigMutationResult>(
    apiBaseUrl,
    authToken,
    '/api/admin/config',
    {
      method: 'PATCH',
      headers: expectedRevision ? { 'If-Match': expectedRevision } : undefined,
      body: JSON.stringify(patch),
    }
  );
}

export function resetConfigToDefaults(
  apiBaseUrl: string,
  authToken: string,
  expectedRevision?: string
): Promise<AdminConfigMutationResult> {
  return apiFetch<AdminConfigMutationResult>(
    apiBaseUrl,
    authToken,
    '/api/admin/config/reset',
    {
      method: 'POST',
      headers: expectedRevision ? { 'If-Match': expectedRevision } : undefined,
    }
  );
}

export function rollbackConfigSnapshot(
  apiBaseUrl: string,
  authToken: string,
  id: string,
  expectedRevision?: string
): Promise<AdminConfigMutationResult> {
  return apiFetch<AdminConfigMutationResult>(
    apiBaseUrl,
    authToken,
    '/api/admin/config/rollback',
    {
      method: 'POST',
      headers: expectedRevision ? { 'If-Match': expectedRevision } : undefined,
      body: JSON.stringify({ id }),
    }
  );
}

export function applyAdminChatProfiles(
  apiBaseUrl: string,
  authToken: string,
  payload: {
    mode: 'default' | 'auto' | 'builtin';
    scope?: 'direct' | 'all';
    seed?: number;
  }
): Promise<{ chats: AdminChat[]; profileConfig: ProfileConfig }> {
  return apiFetch<{ chats: AdminChat[]; profileConfig: ProfileConfig }>(
    apiBaseUrl,
    authToken,
    '/api/admin/chats/profiles',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

export function patchAdminChat(
  apiBaseUrl: string,
  authToken: string,
  chatId: number,
  patch: { name?: string; isUnread?: boolean; isMuted?: boolean; hasBlueDot?: boolean }
): Promise<{ chat: AdminChat }> {
  return apiFetch<{ chat: AdminChat }>(
    apiBaseUrl,
    authToken,
    `/api/admin/chats/${chatId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }
  );
}

export function sendAdminChatMessage(
  apiBaseUrl: string,
  authToken: string,
  chatId: number,
  text: string
): Promise<{ item: AdminThreadItem; chat?: AdminChat }> {
  return apiFetch<{ item: AdminThreadItem; chat?: AdminChat }>(
    apiBaseUrl,
    authToken,
    `/api/admin/chats/${chatId}/messages`,
    {
      method: 'POST',
      body: JSON.stringify({ text }),
    }
  );
}

export function deleteAdminChatMessage(
  apiBaseUrl: string,
  authToken: string,
  chatId: number,
  messageId: number
): Promise<{ items: AdminThreadItem[]; chat?: AdminChat }> {
  return apiFetch<{ items: AdminThreadItem[]; chat?: AdminChat }>(
    apiBaseUrl,
    authToken,
    `/api/admin/chats/${chatId}/messages/${messageId}`,
    { method: 'DELETE' }
  );
}

export function createAdminTask(
  apiBaseUrl: string,
  authToken: string,
  payload: { title: string; details?: string; linkedChatId?: number }
): Promise<{ task: AdminTask }> {
  return apiFetch<{ task: AdminTask }>(
    apiBaseUrl,
    authToken,
    '/api/admin/tasks',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

export function patchAdminTask(
  apiBaseUrl: string,
  authToken: string,
  taskId: number,
  patch: {
    status?: AdminTask['status'];
    title?: string;
    priority?: 'normal' | 'high';
    details?: string | null;
  }
): Promise<{ task: AdminTask }> {
  return apiFetch<{ task: AdminTask }>(
    apiBaseUrl,
    authToken,
    `/api/admin/tasks/${taskId}`,
    {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }
  );
}

export function deleteAdminTask(
  apiBaseUrl: string,
  authToken: string,
  taskId: number
): Promise<{ tasks: AdminTask[] }> {
  return apiFetch<{ tasks: AdminTask[] }>(
    apiBaseUrl,
    authToken,
    `/api/admin/tasks/${taskId}`,
    { method: 'DELETE' }
  );
}
