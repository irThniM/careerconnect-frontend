import { getAuthSessionSnapshot } from './auth';

export const CANDIDATE_PROFILE_UPDATED = 'candidate-profile-updated';

export function getCandidateProfileSessionKey(): string | null {
  const session = getAuthSessionSnapshot('Candidate');
  return session.accessToken && session.accountType?.toLowerCase() === 'candidate'
    ? `${session.revision}:${session.userId ?? ''}:candidate` : null;
}

type DisplayProfile = { scope: string; fullName: string; avatarUrl: string | null; updatedAt: string | null };
let displayProfile: DisplayProfile | null = null;

export function readCandidateDisplay(): DisplayProfile | null {
  return displayProfile?.scope === getCandidateProfileSessionKey() ? displayProfile : null;
}

export function publishCandidateDisplay(scope: string, profile: { fullName: string; avatarUrl?: string | null; updatedAt?: string }): boolean {
  if (scope !== getCandidateProfileSessionKey()) return false;
  if (profile.updatedAt && !Number.isFinite(Date.parse(profile.updatedAt))) return false;
  if (displayProfile?.scope === scope && displayProfile.updatedAt
    && (!profile.updatedAt || Date.parse(profile.updatedAt) < Date.parse(displayProfile.updatedAt))) return false;
  displayProfile = { scope, fullName: profile.fullName, avatarUrl: profile.avatarUrl ?? null, updatedAt: profile.updatedAt ?? null };
  window.dispatchEvent(new Event(CANDIDATE_PROFILE_UPDATED));
  return true;
}

export interface ProfileOperation { id: number; scope: string }

/** Serializes writes and invalidates completions after unmount, account replacement or logout. */
export function createProfileOperationGate(readScope: () => string | null) {
  let active = false;
  let sequence = 0;
  let current: ProfileOperation | null = null;
  return {
    activate() { active = true; sequence += 1; current = null; },
    dispose() { active = false; sequence += 1; current = null; },
    begin(): ProfileOperation | null {
      const scope = readScope();
      if (!active || current || !scope) return null;
      current = { id: ++sequence, scope };
      return current;
    },
    isCurrent(operation: ProfileOperation) {
      return active && current === operation && readScope() === operation.scope;
    },
    finish(operation: ProfileOperation) { if (current === operation) current = null; },
  };
}
