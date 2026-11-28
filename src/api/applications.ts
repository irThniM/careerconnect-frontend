import { apiFetch } from './client';
import type { MatchExplanation } from '../features/ai-matching/types';

export type ApplicationStatusHistory = {
  oldStatus: string | null;
  newStatus: string;
  note: string | null;
  createdAt: string;
};

export type InterviewSchedule = {
  id: number;
  applicationId: number;
  scheduledStart: string;
  status: string;
  note: string | null;
  responseNote: string | null;
  respondedAt?: string | null;
};

export type JobApplication = {
  id: number;
  jobId: number;
  jobTitle: string;
  companyName: string;
  candidateName: string;
  candidateTitle: string | null;
  candidateEmail?: string | null;
  candidatePhoneNumber?: string | null;
  companyContactEmail?: string | null;
  companyPhoneNumber?: string | null;
  recruiterName?: string | null;
  recruiterAvatarUrl?: string | null;
  recruiterContactEmail?: string | null;
  recruiterZaloNumber?: string | null;
  recruiterFacebookUrl?: string | null;
  jobStatus?: string;
  applicationDeadline?: string;
  matchPercentage: number | null;
  matchExplanation?: MatchExplanation | null;
  resumeFileName: string;
  coverLetter: string | null;
  employerLabels?: string[] | null;
  status: string;
  appliedAt: string;
  updatedAt: string;
  statusHistory: ApplicationStatusHistory[];
  interviews: InterviewSchedule[];
};

async function getErrorMessage(response: Response): Promise<string> {
  try {
    const body = await response.json() as { message?: string };
    return body.message || `Máy chủ trả về lỗi ${response.status}.`;
  } catch {
    return `Máy chủ trả về lỗi ${response.status}.`;
  }
}

async function readList(response: Response): Promise<JobApplication[]> {
  if (!response.ok) throw new Error(await getErrorMessage(response));
  return response.json() as Promise<JobApplication[]>;
}

export async function submitApplication(jobId: number, coverLetter: string, invitationId?: number): Promise<{ id: number; message: string }> {
  const response = await apiFetch(`applications/jobs/${jobId}`, {
    method: 'POST',
    body: JSON.stringify({ coverLetter: coverLetter.trim() || null, invitationId }),
  });
  if (!response.ok) throw new Error(await getErrorMessage(response));
  return response.json() as Promise<{ id: number; message: string }>;
}

export async function getMyApplications(jobId?: number, signal?: AbortSignal): Promise<JobApplication[]> {
  const query = jobId ? `?jobId=${jobId}` : '';
  return readList(await apiFetch(`applications/me${query}`, { signal }));
}

export async function getEmployerApplications(jobId?: number): Promise<JobApplication[]> {
  const query = jobId ? `?jobId=${jobId}` : '';
  return readList(await apiFetch(`applications/employer${query}`));
}

export async function updateApplicationStatus(
  applicationId: number,
  newStatus: string,
  note: string,
  scheduledStart?: string,
): Promise<JobApplication> {
  const response = await apiFetch(`applications/${applicationId}/status`, {
    method: 'PUT',
    body: JSON.stringify({ newStatus, note: note.trim() || null, scheduledStart: scheduledStart || null }),
  });
  if (!response.ok) throw new Error(await getErrorMessage(response));
  return response.json() as Promise<JobApplication>;
}

export async function updateApplicationLabels(applicationId: number, labels: string[]): Promise<string[]> {
  const response = await apiFetch(`applications/${applicationId}/labels`, {
    method: 'PUT', body: JSON.stringify({ labels }),
  });
  if (!response.ok) throw new Error(await getErrorMessage(response));
  const result = await response.json() as { labels: string[] };
  return result.labels;
}

export async function downloadApplicantResume(applicationId: number, signal?: AbortSignal): Promise<Blob> {
  const response = await apiFetch(`applications/${applicationId}/resume`, { signal, cache: 'no-store' });
  if (!response.ok) throw new Error(await getErrorMessage(response));
  return response.blob();
}
