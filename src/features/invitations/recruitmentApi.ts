import { apiFetch } from '../../api/client';

type InvitationStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED';
export type Invitation = {
  id: number; jobId: number; jobTitle: string; companyName: string;
  status: InvitationStatus; message: string | null; accepting: boolean;
};
export type Recommendations = {
  title: string;
  accepting: boolean;
  ranking?: 'learned';
  candidates: {
    id: number; fullName: string; professionalTitle: string | null;
    matchingSkills: string[]; missingSkills: string[]; similarity: number | null;
    rankScore?: number;
  }[];
  invitations: { id: number; candidateName: string; status: InvitationStatus }[];
};

export const invitationLabels: Record<InvitationStatus, string> = {
  PENDING: 'Chờ phản hồi', ACCEPTED: 'Đã nộp CV', DECLINED: 'Đã từ chối',
};

export async function recruitmentRequest<T = void>(path: string, options?: RequestInit): Promise<T> {
  const response = await apiFetch(`recruitment/${path}`, options);
  if (!response.ok) {
    const error = await response.json().catch(() => null) as { message?: string } | null;
    throw new Error(error?.message ?? `Chưa thực hiện được thao tác (lỗi ${response.status}).`);
  }
  return response.status === 204 ? undefined as T : response.json() as Promise<T>;
}
