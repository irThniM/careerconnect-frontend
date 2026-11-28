export type AccountType = 'Candidate' | 'Employer' | 'Admin';

export interface AuthSessionResponse {
  accessToken?: string;
  token?: string;
  refreshToken?: string;
  userId?: number | string;
  email?: string;
  fullName?: string;
  accountType?: string;
}

export interface StoredUser {
  fullName: string;
  email: string;
  userId: string | null;
  accountType: AccountType;
}

type StoredSession = StoredUser & {
  accessToken: string;
  refreshToken: string | null;
  sessionId: string;
};

export type AuthSessionSnapshot = {
  portal: AccountType;
  accessToken: string | null;
  refreshToken: string | null;
  accountType: AccountType | null;
  userId: string | null;
  sessionId: string | null;
  revision: number;
};

const legacyKeys = ['accessToken', 'refreshToken', 'userEmail', 'accountType', 'userId', 'fullName', 'user', 'isAdmin'];
const storageKey = (role: AccountType) => `careerconnect.auth.${role.toLowerCase()}`;
const normalizeRole = (value: unknown): AccountType | null => {
  switch (typeof value === 'string' ? value.toLowerCase() : '') {
    case 'candidate': return 'Candidate';
    case 'employer': return 'Employer';
    case 'admin': return 'Admin';
    default: return null;
  }
};

export const getPortalAccountType = (pathname = window.location?.pathname ?? '/'): AccountType => {
  const path = pathname.toLowerCase();
  if (path === '/admin-secure-login' || path === '/admin-secure-login/' || path === '/admin' || path.startsWith('/admin/')) return 'Admin';
  if (path === '/employer' || path.startsWith('/employer/')) return 'Employer';
  return 'Candidate';
};

const newSessionId = (): string => typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
  ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const parseObject = (raw: string | null): Record<string, unknown> | null => {
  try {
    const value: unknown = raw ? JSON.parse(raw) : null;
    return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
  } catch {
    return null;
  }
};

const readSlot = (role: AccountType): StoredSession | null => {
  const value = parseObject(localStorage.getItem(storageKey(role)));
  if (!value || normalizeRole(value.accountType) !== role
    || typeof value.accessToken !== 'string' || !value.accessToken.trim()
    || typeof value.sessionId !== 'string' || !value.sessionId) return null;
  return {
    accessToken: value.accessToken,
    refreshToken: typeof value.refreshToken === 'string' && value.refreshToken ? value.refreshToken : null,
    sessionId: value.sessionId,
    accountType: role,
    userId: typeof value.userId === 'string' ? value.userId : null,
    email: typeof value.email === 'string' ? value.email : '',
    fullName: typeof value.fullName === 'string' ? value.fullName : '',
  };
};

// Upgrade the former shared login into its actual role only, never the current portal.
const migrateLegacySession = (): void => {
  const accessToken = localStorage.getItem('accessToken');
  const user = parseObject(localStorage.getItem('user'));
  const role = normalizeRole(localStorage.getItem('accountType') || user?.accountType);
  if (accessToken?.trim() && role && !readSlot(role)) {
    localStorage.setItem(storageKey(role), JSON.stringify({
      accessToken,
      refreshToken: localStorage.getItem('refreshToken'),
      accountType: role,
      userId: localStorage.getItem('userId'),
      email: localStorage.getItem('userEmail') || (typeof user?.email === 'string' ? user.email : ''),
      fullName: localStorage.getItem('fullName') || (typeof user?.fullName === 'string' ? user.fullName : ''),
      sessionId: newSessionId(),
    } satisfies StoredSession));
  }
  legacyKeys.forEach((key) => localStorage.removeItem(key));
};

const readSession = (role: AccountType): StoredSession | null => {
  migrateLegacySession();
  return readSlot(role);
};

export const getAccessToken = (role = getPortalAccountType()): string | null => readSession(role)?.accessToken ?? null;
export const getAccountType = (role = getPortalAccountType()): AccountType | null => readSession(role)?.accountType ?? null;
export const isAuthenticated = (role = getPortalAccountType()): boolean => !!getAccessToken(role);
export const isAuthenticatedAs = (role: AccountType): boolean => getAccountType(role) === role && isAuthenticated(role);
export const getStoredUser = (role = getPortalAccountType()): StoredUser | null => {
  const session = readSession(role);
  return session ? { fullName: session.fullName, email: session.email, userId: session.userId, accountType: role } : null;
};

