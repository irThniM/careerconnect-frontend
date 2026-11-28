import { apiFetch } from './client';

export type AdminPackage = {
  id: number;
  name: string;
  description: string | null;
  price: number;
  durationDays: number;
  memberLimit: number | null;
  jobPostLimit: number | null;
  upgradeDiscountPercent: number;
  promotionName: string | null;
  promotionDiscountPercent: number;
  promotionStartsAt: string | null;
  promotionEndsAt: string | null;
  promotionIsActive: boolean;
  isActive: boolean;
  createdAt: string;
};

export type SaveAdminPackage = Omit<AdminPackage, 'id' | 'createdAt'>;
export type AdminPackageDeleteResult = { deleted: boolean; isActive: boolean; message: string };
export type AdminDashboardStats = {
  totalCandidates: number;
  totalCompanies: number;
  pendingCompanies: number;
  openJobs: number;
};

export type AdminUser = {
  id: string;
  email: string;
  fullName: string;
  accountType: string;
  companyMemberRole?: string | null;
  status: string;
  createdAt: string;
};

export type AdminCompany = {
  id: number;
  companyName: string;
  taxCode: string | null;
  contactEmail: string | null;
  status: string;
  createdAt: string;
  licensePdfUrl: string | null;
};

export type AdminJobActivity = { createdAt: string };

export type AdminPackagePaymentSummary = {
  packageId: number | null;
  packageName: string;
  total: number;
  successful: number;
  pending: number;
  failed: number;
  successfulAmount: number;
};

export const getPackagePaymentSummary = (month: string, signal?: AbortSignal) =>
  getAdminResource<AdminPackagePaymentSummary[]>(`Admin/package-payment-summary?month=${encodeURIComponent(month)}`, signal);

export type AdminProfile = {
  userId: string;
  email: string;
  fullName: string;
  phoneNumber: string | null;
  avatarUrl: string | null;
  roleCode: string;
  createdAt: string;
  updatedAt: string;
};

async function getAdminResource<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await apiFetch(path, { signal });
  if (!response.ok) {
    let message = `Máy chủ trả về lỗi ${response.status}.`;
    try {
      const body = await response.json() as { message?: string };
      message = body.message || message;
    } catch {
      // Keep the status based fallback when the response isn't JSON.
    }
    throw new Error(message);
  }
  return response.json() as Promise<T>;
}

async function saveAdminResource<T>(path: string, method: 'POST' | 'PUT' | 'DELETE', body?: unknown): Promise<T> {
  const response = await apiFetch(path, {
    method,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (!response.ok) {
    let message = `Máy chủ trả về lỗi ${response.status}.`;
    try { const payload = await response.json() as { message?: string }; message = payload.message || message; } catch { /* Keep status fallback. */ }
    throw new Error(message);
  }
  return response.json() as Promise<T>;
}

export const getAdminPackages = (signal?: AbortSignal) => getAdminResource<AdminPackage[]>('Admin/packages', signal);
export const createAdminPackage = (packageData: SaveAdminPackage) => saveAdminResource<AdminPackage>('Admin/packages', 'POST', packageData);
export const updateAdminPackage = (id: number, packageData: SaveAdminPackage) => saveAdminResource<AdminPackage>(`Admin/packages/${id}`, 'PUT', packageData);
export const deleteAdminPackage = (id: number) => saveAdminResource<AdminPackageDeleteResult>(`Admin/packages/${id}`, 'DELETE');
export const getAdminDashboardStats = (signal?: AbortSignal) => getAdminResource<AdminDashboardStats>('Admin/dashboard-stats', signal);
export const getAdminUsers = (signal?: AbortSignal) => getAdminResource<AdminUser[]>('Admin/users', signal);
export const getAdminCompanies = (signal?: AbortSignal) => getAdminResource<AdminCompany[]>('Admin/companies', signal);
export const getAdminJobActivity = (signal?: AbortSignal) => getAdminResource<AdminJobActivity[]>('Admin/job-activity', signal);
export const getAdminProfile = () => getAdminResource<AdminProfile>('Admin/profile');

export async function updateAdminProfile(profile: Pick<AdminProfile, 'fullName' | 'phoneNumber'>): Promise<AdminProfile> {
  const response = await apiFetch('Admin/profile', {
    method: 'PUT',
    body: JSON.stringify(profile),
  });
  if (!response.ok) {
    let message = `Máy chủ trả về lỗi ${response.status}.`;
    try {
      const body = await response.json() as { message?: string };
      message = body.message || message;
    } catch {
      // Keep the status based fallback when the response isn't JSON.
    }
    throw new Error(message);
  }
  return response.json() as Promise<AdminProfile>;
}
