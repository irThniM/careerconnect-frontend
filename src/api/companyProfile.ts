import { apiFetch } from './client';
import { requestPasswordChange } from './accountSettings';

export const demoCompanyLicense = 'demo://careerconnect/graduation';

export interface CompanyProfile {
  status: string;
  licensePdfUrl: string | null;
  logoUrl?: string | null;
  companyName: string;
  taxCode: string | null;
  taxStatus: string | null;
  address: string | null;
  website: string | null;
  industry: string | null;
  companySize: string | null;
  contactEmail: string | null;
  phoneNumber: string | null;
  description: string | null;
  jobPostCreditsRemaining: number;
  hasUnlimitedJobPosts: boolean;
  updatedAt: string;
  memberFullName: string | null;
  memberRole: string | null;
  memberStatus: string | null;
  memberContactEmail: string | null;
  memberZaloNumber: string | null;
  memberFacebookUrl: string | null;
  memberAvatarUrl: string | null;
  memberShowEmail?: boolean;
  memberShowZalo?: boolean;
  memberShowFacebook?: boolean;
}

export type CompanyProfileUpdate = {
  website: string | null;
  industry: string | null;
  companySize: string | null;
  contactEmail: string | null;
  phoneNumber: string | null;
  description: string | null;
};

export type CompanyMemberSettingsUpdate = {
  fullName: string;
  contactEmail: string | null;
  zaloNumber: string | null;
  facebookUrl: string | null;
  showEmail: boolean;
  showZalo: boolean;
  showFacebook: boolean;
};

export class CompanyProfileError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'CompanyProfileError';
    this.status = status;
  }
}

async function failure(response: Response): Promise<CompanyProfileError> {
  let message = `Không hoàn tất được yêu cầu (mã ${response.status}).`;
  try {
    const body = await response.json() as { message?: string; errors?: Record<string, unknown> };
    if (typeof body.message === 'string' && body.message.trim()) message = body.message;
    else if (body.errors && typeof body.errors === 'object') {
      const errors = Object.values(body.errors).flat().filter((value): value is string => typeof value === 'string');
      if (errors.length) message = errors.join(' ');
    }
  } catch {
    // Keep the status based fallback for non-JSON errors.
  }
  return new CompanyProfileError(message, response.status);
}

async function profileFrom(response: Response): Promise<CompanyProfile> {
  if (!response.ok) throw await failure(response);
  return response.json() as Promise<CompanyProfile>;
}

export async function getCompanyProfile(signal?: AbortSignal): Promise<CompanyProfile> {
  return profileFrom(await apiFetch('Company/my-profile', { signal }));
}

export async function updateCompanyProfile(input: CompanyProfileUpdate, updatedAt: string): Promise<CompanyProfile> {
  return profileFrom(await apiFetch('Company/my-profile', {
    method: 'PUT',
    headers: { 'X-Company-Updated-At': updatedAt },
    body: JSON.stringify(input),
  }));
}

export async function updateCompanyMemberSettings(input: CompanyMemberSettingsUpdate, updatedAt: string): Promise<CompanyProfile> {
  return profileFrom(await apiFetch('Company/my-member-settings', {
    method: 'PUT',
    headers: { 'X-Company-Updated-At': updatedAt },
    body: JSON.stringify(input),
  }));
}

export async function verifyCompanyLicense(file: File): Promise<void> {
  const form = new FormData();
  form.append('document', file);
  const response = await apiFetch('Company/verify-kyb', { method: 'POST', body: form });
  if (!response.ok) throw await failure(response);
}

async function uploadImage(path: string, file: File, updatedAt?: string): Promise<Response> {
  const form = new FormData();
  form.append('file', file);
  return apiFetch(path, {
    method: 'POST',
    headers: updatedAt ? { 'X-Company-Updated-At': updatedAt } : undefined,
    body: form,
  });
}

export async function uploadCompanyLogo(file: File, updatedAt: string): Promise<{ logoUrl: string; updatedAt: string }> {
  const response = await uploadImage('Company/me/logo', file, updatedAt);
  if (!response.ok) throw await failure(response);
  return response.json() as Promise<{ logoUrl: string; updatedAt: string }>;
}

export async function deleteCompanyLogo(updatedAt: string): Promise<{ logoUrl: null; updatedAt: string }> {
  const response = await apiFetch('Company/me/logo', {
    method: 'DELETE',
    headers: { 'X-Company-Updated-At': updatedAt },
  });
  if (!response.ok) throw await failure(response);
  return response.json() as Promise<{ logoUrl: null; updatedAt: string }>;
}

export async function uploadMemberAvatar(file: File): Promise<{ memberAvatarUrl: string }> {
  const response = await uploadImage('Company/me/member-avatar', file);
  if (!response.ok) throw await failure(response);
  return response.json() as Promise<{ memberAvatarUrl: string }>;
}

export async function deleteMemberAvatar(): Promise<{ memberAvatarUrl: null }> {
  const response = await apiFetch('Company/me/member-avatar', { method: 'DELETE' });
  if (!response.ok) throw await failure(response);
  return response.json() as Promise<{ memberAvatarUrl: null }>;
}

export async function changeEmployerPassword(currentPassword: string, newPassword: string): Promise<void> {
  const response = await requestPasswordChange(currentPassword, newPassword);
  if (!response.ok) throw await failure(response);
}
