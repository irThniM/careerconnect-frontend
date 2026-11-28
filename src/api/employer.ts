import { apiFetch } from './client';

export type EmployerDashboardJob = {
  id: number;
  title: string;
  position: string;
  status: string;
  publicationStatus?: string;
  createdAt: string;
  applicationDeadline: string | null;
  applicationCount: number;
};

export type EmployerDashboard = {
  companyName: string;
  companyLogoUrl?: string | null;
  memberAvatarUrl?: string | null;
  memberRole?: string;
  companyStatus: string;
  companyVerified: boolean;
  jobPostCreditsRemaining: number;
  hasUnlimitedJobPosts: boolean;
  totalJobs: number;
  openJobs: number;
  pendingJobs: number;
  expiredJobs?: number;
  closedJobs?: number;
  recentJobs: EmployerDashboardJob[];
};

export type EmployerJobContent = {
  title: string;
  position: string;
  categoryId: number | null;
  employmentType: string;
  workMode: string;
  quantity: number;
  salaryMin: number | null;
  salaryMax: number | null;
  isSalaryNegotiable: boolean;
  experienceRequired: string | null;
  educationRequired: string | null;
  location: string | null;
  jobDescription: string;
  jobRequirements: string;
  jobBenefits: string | null;
  requiredSkillIds: number[];
};

export type EmployerJobEdit = EmployerJobContent & {
  applicationDeadline: string | null;
  publicationStatus: string;
};

export class EmployerRequestError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'EmployerRequestError';
    this.status = status;
    this.code = code;
  }
}

async function readEmployerError(response: Response): Promise<EmployerRequestError> {
  let message = `Máy chủ trả về lỗi ${response.status}.`;
  let code: string | undefined;
  try {
    const raw = await response.text();
    try {
      const body = JSON.parse(raw) as { message?: string; code?: string; errors?: Record<string, unknown> };
      const validationMessage = body.errors && typeof body.errors === 'object'
        ? Object.values(body.errors).flatMap((value) => Array.isArray(value) ? value : [])
          .find((value): value is string => typeof value === 'string' && value.trim().length > 0)
        : undefined;
      message = body.message || validationMessage || message;
      code = body.code;
    } catch {
      message = raw || message;
    }
  } catch {
    // Keep the status based fallback when the response body cannot be read.
  }
  return new EmployerRequestError(message, response.status, code);
}

// Publication dates and status are server-owned, including when a caller has
// loaded an editable job that also contains publication metadata.
export function employerJobContentPayload(job: EmployerJobContent): EmployerJobContent {
  return {
    title: job.title,
    position: job.position,
    categoryId: job.categoryId,
    employmentType: job.employmentType,
    workMode: job.workMode,
    quantity: job.quantity,
    salaryMin: job.salaryMin,
    salaryMax: job.salaryMax,
    isSalaryNegotiable: job.isSalaryNegotiable,
    experienceRequired: job.experienceRequired,
    educationRequired: job.educationRequired,
    location: job.location,
    jobDescription: job.jobDescription,
    jobRequirements: job.jobRequirements,
    jobBenefits: job.jobBenefits,
    requiredSkillIds: job.requiredSkillIds,
  };
}

export async function getEmployerDashboard(signal?: AbortSignal): Promise<EmployerDashboard> {
  const response = await apiFetch('EmployerJob/dashboard', { signal });
  if (!response.ok) throw await readEmployerError(response);

  return response.json() as Promise<EmployerDashboard>;
}

export async function getEmployerJobForEdit(jobId: string): Promise<EmployerJobEdit> {
  const response = await apiFetch(`EmployerJob/${encodeURIComponent(jobId)}/edit`);
  if (!response.ok) throw await readEmployerError(response);
  return response.json() as Promise<EmployerJobEdit>;
}

export async function updateEmployerJob(jobId: string, payload: EmployerJobContent): Promise<void> {
  const response = await apiFetch(`EmployerJob/${encodeURIComponent(jobId)}`, {
    method: 'PUT',
    body: JSON.stringify(employerJobContentPayload(payload)),
  });
  if (!response.ok) throw await readEmployerError(response);
}

export async function createEmployerJob(payload: EmployerJobContent): Promise<void> {
  const response = await apiFetch('EmployerJob/create', {
    method: 'POST',
    body: JSON.stringify(employerJobContentPayload(payload)),
  });
  if (!response.ok) throw await readEmployerError(response);
}

export async function repostEmployerJob(jobId: string, payload: EmployerJobContent): Promise<void> {
  const response = await apiFetch(`EmployerJob/${encodeURIComponent(jobId)}/repost`, {
    method: 'POST',
    body: JSON.stringify(employerJobContentPayload(payload)),
  });
  if (!response.ok) throw await readEmployerError(response);
}

export async function closeEmployerJob(jobId: number): Promise<void> {
  const response = await apiFetch(`EmployerJob/${encodeURIComponent(jobId)}/close`, {
    method: 'PUT',
  });
  if (!response.ok) throw await readEmployerError(response);
}
