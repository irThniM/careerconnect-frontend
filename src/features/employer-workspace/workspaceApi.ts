import { apiFetch } from '../../api/client';

export async function workspaceRequest<T = void>(path: string, options?: RequestInit): Promise<T> {
  const response = await apiFetch(path, options);
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { message?: string; errors?: Record<string, string[]> } | null;
    throw new Error(body?.message || Object.values(body?.errors ?? {}).flat()[0] || `Không thể tải dữ liệu (${response.status}).`);
  }
  return response.status === 204 ? undefined as T : response.json() as Promise<T>;
}

export const workspacePath = 'employer/workspace';

export type HiringPlan = {
  id: number;
  position: string;
  level: string | null;
  headcount: number;
  targetDate: string | null;
  budgetVnd: number | null;
  jobId: number | null;
  jobTitle: string | null;
  note: string | null;
  status: 'OPEN' | 'HOLD' | 'COMPLETED';
  updatedAt: string;
};

export type HiringReportRow = {
  id: number;
  title: string;
  createdAt: string;
  applications: number;
  pending: number;
  interviewed: number;
  hired: number;
  invitations: number;
  accepted: number;
};

export type CalendarInterview = {
  id: number;
  jobId: number;
  jobTitle: string;
  candidateName: string;
  scheduledStart: string;
  status: string;
  note: string | null;
};

export type HiringActivity = {
  id: number;
  jobId: number;
  jobTitle: string;
  newStatus: string;
  createdAt: string;
};

export type TeamMember = {
  id: number;
  fullName: string;
  email: string | null;
  memberRole: string;
  status: string;
  createdAt: string;
};

export type CompanyTeam = { canReview: boolean; members: TeamMember[] };

export type SupportTicket = {
  id: number;
  companyName: string;
  category: string;
  subject: string;
  description: string;
  reply: string | null;
  createdAt: string;
  repliedAt: string | null;
};

export type SupportPage = { items: SupportTicket[]; next: number | null };
