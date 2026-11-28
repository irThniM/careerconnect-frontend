import { useEffect, useState } from 'react';
import { getAuthSessionSnapshot, getPortalAccountType, type AccountType } from '../utils/auth';
import { createProfileOperationGate } from '../utils/candidateProfileSession';

/** An anonymous login is still scoped to a portal and its current session identity. */
export function createLoginAttemptGate(accountType: AccountType) {
  return createProfileOperationGate(() => {
    if (getPortalAccountType() !== accountType) return null;
    const session = getAuthSessionSnapshot(accountType);
    return `${accountType}:${session.revision}:${session.sessionId ?? ''}:${session.userId ?? ''}`;
  });
}

export function useLoginAttempt(accountType: AccountType) {
  const [gate] = useState(() => createLoginAttemptGate(accountType));
  useEffect(() => {
    gate.activate();
    return () => gate.dispose();
  }, [gate]);
  return gate;
}
