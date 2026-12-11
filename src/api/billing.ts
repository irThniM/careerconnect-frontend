import { apiFetch } from './client';

export type CompanyPackage = {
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
};

export type CompanySubscription = {
  packagePrice: number;
  packageName: string;
  status: string;
  startAt: string | null;
  endAt: string | null;
  remainingJobPosts: number | null;
  memberLimit: number | null;
};

export type CompanyPaymentStatus = {
  transactionRef: string;
  status: string;
  amount: number;
  packageName: string;
  createdAt: string;
  completedAt: string | null;
  currency: string;
  providerTransactionNo: string | null;
};

export type PaymentHistory = {
  companyName: string;
  taxCode: string | null;
  items: CompanyPaymentStatus[];
  totalCount: number;
};

async function errorMessage(response: Response): Promise<string> {
  try {
    const body = await response.json() as { message?: string };
    return body.message || `Máy chủ trả về lỗi ${response.status}.`;
  } catch {
    return `Máy chủ trả về lỗi ${response.status}.`;
  }
}

export async function getCompanyPackages(signal?: AbortSignal): Promise<CompanyPackage[]> {
  const response = await apiFetch('company/billing/packages', { signal });
  if (!response.ok) throw new Error(await errorMessage(response));
  return response.json() as Promise<CompanyPackage[]>;
}

export async function getCurrentCompanySubscription(signal?: AbortSignal): Promise<CompanySubscription | null> {
  const response = await apiFetch('company/billing/current', { signal });
  if (!response.ok) throw new Error(await errorMessage(response));
  // ASP.NET Core can return 204 when there is no active subscription (Ok(null)).
  if (response.status === 204) return null;
  return response.json() as Promise<CompanySubscription | null>;
}

export async function createCompanyCheckout(packageId: number, expectedAmount: number): Promise<{ transactionRef: string; checkoutUrl: string }> {
  const response = await apiFetch('company/billing/checkout', {
    method: 'POST',
    body: JSON.stringify({ packageId, expectedAmount }),
  });
  if (!response.ok) throw new Error(await errorMessage(response));
  return response.json() as Promise<{ transactionRef: string; checkoutUrl: string }>;
}

export async function getCompanyPaymentStatus(transactionRef: string, signal?: AbortSignal): Promise<CompanyPaymentStatus> {
  const response = await apiFetch(`company/billing/payments/${encodeURIComponent(transactionRef)}`, { signal });
  if (!response.ok) throw new Error(await errorMessage(response));
  return response.json() as Promise<CompanyPaymentStatus>;
}

export async function confirmCompanyPaymentReturn(transactionRef: string, fields: Record<string, string>, signal: AbortSignal) {
  const response = await apiFetch(`company/billing/payments/${encodeURIComponent(transactionRef)}/confirm-return`, {
    method: 'POST', body: JSON.stringify(fields), signal,
  });
  return response.ok ? await response.json() as CompanyPaymentStatus : null;
}

export async function getCompanyPaymentHistory(status: string, page: number, signal: AbortSignal): Promise<PaymentHistory> {
  const query = new URLSearchParams({ page: String(page) });
  if (status) query.set('status', status);
  const response = await apiFetch(`company/billing/payments?${query}`, { signal });
  if (!response.ok) throw new Error(await errorMessage(response));
  return response.json() as Promise<PaymentHistory>;
}
