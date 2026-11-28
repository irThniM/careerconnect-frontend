import { apiFetch } from './client';
import type { InterviewSchedule } from './applications';

export type InterviewResponse = 'CONFIRMED' | 'DECLINED';

export class InterviewResponseError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'InterviewResponseError';
    this.status = status;
  }
}

export async function respondToInterview(
  interviewId: number,
  response: InterviewResponse,
  responseNote: string,
): Promise<InterviewSchedule> {
  if (!['CONFIRMED', 'DECLINED'].includes(response)) throw new Error('Phản hồi phỏng vấn không hợp lệ.');
  const note = responseNote.trim();
  if (note.length > 1000) throw new Error('Ghi chú phản hồi không được quá 1.000 ký tự.');
  const result = await apiFetch(`interviews/${interviewId}/response`, {
    method: 'PUT',
    body: JSON.stringify({ response, responseNote: note || null }),
  });
  if (!result.ok) {
    let message = `Chưa gửi được phản hồi (lỗi ${result.status}).`;
    try {
      const body = await result.json() as { message?: unknown };
      if (typeof body.message === 'string' && body.message.trim()) message = body.message;
    } catch { /* Keep a useful message if the server does not return JSON. */ }
    throw new InterviewResponseError(message, result.status);
  }
  const updated = await result.json() as InterviewSchedule;
  if (!updated || updated.id !== interviewId || updated.status !== response
    || !Number.isSafeInteger(updated.applicationId) || typeof updated.scheduledStart !== 'string'
    || !Number.isFinite(new Date(updated.scheduledStart).getTime())
    || !(updated.responseNote === null || typeof updated.responseNote === 'string')) {
    throw new Error('Máy chủ trả về phản hồi chưa hợp lệ. Hãy làm mới danh sách để kiểm tra.');
  }
  return updated;
}
