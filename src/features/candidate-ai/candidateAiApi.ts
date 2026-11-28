import { apiFetch } from '../../api/client';

export type AiPackage = { id: string; credits: number; price: number };
export type CartLine = { packageId: string; quantity: number };
export type AiOrder = { reference: string; status: 'PENDING' | 'SUCCESS' | 'FAILED'; amount: number; credits: number; createdAt: string };
export type AiStore = { packages: AiPackage[]; credits: number; orders: AiOrder[] };
export type AiReviewResult = {
  credits: number;
  reused: boolean;
  review: {
    summary: string;
    findings: { status: 'matched' | 'not_recorded'; requirement: string; comment: string; evidenceIds: string[] }[];
    suggestions: string[];
    sources: { id: string; source: 'cv' | 'job'; section: string; text: string }[];
  };
};

export class CandidateAiRequestError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function candidateAiRequest<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await apiFetch('candidate/ai/' + path, options);
  if (!response.ok) {
    const error = await response.json().catch(() => null) as { message?: string } | null;
    throw new CandidateAiRequestError(response.status, error?.message || 'Chưa xử lý được yêu cầu. Vui lòng thử lại.');
  }
  return response.json() as Promise<T>;
}
