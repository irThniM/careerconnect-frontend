import { apiUrl } from './config';
import {
  expireAuthSession,
  getAuthSessionSnapshot,
  isCurrentAuthSession,
  updateAuthSessionTokens,
  type AccountType,
  type AuthSessionSnapshot,
} from '../utils/auth';

type RefreshResponse = {
  accessToken?: string;
  refreshToken?: string;
};

const refreshRequests = new Map<AccountType, {
  revision: number;
  sessionId: string | null;
  promise: Promise<AuthSessionSnapshot | null>;
}>();

async function refreshAccessToken(session: AuthSessionSnapshot): Promise<AuthSessionSnapshot | null> {
  if (!isCurrentAuthSession(session)) return null;
  if (!session.refreshToken) {
    expireAuthSession(session);
    return null;
  }

  const refreshRequest = refreshRequests.get(session.portal);
  if (refreshRequest?.revision === session.revision && refreshRequest.sessionId === session.sessionId) return refreshRequest.promise;

  const pending = (async () => {
    try {
      const response = await fetch(apiUrl('Auth/refresh-token'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: session.refreshToken }),
      });
      if ([400, 401, 403].includes(response.status)) {
        expireAuthSession(session);
        return null;
      }
      // An outage or malformed server response does not prove the login expired.
      if (!response.ok) return null;

      const data = await response.json() as RefreshResponse;
      if (typeof data.accessToken !== 'string' || !data.accessToken.trim()) return null;
      return updateAuthSessionTokens(session, data.accessToken, data.refreshToken);
    } catch {
      return null;
    }
  })();

  const promise = pending.finally(() => {
    // A newer login may already have started its own refresh.
    if (refreshRequests.get(session.portal)?.promise === promise) refreshRequests.delete(session.portal);
  });
  refreshRequests.set(session.portal, { revision: session.revision, sessionId: session.sessionId, promise });
  return promise;
}

async function sendRequest(path: string, options: RequestInit, accessToken: string | null): Promise<Response> {
  const headers = new Headers(options.headers);
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;

  if (options.body != null && !isFormData && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (accessToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  return fetch(apiUrl(path), { ...options, headers });
}

export async function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const normalizedPath = path.replace(/^\/+/, '').split('?')[0].toLowerCase();
  // Login, registration and verification never borrow credentials from a remembered session.
  const isAuthEndpoint = normalizedPath.startsWith('auth/') && normalizedPath !== 'auth/change-password';
  const session = getAuthSessionSnapshot();
  const authorization = new Headers(options.headers).get('Authorization');
  const usesSessionToken = !authorization || authorization === `Bearer ${session.accessToken}`;
  const response = await sendRequest(path, options, isAuthEndpoint ? null : session.accessToken);

  if (response.status !== 401 || isAuthEndpoint || !session.accessToken || !usesSessionToken) return response;

  const current = getAuthSessionSnapshot();
  if (current.portal !== session.portal || current.revision !== session.revision || current.sessionId !== session.sessionId) return response;

  // A concurrent request may have rotated tokens before this old 401 arrived.
  const refreshed = current.accessToken !== session.accessToken || current.refreshToken !== session.refreshToken
    ? current
    : await refreshAccessToken(session);
  if (!refreshed || !isCurrentAuthSession(refreshed)) return response;

  const retryHeaders = new Headers(options.headers);
  retryHeaders.delete('Authorization');
  const retry = await sendRequest(path, { ...options, headers: retryHeaders }, refreshed.accessToken);
  if (retry.status === 401) expireAuthSession(refreshed);
  return retry;
}
