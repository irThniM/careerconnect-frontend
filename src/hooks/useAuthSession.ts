import { useCallback, useSyncExternalStore } from 'react';
import { getAuthSessionSnapshot, getStoredUser, type AccountType } from '../utils/auth';

function subscribe(listener: () => void) {
  window.addEventListener('auth-session-updated', listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener('auth-session-updated', listener);
    window.removeEventListener('storage', listener);
  };
}

/** Subscribe to one portal only; changes in another portal do not replace its UI. */
export function useAuthSession(accountType: AccountType) {
  const readKey = useCallback(() => {
    const session = getAuthSessionSnapshot(accountType);
    const user = getStoredUser(accountType);
    return JSON.stringify([session.revision, session.userId, Boolean(session.accessToken), user?.fullName, user?.email]);
  }, [accountType]);
  useSyncExternalStore(subscribe, readKey);

  const session = getAuthSessionSnapshot(accountType);
  const user = getStoredUser(accountType);
  return {
    ...session,
    user,
    isAuthenticated: Boolean(session.accessToken) && session.accountType === accountType,
    sessionKey: `${accountType}:${session.revision}:${session.userId ?? ''}:${Boolean(session.accessToken)}`,
  };
}
