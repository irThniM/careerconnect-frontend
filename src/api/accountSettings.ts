import { apiFetch } from './client';

export function requestPasswordChange(currentPassword: string, newPassword: string, signal?: AbortSignal) {
  return apiFetch('Auth/change-password', {
    method: 'PUT',
    body: JSON.stringify({ currentPassword, newPassword }),
    signal,
  });
}

export async function changePassword(currentPassword: string, newPassword: string, signal?: AbortSignal) {
  const response = await requestPasswordChange(currentPassword, newPassword, signal);
  if (response.ok) return;
  const data = await response.json().catch(() => null) as { message?: unknown } | null;
  throw new Error(typeof data?.message === 'string' && data.message ? data.message : 'Không thể đổi mật khẩu. Vui lòng thử lại.');
}
