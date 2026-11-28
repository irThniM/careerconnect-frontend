import { apiFetch } from './client';

export interface CandidateRegistrationSession {
  email: string;
  registrationToken: string;
  retryAfterSeconds: number;
  retryAt?: number;
}

export function getRetryAfterSeconds(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.ceil(value) : 0;
}

export class CandidateRegistrationError extends Error {
  readonly retryAfterSeconds: number;

  constructor(message: string, retryAfterSeconds = 0) {
    super(message);
    this.name = 'CandidateRegistrationError';
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

async function post(path: string, body: Record<string, string>): Promise<unknown> {
  const response = await apiFetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new CandidateRegistrationError(
      typeof data?.message === 'string' ? data.message : 'Không thể xử lý yêu cầu. Vui lòng thử lại.',
      response.status === 429 ? getRetryAfterSeconds(data?.retryAfterSeconds) : 0,
    );
  }
  return data;
}

async function sendOtp(path: string, body: Record<string, string>): Promise<CandidateRegistrationSession> {
  const data = await post(path, body) as Partial<CandidateRegistrationSession> | null;
  if (!data || typeof data.email !== 'string' || !data.email.trim()
    || typeof data.registrationToken !== 'string' || !data.registrationToken.trim()
    || typeof data.retryAfterSeconds !== 'number' || !Number.isFinite(data.retryAfterSeconds)
    || data.retryAfterSeconds < 0) {
    throw new CandidateRegistrationError('Phản hồi từ máy chủ không hợp lệ. Vui lòng thử lại.');
  }
  return { email: data.email, registrationToken: data.registrationToken, retryAfterSeconds: getRetryAfterSeconds(data.retryAfterSeconds) };
}

export function resendCandidateOtp(registrationToken: string): Promise<CandidateRegistrationSession> {
  return sendOtp('Auth/candidate-otp/resend', { registrationToken });
}

export function changeCandidateEmail(registrationToken: string, email: string): Promise<CandidateRegistrationSession> {
  return sendOtp('Auth/candidate-otp/change-email', { registrationToken, email });
}

export async function verifyCandidateEmail(registrationToken: string, email: string, otp: string): Promise<void> {
  await post('Auth/verify-email', { registrationToken, email, otp });
}
