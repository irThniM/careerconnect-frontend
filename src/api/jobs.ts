import { apiFetch } from './client';
import type { MatchExplanation } from '../features/ai-matching/types';

export type JobSearchParams = {
  keyword?: string;
  location?: string;
  employmentType?: string;
  workMode?: string;
  industry?: string;
  experience?: string;
  salaryMin?: number;
  salaryMax?: number;
  categoryId?: number;
  companyId?: string;
  page?: number;
  pageSize?: number;
};

export type JobListItem = {
  id: number;
  title: string;
  position: string;
  companyName: string;
  industry: string | null;
  categoryName: string | null;
  location: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  isSalaryNegotiable: boolean;
  employmentType: string;
  workMode: string;
  experienceRequired: string | null;
  quantity: number;
  applicationDeadline: string | null;
  createdAt: string;
  requiredSkills: string[];
};

export type JobSearchResponse = {
  items: JobListItem[];
  page: number;
  pageSize: number;
  totalCount: number;
};

export type CandidateJobRecommendationsResponse = {
  isProfileReady: boolean;
  message: string | null;
  totalCount: number;
  items: Array<{
    job: JobListItem;
    similarityPercentage: number;
    sameArea: boolean;
    remote: boolean;
    matchExplanation?: MatchExplanation | null;
  }>;
};

export type JobDetails = {
  id: number;
  title: string;
  position: string;
  categoryName: string | null;
  location: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  isSalaryNegotiable: boolean;
  employmentType: string;
  workMode: string;
  experienceRequired: string | null;
  educationRequired: string | null;
  quantity: number;
  applicationDeadline: string | null;
  createdAt: string;
  requiredSkills: string[];
  jobDescription: string;
  jobRequirements: string;
  jobBenefits: string | null;
  company: {
    name: string;
    logoUrl?: string | null;
    industry: string | null;
    companySize: string | null;
    website: string | null;
    description: string | null;
    address: string | null;
  };
};

async function readError(response: Response): Promise<string> {
  try {
    const body = await response.json();
    return body.message ?? `Máy chủ trả về lỗi ${response.status}.`;
  } catch {
    return `Máy chủ trả về lỗi ${response.status}.`;
  }
}

function jobSearchQuery(filters: JobSearchParams): URLSearchParams {
  const query = new URLSearchParams();

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, String(value));
    }
  });

  return query;
}

export async function searchJobs(
  filters: JobSearchParams,
  signal?: AbortSignal,
): Promise<JobSearchResponse> {
  const response = await apiFetch(`jobs?${jobSearchQuery(filters)}`, { signal });
  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}

export async function searchCandidateJobMatches(filters: JobSearchParams, signal: AbortSignal): Promise<JobSearchResponse | null> {
  const response = await apiFetch(`CandidateProfile/me/recommendations/search?${jobSearchQuery(filters)}`, { signal });
  if (!response.ok) throw new Error(await readError(response));
  const data: { isProfileReady: boolean; results: JobSearchResponse | null } = await response.json();
  if (data.isProfileReady === false) return null;
  if (data.isProfileReady !== true || !data.results) throw new Error('Không thể tải danh sách việc làm.');
  return data.results;
}

export async function getCandidateJobRecommendations(
  limit = 5,
  signal?: AbortSignal,
  order?: 'latest',
): Promise<CandidateJobRecommendationsResponse> {
  const query = new URLSearchParams({ limit: String(limit) });
  if (order === 'latest') query.set('newestFirst', 'true');
  const response = await apiFetch(`CandidateProfile/me/recommendations?${query}`, { signal });
  if (!response.ok) throw new Error(await readError(response));
  return response.json();
}

export class JobDetailsError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'JobDetailsError';
    this.status = status;
  }
}

export async function getJobDetails(jobId: string, signal?: AbortSignal): Promise<JobDetails> {
  const response = await apiFetch(`jobs/${encodeURIComponent(jobId)}`, { signal });
  if (!response.ok) throw new JobDetailsError(await readError(response), response.status);
  return response.json();
}

export function employmentTypeLabel(value: string): string {
  const labels: Record<string, string> = {
    FULL_TIME: 'Toàn thời gian',
    PART_TIME: 'Bán thời gian',
    INTERN: 'Thực tập',
    CONTRACT: 'Hợp đồng',
  };
  return labels[value] ?? value;
}

export function workModeLabel(value: string): string {
  const labels: Record<string, string> = {
    ONSITE: 'Tại văn phòng',
    HYBRID: 'Hybrid',
    REMOTE: 'Từ xa',
  };
  return labels[value] ?? value;
}

export function formatDate(value: string | null, locale = 'vi-VN'): string {
  if (!value) return locale === 'en-US' ? 'No deadline' : 'Không giới hạn';
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(new Date(value));
}

export function formatSalaryRange(
  min: number | null | undefined,
  max: number | null | undefined,
  isNegotiable: boolean,
  locale = 'vi-VN',
): string {
  const english = locale === 'en-US';
  if (isNegotiable) return english ? 'Negotiable' : 'Thỏa thuận';

  const formatMillions = (amount: number) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(amount / 1_000_000);
  const unit = english ? 'million VND/month' : 'triệu VNĐ/tháng';
  if (min != null && max != null) return `${formatMillions(min)} – ${formatMillions(max)} ${unit}`;
  if (min != null) return `${english ? 'From' : 'Từ'} ${formatMillions(min)} ${unit}`;
  if (max != null) return `${english ? 'Up to' : 'Đến'} ${formatMillions(max)} ${unit}`;
  return english ? 'Salary not provided' : 'Chưa cập nhật lương';
}