const observed = new Map<AccountType, AuthSessionSnapshot>();

export const getAuthSessionSnapshot = (portal = getPortalAccountType()): AuthSessionSnapshot => {
  const session = readSession(portal);
  const previous = observed.get(portal);
  const identityChanged = previous && (previous.sessionId !== (session?.sessionId ?? null)
    || previous.userId !== (session?.userId ?? null));
  const current: AuthSessionSnapshot = {
    portal,
    accessToken: session?.accessToken ?? null,
    refreshToken: session?.refreshToken ?? null,
    accountType: session?.accountType ?? null,
    userId: session?.userId ?? null,
    sessionId: session?.sessionId ?? null,
    revision: (previous?.revision ?? 0) + (identityChanged ? 1 : 0),
  };
  observed.set(portal, current);
  return current;
};

const sameSession = (left: AuthSessionSnapshot, right: AuthSessionSnapshot): boolean => (
  left.portal === right.portal && left.revision === right.revision && left.sessionId === right.sessionId
  && left.userId === right.userId && left.accountType === right.accountType
  && left.accessToken === right.accessToken && left.refreshToken === right.refreshToken
);

// Work from a portal that was left must not refresh, retry or redirect another portal.
export const isCurrentAuthSession = (expected: AuthSessionSnapshot): boolean => (
  expected.portal === getPortalAccountType() && sameSession(getAuthSessionSnapshot(expected.portal), expected)
);

const notifySessionChanged = (role: AccountType): void => {
  getAuthSessionSnapshot(role);
  window.dispatchEvent(new CustomEvent('auth-session-updated', { detail: { accountType: role } }));
};

export const updateAuthSessionTokens = (
  expected: AuthSessionSnapshot,
  accessToken: string,
  refreshToken?: string,
): AuthSessionSnapshot | null => {
  if (!accessToken.trim() || !isCurrentAuthSession(expected)) return null;
  const session = readSession(expected.portal);
  if (!session) return null;
  localStorage.setItem(storageKey(expected.portal), JSON.stringify({
    ...session, accessToken, refreshToken: refreshToken || session.refreshToken,
  }));
  // Rotation retains identity and display data even when the response has no name.
  return getAuthSessionSnapshot(expected.portal);
};

export const getLoginPath = (accountType: string | null): string => {
  switch (normalizeRole(accountType)) {
    case 'Admin': return '/admin-secure-login';
    case 'Employer': return '/employer/login';
    default: return '/login';
  }
};

export const saveAuthSession = (data: AuthSessionResponse, expectedRole?: AccountType): void => {
  const accessToken = data.accessToken || data.token;
  const accountType = normalizeRole(data.accountType);
  if (typeof accessToken !== 'string' || !accessToken.trim()) throw new Error('Không nhận được token từ máy chủ.');
  if (!accountType) throw new Error('Máy chủ không trả về loại tài khoản hợp lệ.');
  if (expectedRole && accountType !== expectedRole) throw new Error('Tài khoản không thuộc cổng đăng nhập này.');
  getAuthSessionSnapshot(accountType);
  const email = typeof data.email === 'string' ? data.email : '';
  localStorage.setItem(storageKey(accountType), JSON.stringify({
    accessToken,
    refreshToken: typeof data.refreshToken === 'string' && data.refreshToken ? data.refreshToken : null,
    accountType,
    userId: data.userId != null ? String(data.userId) : null,
    email,
    fullName: data.fullName || email.split('@')[0] || 'Người dùng',
    sessionId: newSessionId(),
  } satisfies StoredSession));
  notifySessionChanged(accountType);
};

export const updateStoredFullName = (fullName: string, role = getPortalAccountType()): void => {
  const session = readSession(role);
  if (!session) return;
  localStorage.setItem(storageKey(role), JSON.stringify({ ...session, fullName }));
  notifySessionChanged(role);
};

export const clearAuthSession = (role = getPortalAccountType()): void => {
  getAuthSessionSnapshot(role);
  localStorage.removeItem(storageKey(role));
  notifySessionChanged(role);
};

export const expireAuthSession = (expected: AuthSessionSnapshot): boolean => {
  if (!expected.accessToken || !isCurrentAuthSession(expected)) return false;
  clearAuthSession(expected.portal);
  window.dispatchEvent(new CustomEvent('auth-session-expired', { detail: { accountType: expected.portal } }));
  return true;
};
